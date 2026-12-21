import type { Attempt } from "./matching";

// checkReport verifies five unique slots per variant and recomputes verdicts.
export function summarize(
  rows: Pick<Attempt, "verdict" | "phase" | "reset">[],
) {
  if (rows.length !== 5) throw Error("Expected five attempts");
  const counts = { match: 0, pass: 0, different: 0, invalid: 0 };
  let setupErrors = 0;
  for (const row of rows) {
    counts[row.verdict]++;
    if (
      row.verdict === "invalid" &&
      (row.phase === "setup" || row.phase === "reset" || row.reset !== true)
    )
      setupErrors++;
  }
  const { match, pass, invalid } = counts;
  const label =
    match === 5
      ? "Consistent reproduction"
      : pass === 5
        ? "All checks passed"
        : match && pass
          ? "Intermittent reproduction"
          : invalid
            ? "Inconclusive sample"
            : "Different failure observed";
  return {
    ...counts,
    setupErrors,
    label,
    percent: (match * 100) / rows.length,
  };
}
