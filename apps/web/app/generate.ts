import type { Step } from "./catalog";

export type Review = {
  title: string;
  steps: Step[];
  assertion: { expected: string; observed: string };
};

export function money(raw: string) {
  if (!/^₹?(?:[0-9]{1,8}|[0-9]{1,3}(?:,[0-9]{3}){1,2})$/.test(raw)) return;
  return "₹" + Number(raw.replace(/[₹,]/g, "")).toLocaleString("en-US");
}

// Map reviewed fixture actions to fixed templates. Never interpolate a supplied selector.
export function generate({ title, steps, assertion }: Review) {
  const expected = money(assertion.expected);
  const observed = money(assertion.observed);
  if (!expected || !observed || expected === observed)
    return { error: "Enter two different whole rupee amounts." };
  if (!title.trim() || title.length > 200 || /[\x00-\x1f\x7f]/.test(title))
    return { error: "Enter a single-line case title." };
  if (!steps.length || steps.length > 200)
    return { error: "Use 1 to 200 reviewed actions." };

  const lines = [
    'import { test, expect } from "@playwright/test";',
    '',
    '// Local demo-store · cart-01 · observed ' + observed,
    'test(' + JSON.stringify(title.trim()) + ', async ({ page }) => {',
    '  await page.goto("http://localhost:3123/store");',
    '  await expect(page.getByTestId("total")).toHaveText("₹0");',
    '  if (process.env.REPRO_FIXED === "1")',
    '    await page.getByLabel("Use fixed checkout").check();',
  ];
  let added = false, applied = false, gift = false, expanded = false, paid = false;
  for (const [index, step] of steps.entries()) {
    const { action, locator, value, route } = step;
    const invalid = { error: "Check step " + (index + 1) + ". Use supported store actions in checkout order." };
    if (action === "click" && locator.role === "button" && !paid) {
      const name = locator.name;
      if (name === "Add headphones" && !added) added = true;
      else if (name === "Apply SAVE10" && added && !applied) applied = true;
      else if (name === "Checkout" && added) paid = true;
      else return invalid;
      lines.push('  await page.getByRole("button", { name: ' + JSON.stringify(name) + ', exact: true }).click();');
      continue;
    }
    if (!expanded) {
      lines.push('  await page.getByText("Optional checkout settings", { exact: true }).click();');
      expanded = true;
    }
    if (action === "fill" && locator.testId === "coupon" && value === "SAVE10")
      lines.push('  await page.getByTestId("coupon").fill("SAVE10");');
    else if (action === "select" && locator.testId === "delivery" && (value === "standard" || value === "express"))
      lines.push('  await page.getByTestId("delivery").selectOption(' + JSON.stringify(value) + ');');
    else if (action === "check" && locator.testId === "gift" && !gift) {
      gift = true;
      lines.push('  await page.getByTestId("gift").check();');
    } else if (action === "navigate" && locator.testId === "page" && (route === "cart" || route === "checkout"))
      lines.push('  await page.getByRole("link", { name: "' + (route === "cart" ? "Cart" : "Total") + '", exact: true }).click();');
    else return invalid;
  }
  if (!paid) return { error: "Add headphones and reach Checkout before asserting the total." };
  lines.push(
    '  await expect(page.getByText("Checkout total", { exact: false })).toBeVisible();',
    '  await expect(page.getByTestId("total"), "Checkout total mismatch").toHaveText(' + JSON.stringify(expected) + ', { timeout: 2000 });',
    '});', ''
  );
  return { code: lines.join("\n") };
}
