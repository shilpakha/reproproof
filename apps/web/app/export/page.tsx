"use client";
import { useState } from "react";
import Link from "next/link";
import { sample } from "../sample";
import { SpecExport } from "../spec-export";
import { Timeline } from "../timeline";
import type { Review } from "../generate";

export default function ExportPage() {
  const [draft, set] = useState<Review>(sample);
  function change(key: "expected" | "observed", value: string) {
    set({ ...draft, assertion: { ...draft.assertion, [key]: value } });
  }
  return (
    <section className="box grid gap-4" style={{width:"min(660px, 94%)"}}>
      <small className="text-violet-700">DEMO STORE · CART-01</small>
      <h1>Build a regression test</h1>
      <Link className="text-violet-700 underline" href="/compare" target="_blank" rel="noopener">Compare original and minimized steps (new tab) ↗</Link>
      <p>Try the sample or import a local recording. Edits stay in this tab. Imported cases start with blank totals.</p>
      <label>Case title<input maxLength={200} value={draft.title} onChange={e => set({...draft,title:e.target.value})}/></label>
      <Timeline steps={draft.steps} update={steps => set({...draft,steps})}
        load={steps => set({title:"Recorded checkout",steps,assertion:{expected:"",observed:""}})} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Expected total<input value={draft.assertion.expected} onChange={e=>change("expected",e.target.value)} /></label>
        <label>Observed total<input value={draft.assertion.observed} onChange={e=>change("observed",e.target.value)} /></label>
      </div>
      <SpecExport review={draft} pick={amount=>change("observed",amount)} />
      <details><summary>Run the downloaded file</summary>
        <p>Place reproduction.spec.ts in apps/web/tests. From apps/web after installing dependencies and Chromium, run npm run build, then npx playwright test reproduction.spec.ts. Repeat with REPRO_FIXED=1 to check the fix.</p>
      </details>
    </section>
  );
}
