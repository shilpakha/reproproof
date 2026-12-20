import { test, expect } from "@playwright/test";
import { readFile, stat } from "node:fs/promises";
import { replay } from "./run";
import { planFor } from "../app/replay-file";
import { sample } from "../app/sample";

test("local checkout replay", async ({ browser }, info) => {
  let raw = JSON.stringify(planFor(sample));
  if (process.env.npm_lifecycle_event === "replay:case") {
    const file = "checkout.replay.json";
    const meta = await stat(file);
    if (!meta.isFile() || meta.size > 8192) throw Error("Expected a small checkout replay plan");
    raw = await readFile(file, "utf8");
  }
  const { file, rows } = await replay(browser, raw);
  await info.attach("verification", { path: file, contentType: "application/json" });
  expect(rows.every(r => r.reset && r.phase === "assertion" && r.actual !== null)).toBe(true);
  expect(rows.filter(r => r.variant === "fixed").every(r => r.outcome === "pass")).toBe(true);
});
