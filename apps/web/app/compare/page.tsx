"use client";
import { PackagePanel } from "../package-panel";
import Link from "next/link";
import { useRef, useState } from "react";
import example from "./example.json";
import { readSummary } from "./read";

const demo = readSummary(JSON.stringify(example));
const names: Record<string, string> = {
  add: "Add headphones",
  apply: "Apply SAVE10",
  pay: "Checkout",
  coupon: "Enter SAVE10",
  gift: "Select gift wrap",
  standard: "Standard delivery",
  express: "Express delivery",
  cart: "Open cart",
  checkout: "Open total",
};
export default function Compare() {
  const [result, set] = useState<typeof demo | null>(demo);
  const [error, warn] = useState(false);
  const version = useRef(0);
  return (
    <section className="mx-auto my-10 grid grid-cols-1 w-[92%] max-w-3xl gap-5">
      <Link className="text-sm text-violet-700" href="/export">
        ← Test builder
      </Link>
      <h1 className="text-3xl font-bold">Compare replay steps</h1>
      <p>
        Open summary.json from the local minimizer. Your file stays in this tab.
        The viewer checks consistency but cannot verify that a run occurred.
      </p>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="min-w-0 font-semibold">
          Open summary
          <input
            className="block max-w-full file:mr-2 file:rounded-lg file:bg-violet-100 file:p-2"
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              const id = ++version.current;
              set(null);
              warn(false);
              try {
                if (file.size > 65536) throw Error();
                const parsed = readSummary(await file.text());
                if (id === version.current) set(parsed);
              } catch {
                if (id === version.current) warn(true);
              }
            }}
          />
        </label>
        <button
          className="underline"
          onClick={() => {
            version.current++;
            set(demo);
            warn(false);
          }}
        >
          Load example
        </button>
      </div>
      {error && (
        <p role="alert">Use a consistent minimizer summary.json up to 64 KB.</p>
      )}
      {result && <Comparison data={result} />}
    </section>
  );
}
function Comparison({ data }: { data: typeof demo }) {
  const { original, plan, kept, percent, seconds, code, fallback } = data;
  const shorter = kept.length < original.actions.length;
  return (
    <>
      <div className="grid gap-3 rounded-2xl bg-indigo-950 p-6 text-white">
        <p className="text-sm text-indigo-200">
          {data === demo ? "Example run" : "Local report"} · {seconds} s
        </p>
        <h2 className="text-2xl font-semibold">
          {fallback
            ? "Original restored"
            : shorter
              ? percent + "% fewer steps"
              : "Original retained"}
        </h2>
        <div className="h-2 overflow-hidden rounded-full bg-indigo-700">
          <div
            className="h-full bg-teal-300"
            style={{ width: percent + "%" }}
          />
        </div>
        <p>
          {original.actions.length} → {kept.length} steps ·{" "}
          {original.actions.length - kept.length} removed
        </p>
        <p className="text-sm">
          {fallback
            ? "The shorter sequence failed a final recheck. The export uses the original steps."
            : shorter
              ? "The runner kept steps needed to reproduce the bug and check the fix."
              : "No shorter sequence passed both checks during this search."}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {["Original", shorter ? "Minimized" : "Export"].map((heading, col) => (
          <div
            key={heading}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <h2 className="mb-3 font-semibold">{heading}</h2>
            <ol className="grid gap-1">
              {(col ? plan : original).actions.map((key, i) => {
                const gone = !col && !kept.includes(i + 1);
                return (
                  <li
                    key={i}
                    className={
                      "rounded-lg p-2 text-sm " +
                      (gone ? "bg-rose-50 text-rose-900" : "bg-slate-50")
                    }
                  >
                    {i + 1}.{" "}
                    {gone ? (
                      <>
                        <del>{names[key]}</del> · Removed
                      </>
                    ) : (
                      names[key]
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <p>
        Expected {plan.expected} · Reported {plan.observed}
      </p>
      <a
        className="rounded-xl bg-violet-700 p-3 text-center font-semibold text-white"
        download="reproduction.spec.ts"
        href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)}
      >
        Download {shorter ? "minimized" : "original"} Playwright test
      </a>
      <details className="min-w-0">
        <summary className="cursor-pointer">
          Review generated TypeScript
        </summary>
        <pre className="mt-3 overflow-auto text-xs">{code}</pre>
      </details>
      <PackagePanel key={JSON.stringify(plan)} plan={plan}/>
    </>
  );
}
