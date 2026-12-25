"use client";
import { useRef, useState } from "react";
import { strToU8, zipSync } from "fflate";
import { handoff } from "./handoff";
import type { Attempt } from "./matching";
import type { Plan } from "./replay-file";

export function PackagePanel({
  plan,
  rows = [],
}: {
  plan: Plan;
  rows?: Attempt[];
}) {
  const files = handoff(plan, rows);
  const canvas = useRef<HTMLCanvasElement>(null);
  const request = useRef(0);
  const [image, show] = useState(false);
  const [error, warn] = useState(false);
  const [start, mark] = useState<number[] | null>(null);
  const [count, setCount] = useState(0);
  const [approved, approve] = useState(false);
  const [reviewed, review] = useState(false);
  function clear() {
    request.current++;
    show(false);
    warn(false);
    mark(null);
    setCount(0);
    approve(false);
    review(false);
    canvas.current!.width = 1;
  }
  async function load(file: File) {
    clear();
    const id = request.current;
    try {
      if (file.size > 4194304) throw Error();
      const header = new DataView(await file.slice(0, 24).arrayBuffer());
      if (
        header.getUint32(0) !== 0x89504e47 ||
        header.getUint32(4) !== 0x0d0a1a0a ||
        header.getUint32(12) !== 0x49484452 ||
        header.getUint32(16) > 4096 ||
        header.getUint32(20) > 4096 ||
        header.getUint32(16) * header.getUint32(20) > 6000000
      )
        throw Error();
      const bitmap = await createImageBitmap(file);
      try {
        if (id !== request.current || !canvas.current) return;
        const c = canvas.current;
        c.width = bitmap.width;
        c.height = bitmap.height;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(bitmap, 0, 0);
        show(true);
      } finally {
        bitmap.close();
      }
    } catch {
      if (id === request.current) warn(true);
    }
  }
  function download() {
    if (!reviewed) return;
    const entries: Record<string, Uint8Array> = {};
    for (const [name, text] of Object.entries(files))
      entries[name] = strToU8(text);
    if (image && count && approved && !start) {
      const encoded = canvas.current!.toDataURL("image/png").split(",")[1];
      entries["screenshots/checkout.png"] = Uint8Array.from(
        atob(encoded),
        (ch) => ch.charCodeAt(0),
      );
    }
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
        type: "application/zip",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "reproproof.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <details className="min-w-0 rounded-xl border border-violet-200 bg-white p-4 text-sm">
      <summary className="cursor-pointer font-semibold text-violet-900">
        Prepare Codex package
      </summary>
      <p className="my-3">
        {plan.actions.length} steps · Expected {plan.expected} · Reported{" "}
        {plan.observed}
      </p>
      <p>
        {rows.length
          ? "Includes a summary of 10 imported attempts."
          : "No replay report attached. Results will be marked unverified."}
      </p>
      <div className="my-3 divide-y divide-slate-100">
        {Object.entries(files).map(([name, text]) => (
          <details className="py-2" key={name}>
            <summary className="cursor-pointer font-mono">{name}</summary>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all bg-slate-50 p-3 text-xs">
              {text}
            </pre>
          </details>
        ))}
      </div>
      <label>
        Optional screenshot (PNG, up to 4 MiB and 6 MP, maximum side 4096 px)
        <input
          type="file"
          accept="image/png"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }}
        />
      </label>
      {error && (
        <p role="alert">
          Cannot read this PNG. Check its format and dimensions.
        </p>
      )}
      {image && (
        <p>
          Click two opposite corners of each private area to cover it. Check the
          entire image before approval. Reload the file to start over.
        </p>
      )}
      <canvas
        ref={canvas}
        hidden={!image}
        className="max-w-full cursor-crosshair"
        onClick={(event) => {
          const c = event.currentTarget;
          const box = c.getBoundingClientRect();
          const x = ((event.clientX - box.left) * c.width) / box.width,
            y = ((event.clientY - box.top) * c.height) / box.height;
          approve(false);
          review(false);
          if (!start) {
            mark([x, y]);
            return;
          }
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "black";
          ctx.fillRect(
            Math.floor(Math.min(x, start[0])) - 1,
            Math.floor(Math.min(y, start[1])) - 1,
            Math.ceil(Math.abs(start[0] - x)) + 3,
            Math.ceil(Math.abs(start[1] - y)) + 3,
          );
          setCount(count + 1);
          mark(null);
        }}
      />
      {image && (
        <>
          <p aria-live="polite">
            {start ? "Select the opposite corner." : count + " masks applied"}
          </p>
          <button type="button" className="underline" onClick={clear}>
            Remove screenshot
          </button>
          <label className="flex gap-2">
            <input
              style={{ width: "auto", margin: 0 }}
              type="checkbox"
              disabled={!count || !!start}
              checked={approved}
              onChange={(e) => {
                approve(e.target.checked);
                review(false);
              }}
            />
            I reviewed the masked image and approve including it
          </label>
        </>
      )}
      <p className="font-semibold">
        {approved
          ? "8 files · Includes screenshots/checkout.png"
          : "7 files · No screenshot included"}
      </p>
      <label className="flex gap-2">
        <input
          style={{ width: "auto", margin: 0 }}
          type="checkbox"
          checked={reviewed}
          onChange={(e) => review(e.target.checked)}
        />
        I reviewed the package contents
      </label>
      <button
        type="button"
        className="rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white disabled:opacity-50"
        onClick={download}
        disabled={!reviewed}
      >
        Download Codex ZIP
      </button>
    </details>
  );
}
