import { catalog } from "./catalog";
import { generate, money, type Review } from "./generate";

export type Plan = {
  format: "rp-replay-1";
  expected: string;
  observed: string;
  actions: string[];
};

// Only fixed catalog identifiers leave the editor. Exclude titles, dates and user data.
export function planFor(review: Review): Plan {
  const actions = review.steps.map(step => {
    const entry = Object.entries(catalog).find(([, item]) =>
      step.action === item.action && step.locator?.name === item.locator.name &&
      step.locator?.role === item.locator.role && step.locator?.testId === item.locator.testId &&
      step.value === item.value && step.route === item.route
    );
    if (!entry) throw Error("Unknown checkout action");
    return entry[0];
  });
  const expected = money(review.assertion.expected);
  const observed = money(review.assertion.observed);
  if (!expected || !observed || generate(review).error) throw Error("Invalid checkout");
  return { format: "rp-replay-1", expected, observed, actions };
}

export function parsePlan(raw: string): Plan {
  if (raw.length > 8192) throw Error("Replay file exceeds 8 KB");
  const data = JSON.parse(raw);
  if (data?.format !== "rp-replay-1" || Object.keys(data).length !== 4 ||
      typeof data.expected !== "string" || typeof data.observed !== "string" ||
      !Array.isArray(data.actions) || data.actions.length > 200)
    throw Error("Invalid replay file");
  const steps = data.actions.map((code: unknown) => {
    if (typeof code !== "string" || !Object.hasOwn(catalog, code))
      throw Error("Unsupported action");
    return catalog[code];
  });
  return planFor({ title: "Local checkout", steps, assertion: data });
}
