import { chromium, expect, test } from "@playwright/test";
import path from "node:path";
import { readFile } from "node:fs/promises";
test("MV3 captures only approved unpaused actions and saves reviewed steps", async () => {
  test.setTimeout(90000);
  const ext = path.resolve("recorder/unpacked");
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    executablePath: chromium.executablePath(),
    ignoreDefaultArgs: ["--disable-extensions"],

    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
    baseURL: "http://localhost:3123",
  });
  try {
    const page = await ctx.newPage();
    await page.goto("/store?private=ignored");
    await expect(page.getByText("Studio headphones")).toBeVisible();
    await expect(page.getByText(/ReproProof · Ready/)).toBeVisible();
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Start recording");
    await click("Add headphones");
    await page.getByText("Optional checkout settings").click();
    await click("Pause");
    await page.getByLabel("Delivery").press("ArrowDown");
    await click("Resume");
    await page.getByLabel("Delivery").press("ArrowUp");
    await page
      .getByLabel("Coupon code")
      .evaluate((el) => el.setAttribute("type", "password"));
    await page.getByLabel("Coupon code").fill("SAVE10");
    await page.getByLabel("Coupon code").blur();
    await page
      .getByLabel("Coupon code")
      .evaluate((el) => el.setAttribute("type", "text"));
    await page.getByLabel("Coupon code").fill("private");
    await page.getByLabel("Coupon code").blur();
    await page.getByLabel("Coupon code").fill("SAVE10");
    await page.getByLabel("Coupon code").blur();
    await page.getByLabel("Gift wrap").check();
    await page.getByRole("link", { name: "Total", exact: true }).click();
    await expect(page.getByText(/Recording · 5 steps/)).toBeVisible();
    await click("Apply SAVE10");
    await click("Checkout");
    await click("Stop");
    await page.getByLabel("Delivery").press("ArrowDown");
    const pending = page.waitForEvent("download");
    await click("Download timeline");
    const file = await (await pending).path();
    const raw = await readFile(file, "utf8");
    expect(raw).not.toContain("private");
    expect(JSON.parse(raw).events.map((e: { code: string }) => e.code)).toEqual(
      ["add", "standard", "coupon", "gift", "checkout", "apply", "pay"],
    );
    const user = {
      email: "fixture@example.invalid",
      id: "local",
      app_metadata: {},
      user_metadata: {},
    };
    await page.route("**/auth/v1/token**", (r) =>
      r.fulfill({
        json: {
          user,
          access_token: "fixture",
          refresh_token: "mock",
          expires_in: 3600,
          token_type: "bearer",
        },
      }),
    );
    await page.route("**/auth/v1/user", (r) => r.fulfill({ json: user }));
    let submitted;
    await page.route("**/v1/cases**", (r) => {
      if (r.request().method() === "POST") {
        submitted = r.request().postDataJSON().steps;
        return r.fulfill({ json: { caseId: "one", version: 1 } });
      }
      return r.fulfill({ json: { items: [], nextCursor: null } });
    });
    await page.goto("/login");
    await expect(page.getByText("Start recording")).toHaveCount(0);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill("fixture-only");
    await click("Sign in");
    const input = page.getByLabel("Import local recording");
    await input.setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(raw.replace('"add"', '"__proto__"')),
    });
    await expect(page.getByText(/Invalid recording/)).toBeVisible();
    await input.setInputFiles(file);
    await expect(page.getByText("Timeline · 7 steps")).toBeVisible();
    await click("Remove step 5");
    await page
      .getByLabel("Action 2", { exact: true })
      .selectOption({ label: "select · delivery · express" });
    await click("Save case");
    await expect(page.getByText("Saved version 1")).toBeVisible();
    expect(submitted).toHaveLength(6);
    expect(submitted).toContainEqual({
      action: "select",
      locator: { testId: "delivery" },
      value: "express",
    });
    expect(JSON.stringify(submitted)).not.toMatch(/browser|"ms"/);
  } finally {
    await ctx.close();
  }
});
