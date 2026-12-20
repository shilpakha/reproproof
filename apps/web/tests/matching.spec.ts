import { test, expect } from "@playwright/test";
import { classify, type Evidence } from "../app/matching";
import { planFor } from "../app/replay-file";
import { sample } from "../app/sample";
import { attempt } from "../runner/run";

const plan = planFor(sample);
const original: Evidence = {
  variant: "broken", attempt: 1, durationMs: 200, phase: "assertion",
  reset: true, step: 3, outcome: "mismatch", actual: "₹1,000",
  expected: "₹900", checkpoint: "checkout", target: "total",
};

test("equivalent rupee formats match and a passing amount is not a match", () => {
  expect(classify(plan, {...original, expected:"900", actual:"1000"}).verdict).toBe("match");
  expect(classify(plan, {...original, outcome:"pass", actual:"₹900"}).verdict).toBe("pass");
  expect(classify(plan, {...original, actual:"₹950"}).verdict).toBe("different");
});

const controls: Record<string, Partial<Evidence>> = {
  "wrong checkpoint": {checkpoint:"cart"},
  "wrong target": {target:"subtotal"},
  "altered expectation": {expected:"₹800"},
  "missing total": {actual:null},
  "malformed amount": {actual:"₹1,00"},
  "failed reset": {reset:false},
  "partial sequence": {step:2},
  "locator failure": {phase:"action"},
  "timeout with stale value": {outcome:"timeout"},
  "inconsistent status": {outcome:"pass"},
};
for (const [name, change] of Object.entries(controls)) {
  test(name + " cannot reproduce the original failure", () => {
    expect(classify(plan, {...original, ...change}).verdict).toBe("invalid");
  });
}

test("a real checkout mismatch against another reported amount is different", async ({browser}) => {
  const result = await attempt(browser, {...plan, observed:"₹950"}, "broken", 1);
  expect(result).toMatchObject({outcome:"mismatch", actual:"₹1,000", verdict:"different"});
});
