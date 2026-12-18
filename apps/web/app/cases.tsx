"use client";
import { useState, useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button } from "../components/ui/button";
import { Timeline, clean, type Step } from "./timeline";
import Link from "next/link";
const api =
  process.env.NEXT_PUBLIC_API_URL || "https://reproproof-api.onrender.com";
const sample = {
  title: "Coupon ignored at checkout",
  fixtureId: "demo-store",
  seed: "cart-01",
  steps: [
    { action: "click", locator: { role: "button", name: "Add headphones" } },
    { action: "click", locator: { role: "button", name: "Apply SAVE10" } },
    { action: "click", locator: { role: "button", name: "Checkout" } },
  ],
  assertion: {
    checkpoint: "checkout",
    target: { testId: "total" },
    expected: "₹900",
    observed: "₹1,000",
  },
};
type Detail = Omit<typeof sample, "steps"> & { steps: Step[] } & {
  caseId?: string;
  version?: number;
};
type Row = { id: string; title: string; version: number };
type Props = { auth: SupabaseClient["auth"]; owner: string };
async function request<T>(
  { auth, owner }: Props,
  path = "",
  method = "GET",
  draft?: Detail,
): Promise<T> {
  const {
    data: { session },
  } = await auth.getSession();
  if (!session || session.user.email !== owner)
    throw Error("Please sign in again.");
  const headers = new Headers({
    Authorization: "Bearer " + session.access_token,
  });
  let body;
  if (draft) {
    const { title, seed, fixtureId, steps, assertion } = draft;
    body = JSON.stringify({
      title: title.trim(),
      seed,
      fixtureId,
      steps: clean(steps),
      assertion,
    });
    headers.set("Content-Type", "application/json");
    if (method === "PATCH") headers.set("If-Match", '"' + draft.version + '"');
  }
  const r = await fetch(api + "/v1/cases" + path, {
    headers,
    method,
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(75000),
  });
  if (r.status === 412) throw Error("conflict");
  if (!r.ok)
    throw Error(
      r.status === 422
        ? "Check the title and enter two different rupee amounts."
        : r.status === 401
          ? "Please sign in again."
          : "Case request failed. Refresh the list before retrying.",
    );
  return r.json();
}
type List = { items: Row[]; nextCursor: string | null };
export default function Cases(props: Props) {
  const { auth, owner } = props;
  const [list, setList] = useState<List>(),
    [draft, set] = useState<Detail>(sample),
    [conflict, compare] = useState<Detail>(),
    [history, revisions] = useState<number[]>([]),
    [past, preview] = useState<Detail>(),
    [message, notify] = useState("Loading cases…"),
    [busy, lock] = useState(true);
  useEffect(() => {
    let live = true;
    request<List>({ auth, owner })
      .then((data) => {
        if (live) {
          setList(data);
          notify("");
        }
      })
      .catch(() => {
        if (live) notify("Could not load cases. Try Refresh.");
      })
      .finally(() => {
        if (live) lock(false);
      });
    return () => {
      live = false;
    };
  }, [auth, owner]);
  function edit(value: Detail) {
    set(value);
    compare(undefined);
    preview(undefined);
    revisions([]);
  }
  async function run(action: () => Promise<void>) {
    lock(true);
    notify("Working…");
    try {
      await action();
    } catch (e) {
      notify(
        e instanceof Error && e.message.endsWith(".")
          ? e.message
          : "Connection interrupted. Refresh before retrying.",
      );
    } finally {
      lock(false);
    }
  }
  async function refresh(cursor?: string) {
    const data = await request<List>(
      props,
      cursor ? "?cursor=" + encodeURIComponent(cursor) : "",
    );
    setList(
      cursor
        ? { ...data, items: [...(list?.items || []), ...data.items] }
        : data,
    );
    notify("");
  }
  async function open(id: string) {
    const path = "/" + id;
    const [detail, versions] = await Promise.all([
      request<Detail>(props, path),
      request<{ version: number }[]>(props, path + "/revisions"),
    ]);
    edit(detail);
    revisions(versions.map((v) => v.version));
    notify("");
  }
  async function save(copy = false) {
    if (!draft.steps.length) {
      notify("Add a step before saving.");
      return;
    }
    const id = copy ? undefined : draft.caseId;
    let result;
    try {
      result = await request<{ caseId: string; version: number }>(
        props,
        id ? "/" + id : "",
        id ? "PATCH" : "POST",
        draft,
      );
    } catch (e) {
      if (id && e instanceof Error && e.message === "conflict") {
        compare(await request<Detail>(props, "/" + id));
        notify("Newer version found. Your draft is still here.");
        return;
      }
      throw e;
    }
    edit({ ...draft, ...result });
    await refresh();
    notify("Saved version " + result.version);
  }
  return (
    <fieldset disabled={busy} className="grid min-w-0 gap-4 my-5">
      <div className="flex justify-between text-violet-800">
        <button onClick={() => run(() => refresh())}>Refresh</button>
        <button
          onClick={() => {
            edit(sample);
            notify("");
          }}
        >
          + New case
        </button>
      </div>
      {list && !list.items.length && (
        <p>No saved cases yet. Review the sample below.</p>
      )}
      {list?.items.map((r) => (
        <button
          className="text-left break-all border-b border-slate-200 pb-2"
          key={r.id}
          onClick={() => run(() => open(r.id))}
        >
          {r.title} · v{r.version}
        </button>
      ))}
      {list?.nextCursor && (
        <button onClick={() => run(() => refresh(list.nextCursor!))}>
          Load more
        </button>
      )}
      <form
        className="grid gap-3 rounded-xl bg-violet-50 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => save());
        }}
      >
        <strong>
          {draft.caseId ? "Editing v" + draft.version : "New checkout case"}
        </strong>
        <label>
          Case title
          <input
            required
            maxLength={200}
            value={draft.title}
            onChange={(e) => set({ ...draft, title: e.target.value })}
          />
        </label>
        <Timeline
          steps={draft.steps}
          update={(steps) => set({ ...draft, steps })}
          load={(steps) => {
            edit({ ...sample, steps });
            notify(
              "Imported as a new case. Check the sample totals before saving.",
            );
          }}
        />
        <Link className="underline" href="/store" target="_blank">
          Try checkout in a new tab
        </Link>
        {(["expected", "observed"] as const).map((k) => (
          <label key={k}>
            {k === "expected" ? "Expected" : "Observed"} total
            <input
              required
              value={draft.assertion[k]}
              onChange={(e) =>
                set({
                  ...draft,
                  assertion: { ...draft.assertion, [k]: e.target.value },
                })
              }
            />
          </label>
        ))}
        {conflict ? (
          <div className="grid gap-3">
            <p className="break-all">
              Server v{conflict.version} · {conflict.title} · expected{" "}
              {conflict.assertion.expected}, observed{" "}
              {conflict.assertion.observed}
            </p>
            <button
              type="button"
              onClick={() => run(() => open(conflict.caseId!))}
            >
              Discard draft and reload
            </button>
            <Button type="button" onClick={() => run(() => save(true))}>
              Save draft as copy
            </Button>
          </div>
        ) : (
          <Button disabled={!draft.title.trim() || !draft.steps.length}>
            Save case
          </Button>
        )}
      </form>
      <p role="status">{message}</p>
      {draft.caseId && (
        <>
          <button
            onClick={() =>
              run(async () => {
                const rows = await request<{ version: number }[]>(
                  props,
                  "/" + draft.caseId + "/revisions",
                );
                revisions(rows.map((r) => r.version));
                notify("");
              })
            }
          >
            Revision history
          </button>
          <div className="flex gap-3 flex-wrap">
            {history.map((v) => (
              <button
                key={v}
                onClick={() =>
                  run(async () => {
                    preview(
                      await request<Detail>(
                        props,
                        "/" + draft.caseId + "?version=" + v,
                      ),
                    );
                    notify("");
                  })
                }
              >
                v{v}
              </button>
            ))}
          </div>
          {past && (
            <p>
              v{past.version} · Expected {past.assertion.expected} · Observed{" "}
              {past.assertion.observed}
            </p>
          )}
          <button
            className="text-red-700"
            onClick={() => {
              if (
                confirm("Delete this case and queue its evidence for cleanup?")
              )
                run(async () => {
                  await request(props, "/" + draft.caseId, "DELETE");
                  edit(sample);
                  await refresh();
                  notify("Case removed. Cleanup queued.");
                });
            }}
          >
            Delete case
          </button>
        </>
      )}
    </fieldset>
  );
}
