import { test, expect } from "@playwright/test";
test("cart resets and reproduces the coupon defect only in broken mode", async ({
  page,
}) => {
  await page.goto("/store");
  for (const amount of ["₹1,000", "₹900"]) {
    for (const name of ["Add headphones", "Apply SAVE10", "Checkout"])
      await page.getByRole("button", { name }).click();
    await expect(page.getByTestId("total")).toHaveText(amount);
    await page.getByText("Reset cart").click();
    await expect(page.getByTestId("total")).toHaveText("₹0");
    await page.getByRole("checkbox").check();
  }
});
test("synthetic session creates, revises, preserves stale edits and deletes", async ({
  page,
}) => {
  const user = {
    email: "tester@example.invalid",
    id: "fixture",
    aud: "authenticated",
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
  let version = 0,
    body = { title: "" },
    stale = false;
  await page.route("**/v1/cases**", (r) => {
    const req = r.request();
    expect(req.headers().authorization).toBe("Bearer fixture");
    const path = new URL(req.url()).pathname;
    if (req.method() === "DELETE") {
      version = 0;
      return r.fulfill({ status: 202, json: { cleanupId: "test" } });
    }
    if (req.method() === "PATCH") {
      expect(req.headers()["if-match"]).toBe('"' + version + '"');
      if (stale) return r.fulfill({ status: 412, json: {} });
    }
    if (req.method() !== "GET") {
      body = req.postDataJSON();
      expect(body).not.toHaveProperty("caseId");
      return r.fulfill({ json: { caseId: "one", version: ++version } });
    }
    if (path.endsWith("revisions")) return r.fulfill({ json: [{ version }] });
    if (path.endsWith("one"))
      return r.fulfill({ json: { ...body, caseId: "one", version } });
    return r.fulfill({
      json: {
        items: version ? [{ id: "one", title: body.title, version }] : [],
        nextCursor: null,
      },
    });
  });
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("fixture-only");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Sign in");
  await click("Save case");
  await click("Coupon ignored at checkout · v1");
  await page.getByLabel("Case title").fill("Edited");
  await click("Save case");
  await expect(page.getByText("Saved version 2")).toBeVisible();
  await click("Revision history");
  await click("v2");
  await expect(page.getByText(/v2 · Expected/)).toBeVisible();
  stale = true;
  await page.getByLabel("Case title").fill("Unsaved");
  await click("Save case");
  await expect(page.getByText(/Server v2/)).toBeVisible();
  await expect(page.getByLabel("Case title")).toHaveValue("Unsaved");
  await click("Discard draft and reload");
  await expect(page.getByLabel("Case title")).toHaveValue("Edited");
  page.once("dialog", (d) => d.accept());
  await click("Delete case");
  await expect(page.getByText(/Cleanup queued/)).toBeVisible();
});
