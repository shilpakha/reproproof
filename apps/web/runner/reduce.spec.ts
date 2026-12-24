import { test } from "@playwright/test";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { attempt } from "./run";
import { minimize } from "./minimize";
import { planFor } from "../app/replay-file";
import { sample } from "../app/sample";

test("minimize checkout", async ({ browser }) => {
  test.setTimeout(1300000);
  let raw = JSON.stringify({
    ...planFor(sample),
    actions: ["add", "gift", "express", "standard", "coupon", "apply", "pay"],
  });
  if (process.env.npm_lifecycle_event === "minimize:case") {
    const file = "checkout.replay.json";
    const meta = await stat(file);
    if (!meta.isFile() || meta.size > 8192)
      throw Error("Expected a small checkout replay plan");
    raw = await readFile(file, "utf8");
  }
  const result = await minimize(
    raw,
    async (plan, variant, run) =>
      (await attempt(browser, plan, variant, run)).verdict,
  );
  const folder = "artifacts/minimize/" + randomUUID();
  await mkdir(folder, { recursive: true });
  await writeFile(folder + "/summary.json", JSON.stringify(result, null, 2));
  await writeFile(
    folder + "/checkout.replay.json",
    JSON.stringify(result.plan, null, 2),
  );
  console.log(JSON.stringify(result), folder);
});
