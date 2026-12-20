import { money } from "./generate";
import { parsePlan, type Plan } from "./replay-file";

export type Evidence = {
  variant: "broken" | "fixed";
  attempt: number;
  phase: "setup" | "reset" | "action" | "assertion";
  reset: boolean;
  step: number;
  outcome: "pass" | "mismatch" | "timeout" | "invalid";
  checkpoint: string | null;
  target: string | null;
  expected: string;
  actual: string | null;
  durationMs: number;
};

export type Verdict = "match" | "pass" | "different" | "invalid";
export type Decision = { verdict: Verdict; reason: string };
export type Attempt = Evidence & Decision;

const invalid = (reason: string): Decision => ({ verdict: "invalid", reason });
const amount = (value: unknown) => typeof value === "string" ? money(value) : undefined;

// Check the evidence against the reviewed plan, never a supplied verdict.
export function classify(plan: Plan, row: Evidence): Decision {
  const expected = amount(plan.expected);
  const observed = amount(plan.observed);
  if (!expected || !observed || expected === observed) return invalid("Invalid reference totals");
  if (row.outcome === "timeout") return invalid("Timed out");
  if (row.reset !== true) return invalid("Cart reset unconfirmed");
  if (row.phase !== "assertion" || row.step !== plan.actions.length)
    return invalid("Incomplete replay");
  if (row.checkpoint !== "checkout") return invalid("Wrong or missing checkpoint");
  if (row.target !== "total") return invalid("Wrong or missing target");
  if (amount(row.expected) !== expected) return invalid("Expected amount changed");
  const actual = amount(row.actual);
  if (!actual) return invalid("Missing or invalid total");
  if (row.outcome !== (actual === expected ? "pass" : "mismatch"))
    return invalid("Inconsistent execution result");
  if (actual === expected) return { verdict: "pass", reason: "Expected total" };
  if (actual === observed) return { verdict: "match", reason: "Reported failure reproduced" };
  return { verdict: "different", reason: "Another checkout total" };
}

export function checkReport(input: string, reference: Plan): Attempt[] {
  if (input.length > 65536) throw Error("Report too large");
  const report = JSON.parse(input);
  if (report?.format !== "rp-verification-2" || report.fixture !== "demo-store" ||
      report.seed !== "cart-01" || report.checkpoint !== "checkout" || report.target !== "total" ||
      !Array.isArray(report.rows) || report.rows.length !== 10)
    throw Error("Not a complete checkout report");
  const plan = parsePlan(JSON.stringify(report.plan));
  if (plan.expected !== reference.expected || plan.observed !== reference.observed ||
      JSON.stringify(plan.actions) !== JSON.stringify(reference.actions))
    throw Error("Report is for another case");
  const seen = new Set<string>();
  return report.rows.map((row: Evidence) => {
    if (!["broken", "fixed"].includes(row.variant) || !Number.isInteger(row.attempt) ||
        row.attempt < 1 || row.attempt > 5 || !Number.isSafeInteger(row.durationMs) ||
        row.durationMs < 0 || !["setup","reset","action","assertion"].includes(row.phase) ||
        !["pass","mismatch","timeout","invalid"].includes(row.outcome))
      throw Error("Invalid attempt");
    const id = row.variant + "-" + row.attempt;
    if (seen.has(id)) throw Error("Repeated attempt");
    seen.add(id);
    return { ...row, ...classify(reference, row) };
  });
}
