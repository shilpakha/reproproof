import { parsePlan } from "../replay-file";
import { catalog } from "../catalog";
import { generate } from "../generate";

function requireValid(ok: boolean) {
  if (!ok) throw Error("Invalid summary");
}

export function readSummary(raw: string) {
  if (raw.length > 65536) throw Error("Large summary");
  const data = JSON.parse(raw);
  const parse = (value: unknown) => parsePlan(JSON.stringify(value));
  const original = parse(data.original),
    plan = parse(data.plan);
  const { fallback, durationMs, trace, removed } = data;
  requireValid(
    typeof fallback === "boolean" &&
      Number.isSafeInteger(durationMs) &&
      durationMs >= 0 &&
      Array.isArray(trace) &&
      trace.length <= 30 &&
      Array.isArray(removed) &&
      plan.expected === original.expected &&
      plan.observed === original.observed,
  );
  // Reconstruct accepted deletions by original position, including repeated actions.
  const verdicts = ["match", "different", "pass", "invalid"];
  let kept = original.actions.map((_, i) => i + 1);
  for (const row of trace) {
    const ids = row.removed;
    requireValid(
      Array.isArray(ids) &&
        ids.length > 0 &&
        ids.length < kept.length &&
        verdicts.includes(row.broken) &&
        (row.broken === "match"
          ? verdicts.includes(row.fixed)
          : row.fixed === undefined),
    );
    const start = kept.indexOf(ids[0]);
    requireValid(
      start >= 0 &&
        ids.every((id: number, i: number) => kept[start + i] === id),
    );
    const next = kept.filter((id) => !ids.includes(id));
    parse({ ...original, actions: next.map((id) => original.actions[id - 1]) });
    if (row.fixed === "pass") kept = next;
  }
  if (fallback) {
    requireValid(kept.length < original.actions.length);
    kept = original.actions.map((_, i) => i + 1);
  }
  requireValid(
    kept.length === plan.actions.length &&
      kept.every((id, i) => plan.actions[i] === original.actions[id - 1]),
  );
  const dropped = original.actions.flatMap((action, i) =>
    kept.includes(i + 1) ? [] : [{ step: i + 1, action }],
  );
  requireValid(
    removed.length === dropped.length &&
      dropped.every(
        ({ step, action }, i) =>
          removed[i]?.step === step && removed[i]?.action === action,
      ),
  );
  const { code } = generate({
    title: "Checkout regression",
    steps: plan.actions.map((key) => catalog[key]),
    assertion: plan,
  });
  if (!code) throw Error("Unsupported plan");
  return {
    original,
    plan,
    kept,
    code,
    fallback: Boolean(fallback),
    seconds: (durationMs / 1000).toFixed(2),
    percent: ((100 * dropped.length) / original.actions.length).toFixed(1),
  };
}
