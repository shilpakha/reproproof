import { test, expect } from "@playwright/test";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { generate } from "../app/generate";
import { sample } from "../app/sample";

test("rejects invalid assertions and unsupported steps", () => {
  for (const expected of ["", "1000", "₹1,000", "₹-5", "10.50"]) {
    expect(generate({...sample, assertion:{expected, observed:"₹1,000"}}).error).toBeTruthy();
  }
  expect(generate({...sample, steps:sample.steps.slice(0,2)}).error).toBeTruthy();
  expect(generate({...sample, steps:[...sample.steps, sample.steps[0]]}).error).toBeTruthy();
  expect(generate({...sample, steps:[{action:"click",locator:{role:"button",name:"Other"}}]}).error).toBeTruthy();
  const title = 'Coupon "test" with ` and ${literal}';
  expect(generate({...sample, title}).code).toContain(JSON.stringify(title));
});

test("downloaded spec fails at the coupon assertion and passes unchanged on the fix", async ({page}) => {
  test.setTimeout(100000);
  await page.goto("/export");
  const download = page.getByRole("link", { name:"Download Playwright test" });
  await page.getByLabel("Observed total", {exact:true}).fill("900");
  await expect(download).toHaveCount(0);
  await page.getByRole("button",{name:"Pick observed total"}).click();
  const choose = page.getByRole("button",{name:"Use visible checkout total"});
  await choose.click();
  await expect(page.getByText(/Complete checkout first/)).toBeVisible();
  const store = page.frameLocator('iframe[title="Assertion store"]');
  for (const name of ["Add headphones","Apply SAVE10","Checkout"])
    await store.getByRole("button",{name,exact:true}).click();
  await choose.click();
  await expect(page.getByLabel("Observed total",{exact:true})).toHaveValue("₹1,000");
  await page.getByText("Preview Playwright test").click();
  const pending = page.waitForEvent("download");
  await download.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("reproduction.spec.ts");
  const dir = await mkdtemp(path.resolve(".spec-check-"));
  try {
    const spec = path.join(dir,"reproduction.spec.ts");
    await file.saveAs(spec);
    const code = await readFile(spec,"utf8");
    expect(code).toBe(generate(sample).code);
    expect(await page.locator("pre:visible").textContent()).toBe(code);
    // Separate config avoids starting a second server or recursively running this suite.
    const config = path.join(dir,"playwright.config.ts");
    await writeFile(config, 'export default {testDir:".",workers:1,retries:0,use:{launchOptions:{executablePath:process.env.CHROMIUM_BIN}}};');
    function run(fixed:string) {
      return new Promise<{exit:number;log:string}>(resolve => {
        execFile(path.resolve("node_modules/.bin/playwright"),["test","--config",config,"--reporter=list"],
          {env:{...process.env,REPRO_FIXED:fixed,FORCE_COLOR:"0"},timeout:40000},
          (error,out,err)=>resolve({exit:error ? Number(error.code) : 0,log:out+err}));
      });
    }
    const broken = await run("0");
    expect(broken.exit,broken.log).toBe(1);
    expect(broken.log).toContain("Checkout total mismatch");
    expect(broken.log).toContain("₹1,000");
    expect(broken.log).toContain("₹900");
    const fixed = await run("1");
    expect(fixed.exit,fixed.log).toBe(0);
    expect(fixed.log).toContain("1 passed");
    expect(await readFile(spec,"utf8")).toBe(code);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
