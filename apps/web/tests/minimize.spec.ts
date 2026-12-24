import { test, expect } from "@playwright/test";
import { minimize } from "../runner/minimize";
import { attempt } from "../runner/run";
import { planFor } from "../app/replay-file";
import { sample } from "../app/sample";

const base = planFor(sample);
const input = (extras: string[]) =>
  JSON.stringify({ ...base, actions: ["add", ...extras, "apply", "pay"] });

test("real checkout preserves the coupon despite a matching amount without it", async ({
  browser,
}) => {
  test.setTimeout(150000);
  const result = await minimize(
    input(["gift", "express", "standard", "coupon"]),
    async (plan, variant, i) =>
      (await attempt(browser, plan, variant, i)).verdict,
  );
  expect(result.plan).toEqual(base);
  expect(result.fallback).toBe(false);
  expect(result.removed.map((x) => x.step)).toEqual([2, 3, 4, 5]);
  expect(result.trace).toContainEqual({
    removed: [6],
    broken: "match",
    fixed: "match",
  });
});

test("intermittent baseline stops before any removal", async () => {
  await expect(
    minimize(input(["gift"]), async (p, v, i) => {
      expect(p.actions).toHaveLength(4);
      return v === "broken" && i !== 4 ? "match" : "pass";
    }),
  ).rejects.toThrow("five matching failures");
});

test("only exact matches survive and search stops at 30 probes", async () => {
  const extras = Array.from({ length: 100 }, (_, i) =>
    i % 2 ? "express" : "standard",
  );
  const raw = input(extras);
  let probes = 0;
  const result = await minimize(raw, async (p, v) => {
    if (p.actions.length === 103) return v === "broken" ? "match" : "pass";
    return (["invalid", "different", "pass"] as const)[probes++ % 3];
  });
  expect(probes).toBe(30);
  expect(result.plan).toEqual(JSON.parse(raw));
  expect(result.removed).toEqual([]);
});

test("unstable reduction restores original and leaves no removed steps", async () => {
  let checks = 0;
  const result = await minimize(
    input(["express", "express"]),
    async (p, v, i) => {
      if (v === "fixed") return p.actions.includes("apply") ? "pass" : "match";
      if (p.actions.length === 3 && p.actions.includes("apply")) {
        checks++;
        if (i === 5) return "invalid";
      }
      return "match";
    },
  );
  expect(checks).toBe(6);
  expect(result.fallback).toBe(true);
  expect(result.plan).toEqual(result.original);
  expect(result.removed).toEqual([]);
});
