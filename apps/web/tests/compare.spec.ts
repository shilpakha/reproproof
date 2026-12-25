import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { readSummary } from "../app/compare/read";
import example from "../app/compare/example.json";
import { generate } from "../app/generate";
import { sample } from "../app/sample";

const file = (report: unknown) => ({
  name: "summary.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(report)),
});

test("sample download contains exactly the three actions and assertion", async ({
  page: builder,
}) => {
  await builder.goto("/export");
  const popup = builder.waitForEvent("popup");
  await builder.getByRole("link", { name: /Compare original/ }).click();
  const page = await popup;
  await expect(page.getByText("57.1% fewer steps")).toBeVisible();
  await expect(page.locator("del")).toHaveCount(4);
  await expect(page.getByText(/Example run · 29.73 s/)).toBeVisible();
  const event = page.waitForEvent("download");
  await page.getByText("Download minimized Playwright test").click();
  const download = await event;
  expect(await readFile(await download.path(), "utf8")).toBe(
    generate({ ...sample, title: "Checkout regression" }).code,
  );
  await page.setViewportSize({ width: 360, height: 760 });
  await page.getByText("Review generated TypeScript").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("fallback exports original and invalid uploads clear results", async ({
  page,
}) => {
  await page.goto("/compare");
  const open = page.getByLabel("Open summary");
  await open.setInputFiles(
    file({ ...example, plan: example.original, fallback: true, removed: [] }),
  );
  await expect(page.getByText("Original restored")).toBeVisible();
  const original = page.getByText("Download original Playwright test");
  await expect(original).toBeVisible();
  expect(
    decodeURIComponent((await original.getAttribute("href")) || ""),
  ).toContain("gift");
  await open.setInputFiles(file({ ...example, removed: [] }));
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Use a consistent minimizer summary.json" }),
  ).toBeVisible();
  await expect(page.locator("[download]")).toHaveCount(0);
  await open.setInputFiles(
    file({ ...example, original: example.plan, trace: [], removed: [] }),
  );
  await expect(page.getByText("Original retained")).toBeVisible();
  await page.getByText("Load example").click();
  await expect(page.getByText("57.1% fewer steps")).toBeVisible();
});

test("reject changed assertions, inconsistent traces and unsafe input", () => {
  for (const report of [
    { ...example, plan: { ...example.plan, expected: "₹850" } },
    { ...example, trace: example.trace.slice(1) },
    { ...example, trace: [{ ...example.trace[0], removed: [2, 4] }] },
    { ...example, trace: example.trace.map((r) => ({ ...r, fixed: "match" })) },
    { ...example, original: { ...example.original, actions: ["unknown"] } },
    { ...example, fallback: true },
    { ...example, durationMs: -1 },
  ])
    expect(() => readSummary(JSON.stringify(report))).toThrow();
  expect(() => readSummary(" ".repeat(65537))).toThrow();
});
