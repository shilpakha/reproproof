import { test, expect } from "@playwright/test";
for (const width of [375, 1366]) {
  test("sample flow " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByText("3 of 7 steps kept")).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByText("Explore demo").click();
    await page.getByText("Show reduction").click();
    await expect(page.locator(".removed")).toHaveCount(4);
    await page.getByText("Compare fix").click();
    await expect(page.getByText("₹900 ✓")).toHaveCount(5);
    const download = page.waitForEvent("download");
    await page.getByText("Download sample JSON").click();
    expect((await download).suggestedFilename()).toBe("RP-104.json");
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
test("signed out workspace and registration validation", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login$/);
  await page.getByText("Create an account").click();
  await expect(page).toHaveURL(/register$/);
  await expect(page.getByLabel("Password")).toHaveAttribute("minlength","8");
  await page.getByLabel("Password").pressSequentially("short");
  await expect(page.getByLabel("Password")).toHaveValue("short");
  expect(
    await page
      .getByLabel("Password")
      .evaluate((el: HTMLInputElement) => el.validity.tooShort),
  ).toBeTruthy();
});
test("sign in error without real credentials", async ({ page }) => {
  await page.route("**/auth/v1/token**", (r) =>
    r.fulfill({ status: 400, json: { message: "Invalid login credentials" } }),
  );
  await page.goto("/login");
  await page.getByLabel("Email").fill("tester@example.invalid");
  await page.getByLabel("Password").fill("fixture-only");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("status")).toContainText("Sign-in failed");
});

test("registration confirms without creating an account", async ({ page }) => {
  await page.route("**/auth/v1/signup**", (route) =>
    route.fulfill({
      status: 200,
      json: { id: "fixture", email: "tester@example.invalid" },
    }),
  );
  await page.goto("/register");
  await page.getByLabel("Email").fill("tester@example.invalid");
  await page.getByLabel("Password").fill("demo-fixture-only");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("Check your email");
});
