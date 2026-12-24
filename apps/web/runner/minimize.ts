import type { Verdict } from "../app/matching";
import { parsePlan, type Plan } from "../app/replay-file";

type Probe = (
  plan: Plan,
  variant: "broken" | "fixed",
  run: number,
) => Promise<Verdict>;

export async function minimize(raw: string, probe: Probe) {
  const started = Date.now();
  const original = parsePlan(raw);
  const trace: { removed: number[]; broken: Verdict; fixed?: Verdict }[] = [];
  async function verify(plan: Plan) {
    for (let run = 1; run <= 5; run++) {
      if (
        (await probe(plan, "broken", run)) !== "match" ||
        (await probe(plan, "fixed", run)) !== "pass"
      )
        return false;
    }
    return true;
  }
  if (!(await verify(original)))
    throw Error("Need five matching failures and five fixed passes");

  // Track original positions even when an action occurs several times.
  let kept = original.actions.map((_, i) => i);
  let best = original;
  let parts = 2;
  const seen = new Set<string>();
  search: while (kept.length >= 2) {
    for (let part = 0; part < parts; part++) {
      const lo = Math.floor((part * kept.length) / parts);
      const hi = Math.floor(((part + 1) * kept.length) / parts);
      const next = kept.slice(0, lo).concat(kept.slice(hi));
      const actions = next.map((i) => original.actions[i]);
      const key = JSON.stringify(actions);
      if (seen.has(key)) continue;
      seen.add(key);
      let candidate: Plan;
      try {
        candidate = parsePlan(JSON.stringify({ ...original, actions }));
      } catch {
        continue; // Missing prerequisites or checkout. Never execute these.
      }
      if (trace.length >= 30) break search;
      const broken = await probe(candidate, "broken", 1);
      // Without the coupon both variants can show the same wrong amount.
      const fixed =
        broken === "match" ? await probe(candidate, "fixed", 1) : undefined;
      trace.push({
        removed: kept.slice(lo, hi).map((i) => i + 1),
        broken,
        fixed,
      });
      if (fixed === "pass") {
        best = candidate;
        kept = next;
        parts = Math.min(kept.length, Math.max(2, parts - 1));
        continue search;
      }
    }
    if (parts === kept.length) break;
    parts = Math.min(kept.length, parts * 2);
  }
  const fallback = best !== original && !(await verify(best));
  const plan = fallback ? original : best;
  const removed = fallback
    ? []
    : original.actions.flatMap((action, i) =>
        kept.includes(i) ? [] : [{ step: i + 1, action }],
      );
  return {
    original,
    plan,
    removed,
    trace,
    fallback,
    durationMs: Date.now() - started,
  };
}
