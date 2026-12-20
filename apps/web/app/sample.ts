export const sample = {
  title: "Coupon ignored at checkout",
  fixtureId: "demo-store",
  seed: "cart-01",
  steps: [
    { action: "click", locator: { role: "button", name: "Add headphones" } },
    { action: "click", locator: { role: "button", name: "Apply SAVE10" } },
    { action: "click", locator: { role: "button", name: "Checkout" } },
  ],
  assertion: {
    checkpoint: "checkout",
    target: { testId: "total" },
    expected: "₹900",
    observed: "₹1,000",
  },
};
