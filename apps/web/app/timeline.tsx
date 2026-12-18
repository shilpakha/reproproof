import { useState } from "react";
export type Step = {
  action: string;
  locator: { role?: string; name?: string; testId?: string };
  value?: string;
  route?: string;
};
const click = (name: string) => ({
  action: "click",
  locator: { role: "button", name },
});
const catalog: Record<string, Step> = {
  add: click("Add headphones"),
  apply: click("Apply SAVE10"),
  pay: click("Checkout"),
  coupon: { action: "fill", locator: { testId: "coupon" }, value: "SAVE10" },
  gift: { action: "check", locator: { testId: "gift" } },
  ...Object.fromEntries(
    ["standard", "express"].map((value) => [
      value,
      { action: "select", locator: { testId: "delivery" }, value },
    ]),
  ),
  ...Object.fromEntries(
    ["cart", "checkout"].map((route) => [
      route,
      { action: "navigate", locator: { testId: "page" }, route },
    ]),
  ),
};
function describe(s: Step) {
  return [s.action, s.locator.name || s.locator.testId, s.value || s.route]
    .filter(Boolean)
    .join(" · ");
}
type Timed = Step & { ms?: number; browser?: number };
async function decode(file: File): Promise<Timed[]> {
  if (file.size > 32768) throw Error();
  const data = JSON.parse(await file.text());
  if (
    Object.keys(data).length !== 3 ||
    data.format !== "rp-cart-1" ||
    !Number.isInteger(data.browser) ||
    data.browser < 0 ||
    data.browser > 9999 ||
    !Array.isArray(data.events) ||
    !data.events.length ||
    data.events.length > 200
  )
    throw Error();
  let last = 0;
  return data.events.map(
    ({ code, ms, ...rest }: { code: string; ms: number }) => {
      if (
        Object.keys(rest).length ||
        typeof code !== "string" ||
        !Object.hasOwn(catalog, code) ||
        !Number.isSafeInteger(ms) ||
        ms < last
      )
        throw Error();
      last = ms;
      return { ...catalog[code], ms, browser: data.browser };
    },
  );
}
export function Timeline({
  steps,
  update,
  load,
}: {
  steps: Timed[];
  update: (steps: Timed[]) => void;
  load: (steps: Timed[]) => void;
}) {
  const [error, report] = useState("");
  return (
    <>
      <label>
        Import local recording
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const items = await decode(file);
              report("");
              load(items);
            } catch {
              report(
                "Invalid recording. Choose a ReproProof checkout JSON file under 32 KB.",
              );
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <strong>Timeline · {steps.length} steps</strong>
      {steps[0]?.browser !== undefined && (
        <small>
          Chrome {steps[0].browser} · /store · Timings are preview only. Review
          totals before saving.
        </small>
      )}
      <ol className="grid gap-2 text-sm">
        {steps.map((step, i) => (
          <li key={i} className="rounded-lg bg-white p-2">
            <div className="flex justify-between">
              Step {i + 1}{" "}
              {step.ms !== undefined &&
                " · " + (step.ms / 1000).toFixed(2) + "s"}
              <button
                type="button"
                aria-label={"Remove step " + (i + 1)}
                className="text-red-700"
                onClick={() => update(steps.filter((_, n) => i !== n))}
              >
                Remove
              </button>
            </div>
            <select
              className="w-full py-2"
              aria-label={"Action " + (i + 1)}
              value={describe(step)}
              onChange={(e) =>
                update(
                  steps.map((old, n) =>
                    n !== i
                      ? old
                      : {
                          ...Object.values(catalog).find(
                            (s) => describe(s) === e.target.value,
                          )!,
                          browser: old.browser,
                          ms: old.ms,
                        },
                  ),
                )
              }
            >
              {!Object.values(catalog).some(
                (s) => describe(s) === describe(step),
              ) && <option disabled>{describe(step)}</option>}
              {Object.values(catalog).map((s) => (
                <option key={describe(s)}>{describe(s)}</option>
              ))}
            </select>
          </li>
        ))}
      </ol>
      <button
        type="button"
        disabled={steps.length >= 200}
        onClick={() => update([...steps, catalog.add])}
      >
        + Add step
      </button>
      <details>
        <summary>Preview case steps</summary>
        <pre className="whitespace-pre-wrap break-all text-xs">
          {JSON.stringify(clean(steps), null, 2)}
        </pre>
      </details>
    </>
  );
}
export function clean(steps: Step[]) {
  return steps.map(({ action, locator, value, route }) => ({
    action,
    locator,
    value,
    route,
  }));
}
