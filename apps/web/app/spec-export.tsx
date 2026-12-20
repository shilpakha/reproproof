"use client";
import { useRef, useState } from "react";
import { ReportCheck } from "./report-check";
import { planFor } from "./replay-file";
import { Button } from "../components/ui/button";
import { generate, type Review } from "./generate";

export function SpecExport({ review, pick }: {
  review: Review;
  pick: (amount: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [open, toggle] = useState(false);
  const [note, report] = useState("");
  const result = generate(review);

  function choose() {
    const doc = frame.current?.contentDocument;
    const targets = doc?.querySelectorAll('[data-fixture="cart-01"] [data-testid="total"]');
    const target = targets?.length === 1 ? targets[0] : null;
    const value = target?.textContent?.trim();
    if (!target?.getClientRects().length || target.parentElement?.dataset.stage !== "checkout" ||
        !value || !/^₹[0-9,]+$/.test(value)) {
      report("Complete checkout first. One visible checkout total is required.");
      return;
    }
    pick(value);
    report("Observed total set to " + value + ". Confirm the expected amount above.");
    toggle(false);
  }
  let plan;
  if (result.code) {
    try { plan = planFor(review); } catch { /* Only canonical steps are replayable. */ }
  }
  return (
    <section className="grid min-w-0 gap-3 border-t border-violet-200 pt-4">
      <strong>Checkout assertion</strong>
      <p className="text-sm">Check the visible total after checkout. Review both amounts before exporting.</p>
      <button type="button" className="text-violet-800 underline" onClick={() => {toggle(!open); report("");}}>
        {open ? "Close store" : "Pick observed total"}
      </button>
      {open && <>
        <p className="text-sm">Repeat your steps in this fresh cart. Then select the checkout total below.</p>
        <iframe title="Assertion store" src="/store" ref={frame} className="h-96 w-full rounded-xl border border-violet-200 bg-white" />
        <Button type="button" onClick={choose}>Use visible checkout total</Button>
      </>}
      {note && <p aria-live="polite" className="text-sm">{note}</p>}
      {result.code ? <>
        <details className="min-w-0">
          <summary className="cursor-pointer font-semibold">Preview Playwright test</summary>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-slate-950 p-3 text-xs text-slate-100">{result.code}</pre>
        </details>
        <a className="rounded-xl bg-slate-900 px-3 py-3 text-center text-sm font-semibold text-white"
           download="reproduction.spec.ts"
           href={"data:text/plain;charset=utf-8," + encodeURIComponent(result.code)}>
          Download Playwright test
        </a>
        {plan && <>
          <a download="checkout.replay.json" className="rounded-xl border border-violet-300 px-3 py-3 text-center text-sm font-semibold text-violet-900"
             href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(plan, null, 2))}>
            Download replay plan
          </a>
          <details>
            <summary>Run five clean attempts per variant</summary>
            <p className="text-sm">Place checkout.replay.json in apps/web. After building, run <code>npm run replay:case</code> there. The runner writes results under artifacts/replay. The plan excludes your title and session.</p>
          </details>
          <ReportCheck key={JSON.stringify(plan)} plan={plan} />
        </>}
        <small>Runs against localhost on port 3123. Downloading does not run or save the test.</small>
      </> : <p role="alert">{result.error}</p>}
    </section>
  );
}
