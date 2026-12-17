"use client";
import { useState } from "react";
import {
  ShoppingBag,
  Star,
  X,
  TicketPercent,
  Info,
  CreditCard,
  Check,
  ArrowRight,
  Download,
  GitBranch,
  Minus,
} from "lucide-react";
const labels = [
  "Add headphones",
  "Open reviews",
  "Close reviews",
  "Apply SAVE10",
  "View delivery help",
  "Close help",
  "Go to checkout",
];
const kept = [0, 3, 6];
const icons = [ShoppingBag, Star, X, TicketPercent, Info, X, CreditCard];
const report = {
  synthetic: true,
  case: "RP-104",
  steps: kept.map((i) => labels[i]),
  seed: "cart-01",
  expected: 900,
  before: Array(5).fill(1000),
  after: Array(5).fill(900),
};
export default function Replay({ compact = false }: { compact?: boolean }) {
  const [stage, set] = useState(compact ? 1 : 0);
  return (
    <section className="panel" aria-label="Sample checkout test">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-mono text-indigo-200">
          <GitBranch size={15} /> RP-104
        </span>
        <span className="text-xs text-indigo-200">Synthetic example</span>
      </div>
      <h2 className="my-4 text-xl">Coupon ignored at checkout</h2>
      <div className="switch">
        {["Original", "Reduced", "Fix check"].map((label, i) => (
          <button aria-pressed={i === stage} key={label} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {stage < 2 ? (
          <>
            {labels.map((label, i) => {
              const Icon = icons[i],
                removed = stage === 1 && !kept.includes(i);
              return (
                <div key={i} className={"step " + (removed ? "removed" : "")}>
                  <small>0{i + 1}</small>
                  <Icon size={16} />
                  <span>{label}</span>
                  {removed ? (
                    <Minus aria-label="Removed" size={16} />
                  ) : (
                    <Check aria-label="Included" size={16} />
                  )}
                </div>
              );
            })}
            <div className="result">
              <b>{stage === 1 ? "3 of 7 steps kept" : "7 recorded steps"}</b>
              <span>5/5 failures reproduced</span>
            </div>
          </>
        ) : (
          <>
            <div className="step">
              <span>Attempt</span>
              <span>Before</span>
              <span>After</span>
            </div>
            {report.before.map((value, i) => (
              <div key={i} className="step">
                <span>Run {i + 1}</span>
                <span className="text-rose-200">₹{value} ×</span>
                <span className="text-emerald-200">₹900 ✓</span>
              </div>
            ))}
            <div className="result">
              <b>5/5 passed after fix</b>
              <span>Same test · cart-01</span>
            </div>
          </>
        )}
      </div>
      {!compact && (
        <div className="mt-5 flex justify-end">
          {stage < 2 ? (
            <button
              className="flex items-center gap-2"
              onClick={() => set(stage + 1)}
            >
              {stage ? "Compare fix" : "Show reduction"}{" "}
              <ArrowRight size={17} />
            </button>
          ) : (
            <a
              className="flex gap-2 items-center"
              download="RP-104.json"
              href={
                "data:application/json," +
                encodeURIComponent(JSON.stringify(report, null, 2))
              }
            >
              <Download size={17} /> Download sample JSON
            </a>
          )}
        </div>
      )}
    </section>
  );
}
