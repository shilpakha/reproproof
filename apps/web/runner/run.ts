import type { Browser, BrowserContext, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { catalog } from "../app/catalog";
import { parsePlan, type Plan } from "../app/replay-file";

import { classify, type Attempt, type Evidence } from "../app/matching";

const origin = "http://localhost:3123";

async function resetCart(page: Page, fixed: boolean) {
  await page.goto(origin + "/store", { waitUntil: "domcontentloaded" });
  const toggle = page.getByLabel("Use fixed checkout");
  const cart = page.locator('[data-fixture="cart-01"][data-ready="true"]');
  await cart.waitFor();
  if (await toggle.isChecked()) throw Error("Unexpected initial variant");
  if (fixed) await toggle.check();
  await page.getByRole("button", { name: "Reset cart" }).click();
  if (await toggle.isChecked() !== fixed ||
      await cart.getByTestId("total").textContent() !== "₹0" ||
      await cart.locator("#checkout").getAttribute("data-stage") !== "cart" ||
      !await cart.getByRole("button", { name: "Add headphones" }).isEnabled() ||
      await cart.getByRole("button", { name: "Checkout", exact: true }).isEnabled())
    throw Error("Reset failed");
}

async function perform(page: Page, code: string) {
  const item = catalog[code];
  if (item.action === "click")
    return page.getByRole("button", { name: item.locator.name!, exact: true }).click();
  const settings = page.locator("details").filter({ hasText: "Optional checkout settings" });
  if (await settings.getAttribute("open") === null) await settings.locator("summary").click();
  switch (item.action) {
    case "fill": return page.getByTestId("coupon").fill("SAVE10");
    case "select": await page.getByTestId("delivery").selectOption(item.value!); return;
    case "check": return page.getByTestId("gift").check();
    case "navigate":
      return page.getByRole("link", { name: item.route === "cart" ? "Cart" : "Total", exact: true }).click();
    default: throw Error("Unknown action");
  }
}

export async function attempt(browser: Browser, plan: Plan, variant: Attempt["variant"],
  number: number, timeoutMs = 15000): Promise<Attempt> {
  const start = Date.now();
  const row: Evidence = { checkpoint: null, target: null, expected: plan.expected, variant, attempt: number, phase: "setup", reset: false,
    step: 0, outcome: "invalid", actual: null, durationMs: 0 };
  let context: BrowserContext | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  try {
    context = await browser.newContext({ serviceWorkers: "block" });
    const active = context;
    active.setDefaultTimeout(Math.min(5000, timeoutMs));
    await active.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && (url.pathname === "/store" || url.pathname.startsWith("/_next/static/"))
        ? route.continue() : route.abort();
    });
    const page = await active.newPage();
    // A context must not be closed concurrently with its own newPage call.
    // Charge setup time to the budget and cancel only a fully created page.
    const remaining = timeoutMs - (Date.now() - start);
    if (remaining <= 0) {
      expired = true;
      throw Error("Setup exceeded deadline");
    }
    timer = setTimeout(() => {
      expired = true;
      void page.close().catch(() => {});
    }, remaining);
    row.phase = "reset";
    await resetCart(page, variant === "fixed");
    row.reset = true;
    row.phase = "action";
    for (const [i, code] of plan.actions.entries()) {
      row.step = i + 1;
      await perform(page, code);
    }
    row.phase = "assertion";
    const total = page.locator('[data-fixture="cart-01"]').getByTestId("total");
    await total.waitFor({ state: "visible" });
    // Read the checkpoint and value in the same DOM snapshot. Never persist arbitrary text.
    const { checkpoint, target, actual } = await total.evaluate(el => {
      const stage = el.closest("[data-stage]")?.getAttribute("data-stage");
      const value = el.textContent;
      return {
        checkpoint: stage === "checkout" || stage === "cart" ? stage : null,
        target: el.getAttribute("data-testid") === "total" ? "total" : null,
        actual: value === "₹900" || value === "₹1,000" ? value : null,
      };
    });
    row.checkpoint = checkpoint;
    row.target = target;
    if (actual !== "₹900" && actual !== "₹1,000") throw Error("Unknown fixture result");
    row.actual = actual;
    row.outcome = actual === plan.expected ? "pass" : "mismatch";
  } catch (error) {
    row.outcome = expired || (error instanceof Error && error.name === "TimeoutError") ? "timeout" : "invalid";
  } finally {
    clearTimeout(timer);
    if (expired || Date.now() - start >= timeoutMs) {
      row.outcome = "timeout";
      row.actual = null;
    }
    await context?.close();
    row.durationMs = Date.now() - start;
  }
  return { ...row, ...classify(plan, row) };
}

export async function replay(browser: Browser, raw: string) {
  const plan = parsePlan(raw);
  const folder = "artifacts/replay/" + randomUUID();
  await mkdir(folder, { recursive: true });
  const rows: Attempt[] = [];
  const report = { format: "rp-verification-2", fixture: "demo-store", seed: "cart-01", checkpoint: "checkout",
    target: "total", browser: browser.version(), plan, rows };
  for (const variant of ["broken", "fixed"] as const) {
    for (let i = 1; i <= 5; i++) {
      const row = await attempt(browser, plan, variant, i);
      rows.push(row);
      await writeFile(folder + "/" + variant + "-" + i + ".json", JSON.stringify(row, null, 2));
      console.log(variant, i, row.verdict, row.reason, row.actual ?? "—", row.durationMs + "ms");
    }
  }
  const file = folder + "/verification.json";
  await writeFile(file, JSON.stringify(report, null, 2));
  console.log("Replay evidence", file);
  return { file, rows };
}
