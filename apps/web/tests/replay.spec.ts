import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parsePlan, planFor } from "../app/replay-file";
import { sample } from "../app/sample";
import { attempt, replay } from "../runner/run";

test("reject unsupported plans before starting a browser", () => {
  const valid = planFor(sample);
  for (const change of [
    { actions: ["__proto__"] }, { actions: ["pay"] }, { actions: Array(201).fill("add") },
    { url: "https://example.invalid" }, { expected: "1000" }, { observed: null },
  ]) expect(() => parsePlan(JSON.stringify({...valid, ...change}))).toThrow();
});

test("downloaded plan runs five fresh contexts per variant", async ({ browser, page }, info) => {
  test.setTimeout(210000);
  await page.goto("/export");
  await page.getByLabel("Case title").fill("private marker");
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download replay plan" }).click();
  const raw = await readFile(await (await pending).path(), "utf8");
  expect(raw).not.toContain("private marker");
  expect(parsePlan(raw)).toEqual(planFor(sample));

  // Dirty the existing tab to catch accidental use of the caller's page.
  await page.goto("/store");
  await page.getByRole("button", { name: "Add headphones" }).click();
  await expect(page.getByTestId("total")).toHaveText("₹1,000");
  const before = browser.contexts().length;
  const { rows, file } = await replay(browser, raw);
  await info.attach("verification", {path:file, contentType:"application/json"});
  expect(browser.contexts()).toHaveLength(before);
  await expect(page.getByTestId("total")).toHaveText("₹1,000");
  expect(rows).toHaveLength(10);
  for (const [i, row] of rows.entries()) {
    expect(row).toMatchObject({ attempt: i % 5 + 1, phase: "assertion", reset: true, step: 3,
      verdict: i < 5 ? "match" : "pass", checkpoint: "checkout", target: "total",
      variant: i < 5 ? "broken" : "fixed", outcome: i < 5 ? "mismatch" : "pass",
      actual: i < 5 ? "₹1,000" : "₹900" });
  }
  const saved = JSON.parse(await readFile(file, "utf8"));
  expect(saved.rows).toEqual(rows);
  expect(JSON.stringify(saved)).not.toContain("private marker");
  await page.goto("/export");
  const upload = page.getByLabel("Check replay report");
  await upload.setInputFiles(file);
  await expect(page.getByText("match", {exact:true})).toHaveCount(5);
  await expect(page.getByText("pass", {exact:true})).toHaveCount(5);
  await expect(page.getByText("5/5 matched the reported bug (100%)")).toBeVisible();
  await expect(page.getByText("0/5 matched the reported bug (0%)")).toBeVisible();
  saved.rows[0].actual = "₹950";
  saved.rows[1].checkpoint = "cart";
  const uploadEdited = () => upload.setInputFiles({name:"verification.json",
    mimeType:"application/json",buffer:Buffer.from(JSON.stringify(saved))});
  await uploadEdited();
  await expect(page.getByText("different", {exact:true})).toHaveCount(1);
  await expect(page.getByText("invalid", {exact:true})).toHaveCount(1);
  await expect(page.getByText("match", {exact:true})).toHaveCount(3);
  await expect(page.getByText("3/5 matched the reported bug (60%)")).toBeVisible();
  await expect(page.getByText("0 passed · 1 different · 1 invalid")).toBeVisible();
  saved.rows[1].attempt = 1;
  await uploadEdited();
  await expect(page.getByText(/Use a complete version 2 report/)).toBeVisible();
  await expect(page.getByText(/matched the reported bug/)).toHaveCount(0);
  await expect(page.getByText("match", {exact:true})).toHaveCount(0);
});

test("a timeout is isolated and the next run supports optional actions", async ({ browser }) => {
  const plan = parsePlan(JSON.stringify({ ...planFor(sample),
    actions:["add","coupon","standard","express","gift","cart","checkout","apply","pay"] }));
  const count = browser.contexts().length;
  const timed = await attempt(browser, plan, "broken", 1, 1);
  expect(timed.outcome).toBe("timeout");
  expect(timed.verdict).toBe("invalid");
  expect(browser.contexts()).toHaveLength(count);
  expect(await attempt(browser, plan, "fixed", 2)).toMatchObject({ reset:true, actual:"₹900", outcome:"pass" });
  expect(browser.contexts()).toHaveLength(count);
});
