import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import { generate } from "../app/generate";
import { sample } from "../app/sample";

async function download(page: Page) {
  await page.getByLabel("I reviewed the package contents").check();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Codex ZIP" }).click();
  return unzipSync(await readFile(await (await pending).path()));
}

test("ZIP uses selected actions, requires review and excludes raw report data", async ({
  page,
}) => {
  await page.goto("/export");
  const report = JSON.parse(
    await readFile("../../evidence/day-13-sample.json", "utf8"),
  );
  report.rows[0].private = "secret marker";
  report.rows[0].verdict = "pass";
  await page
    .getByLabel("Check replay report")
    .setInputFiles({
      name: "report.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(report)),
    });
  await expect(page.getByText("Consistent reproduction")).toBeVisible();
  await page.getByText("Prepare Codex package").click();
  await expect(page.getByText("Download Codex ZIP")).toBeDisabled();
  const zip = await download(page);
  expect(Object.keys(zip).sort()).toEqual([
    "BUG_REPORT.md",
    "CODEX_TASK.md",
    "environment.json",
    "expected-result.json",
    "reproduction.spec.ts",
    "steps.json",
    "verification.json",
  ]);
  expect(strFromU8(zip["reproduction.spec.ts"])).toEqual(
    generate({ ...sample, title: "Checkout regression" }).code,
  );
  expect(
    JSON.parse(strFromU8(zip["verification.json"])).attempts[0].verdict,
  ).toBe("match");
  expect(
    Object.values(zip)
      .map((bytes) => strFromU8(bytes))
      .join(""),
  ).not.toContain("secret marker");
  await page.getByText("Clear report").click();
  await page.getByText("Prepare Codex package").click();
  await expect(page.getByText("Download Codex ZIP")).toBeDisabled();
});

test("only explicitly approved masked pixels enter the archive", async ({
  page,
}) => {
  await page.goto("/compare");
  await page.getByText("Prepare Codex package").click();
  const buffer = await page.locator("header").screenshot();
  const input = page.getByLabel(/Optional screenshot/);
  await input.setInputFiles({
    name: "private.png",
    mimeType: "image/png",
    buffer,
  });
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const approve = page.getByLabel(/approve including/);
  await expect(approve).toBeDisabled();
  const clean = await download(page);
  expect(Object.keys(clean)).toHaveLength(7);
  expect(JSON.parse(strFromU8(clean["verification.json"])).attempts).toEqual(
    [],
  );
  await canvas.click({ position: { x: 1, y: 1 } });
  await canvas.click({ position: { x: 25, y: 25 } });
  await approve.check();
  const zip = await download(page);
  const png = zip["screenshots/checkout.png"];
  expect(Object.keys(zip)).toHaveLength(8);
  expect(Buffer.from(png).equals(buffer)).toBe(false);
  expect(
    await page.evaluate(async (data) => {
      const img = await createImageBitmap(new Blob([new Uint8Array(data)]));
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(12, 12, 1, 1).data];
    }, Array.from(png)),
  ).toEqual([0, 0, 0, 255]);
  await canvas.click({ position: { x: 3, y: 3 } });
  await expect(approve).not.toBeChecked();
  await page.getByText("Remove screenshot").click();
  await expect(canvas).toBeHidden();
  await input.setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg/>"),
  });
  await expect(page.getByText(/Cannot read this PNG/)).toBeVisible();
});
