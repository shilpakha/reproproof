import { test, expect } from "@playwright/test";

test("forgot password requests a Supabase recovery link without disclosing registration", async ({
  page,
}) => {
  let attempts = 0;
  await page.route("**/auth/v1/recover**", async (r) => {
    expect(r.request().postDataJSON().email).toBe("recover@example.invalid");
    expect(new URL(r.request().url()).searchParams.get("redirect_to")).toBe(
      "http://localhost:3123/login",
    );
    await r.fulfill(
      ++attempts === 1
        ? { status: 429, json: { message: "rate limited" } }
        : { json: {} },
    );
  });
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(
    page.getByRole("heading", { name: "Forgot password?" }),
  ).toBeVisible();
  await page.getByLabel("Email").fill("recover@example.invalid");
  const send = page.getByRole("button", { name: "Send reset link" });
  await send.click();
  await expect(page.getByRole("status")).toContainText("Too many");
  await send.click();
  await expect(page.getByRole("status")).toContainText("If an account exists");
  await page.getByText("Back to sign in").click();
  await expect(page).toHaveURL(/\/login$/);
});
const fragment =
  "#type=recovery&access_token=synthetic-access&refresh_token=synthetic-refresh&expires_in=3600&token_type=bearer";
for (const path of ["/login", "/"]) {
  test("isolated password update at " + path, async ({ page }) => {
    let writes = 0;
    const user = {
      id: "fixture",
      email: "recover@example.invalid",
      app_metadata: {},
      user_metadata: {},
    };
    await page.route("**/auth/v1/user**", async (r) => {
      expect(r.request().headers().authorization).toBe(
        "Bearer synthetic-access",
      );
      if (r.request().method() === "PUT") {
        writes++;
        expect(r.request().postDataJSON().password).toBe(
          "new-fixture-password",
        );
      }
      await r.fulfill({ json: user });
    });
    await page.route("**/auth/v1/logout**", (r) => r.fulfill({ status: 204 }));
    await page.goto(path + fragment);
    await expect(page.getByText(/Choose a new password for/)).toBeVisible();
    expect(page.url()).not.toContain("synthetic");
    expect(
      await page.evaluate(() => JSON.stringify(localStorage)),
    ).not.toContain("synthetic");
    await page.getByLabel("New password").fill("new-fixture-password");
    await page.getByLabel("Confirm password").fill("different");
    const submit = page.getByRole("button", { name: "Update password" });
    await submit.click();
    await expect(page.getByRole("status")).toContainText("do not match");
    expect(writes).toBe(0);
    await page.getByLabel("Confirm password").fill("new-fixture-password");
    await submit.click();
    await expect(
      page.getByRole("heading", { name: "Password updated" }),
    ).toBeVisible();
    expect(writes).toBe(1);
  });
}
test("expired and rejected links cannot change a password", async ({
  page,
}) => {
  await page.route("**/auth/v1/user**", (r) =>
    r.fulfill({ status: 401, json: { message: "invalid token" } }),
  );
  for (const hash of [
    "#error=access_denied&error_code=otp_expired",
    fragment,
  ]) {
    await page.goto("/login" + hash);
    await expect(page.getByText("Link unavailable")).toBeVisible();
    await expect(page.getByLabel("New password")).toHaveCount(0);
    await page.getByText("Request a new reset link").click();
    await expect(page).toHaveURL(/forgot-password$/);
  }
});
