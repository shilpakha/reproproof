export type Step = {
  action: string;
  locator: { role?: string; name?: string; testId?: string };
  value?: string;
  route?: string;
};
const click = (name: string) => ({
  action: "click",
  locator: { role: "button", name },
});
export const catalog: Record<string, Step> = {
  add: click("Add headphones"),
  apply: click("Apply SAVE10"),
  pay: click("Checkout"),
  coupon: { action: "fill", locator: { testId: "coupon" }, value: "SAVE10" },
  gift: { action: "check", locator: { testId: "gift" } },
  ...Object.fromEntries(
    ["standard", "express"].map((value) => [
      value,
      { action: "select", locator: { testId: "delivery" }, value },
    ]),
  ),
  ...Object.fromEntries(
    ["cart", "checkout"].map((route) => [
      route,
      { action: "navigate", locator: { testId: "page" }, route },
    ]),
  ),
};
