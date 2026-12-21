import { expect, test } from "@playwright/test";
import { summarize } from "../app/reliability";
import type { Verdict } from "../app/matching";

function sample(...values: Verdict[]) {
  return summarize(
    values.map((verdict) => ({
      verdict,
      reset: verdict !== "invalid",
      phase: verdict === "invalid" ? "reset" : "assertion",
    })),
  );
}

test("mixed passes and matching failures indicate intermittent reproduction", () => {
  expect(
    sample("match", "match", "pass", "different", "invalid"),
  ).toMatchObject({
    label: "Intermittent reproduction",
    percent: 40,
    setupErrors: 1,
    invalid: 1,
    different: 1,
    pass: 1,
  });
});

test("invalid attempts never inflate the rate or imply a fix", () => {
  expect(sample("match", "match", "match", "match", "invalid")).toMatchObject({
    label: "Inconclusive sample",
    percent: 80,
  });
  expect(
    sample("invalid", "invalid", "invalid", "invalid", "invalid"),
  ).toMatchObject({
    label: "Inconclusive sample",
    percent: 0,
    setupErrors: 5,
    pass: 0,
  });
  expect(() => sample("match")).toThrow("five attempts");
});

test("only five passes count as all passing", () => {
  expect(sample("pass", "pass", "pass", "pass", "different").label).toBe(
    "Different failure observed",
  );
  expect(sample("pass", "pass", "pass", "pass", "pass").label).toBe(
    "All checks passed",
  );
  expect(sample("match", "match", "match", "match", "match").label).toBe(
    "Consistent reproduction",
  );
});
