"use client";
import { PackagePanel } from "./package-panel";
import { summarize } from "./reliability";
import { useRef, useState } from "react";
import { checkReport, type Attempt } from "./matching";
import type { Plan } from "./replay-file";
import { money } from "./generate";

const colors = {
  match: "bg-violet-100 text-violet-900",
  pass: "bg-green-100 text-green-900",
  different: "bg-amber-100 text-amber-900",
  invalid: "bg-slate-200 text-slate-900",
};

export function ReportCheck({ plan }: { plan: Plan }) {
  const [rows, show] = useState<Attempt[]>([]);
  const [error, warn] = useState(false);
  const sequence = useRef(0);
  return (
    <section className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <h2 className="font-semibold">Did the same bug recur?</h2>
      <p>Compare a local verification.json with the steps and totals above. This checks file contents in your browser. It cannot authenticate the source.</p>
      <label>Check replay report
        <input type="file" accept=".json" onChange={async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          event.target.value = "";
          const id = ++sequence.current;
          show([]);
          warn(false);
          try {
            if (file.size > 65536) throw Error();
            const result = checkReport(await file.text(), plan);
            if (id === sequence.current) show(result);
          } catch {
            if (id === sequence.current) warn(true);
          }
        }} />
      </label>
      {error && <p role="alert">Use a complete version 2 report for this plan, up to 64 KB. Check the actions and both totals.</p>}
      {rows.length > 0 && <>
        <p>Expected {plan.expected} · Reported {plan.observed}</p>
        <p>Replay reliability counts all five attempts per checkout, including invalid runs. The percentage describes this sample only.</p>
        {(["broken", "fixed"] as const).map(variant =>
          <div key={variant}>
            <h3 className="font-semibold capitalize">{variant} checkout</h3>
            <Reliability rows={rows.filter(row => row.variant === variant)} />
            <ol>{rows.filter(row => row.variant === variant)
              .sort((a,b) => a.attempt - b.attempt)
              .map(row => <li key={row.attempt} className="border-b border-slate-100 py-2">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span>Run {row.attempt} · {typeof row.actual === "string" && money(row.actual) || "—"}</span>
                  <strong className={"rounded-full px-2 py-1 text-xs " + colors[row.verdict]}>{row.verdict}</strong>
                </div>
                <small>{row.reason} · {row.durationMs} ms</small>
              </li>)}</ol>
          </div>)}
        <button type="button" className="underline" onClick={() => show([])}>Clear report</button>
      </>}
      <PackagePanel key={JSON.stringify(rows.map(r=>[r.variant,r.attempt,r.verdict,typeof r.actual==="string"?money(r.actual):null,r.durationMs,r.reason]))} plan={plan} rows={rows}/>
    </section>
  );
}

function Reliability({ rows }: { rows: Attempt[] }) {
  const result = summarize(rows);
  return (
    <div className="my-2 grid gap-2 rounded-xl bg-slate-50 p-4">
      <strong>{result.label}</strong>
      <p>{result.match}/5 matched the reported bug ({result.percent}%)</p>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-violet-600" style={{width: result.percent + "%"}} />
      </div>
      <p>{result.pass} passed · {result.different} different · {result.invalid} invalid</p>
      {result.invalid > 0 && <p>Setup or reset errors among invalid runs: {result.setupErrors}. Review invalid runs before drawing conclusions.</p>}
    </div>
  );
}
