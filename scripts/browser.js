// Optional local Playwright Core installation, no resolution or downloads via npm.
import {serve} from "./serve.js";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import assert from "node:assert/strict";

export async function checkBrowser(check, offline) {
  const driver = process.env.PLAYWRIGHT_CORE;
  if (!driver) throw Error("Set PLAYWRIGHT_CORE to the path of a local playwright-core/index.mjs");
  const {chromium} = await import(pathToFileURL(resolve(driver)).href);
  const browser = await chromium.launch({executablePath:process.env.CHROME || Bun.which("google-chrome"), chromiumSandbox:true});
  const server = offline ? null : serve(0);
  const base = offline ? pathToFileURL(resolve(offline) + "/").href : server.url.href;
  try {
    console.log("Chrome", browser.version(), base);
    const context = await browser.newContext({viewport:{width:1440,height:960}, hasTouch:true});
    const issues = [];
    await context.route("**/*", route => {
      const url = route.request().url();
      if (url.startsWith(base) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
      issues.push("External request " + url);
      return route.abort();
    });
    if (offline) await context.setOffline(true);
    const page = await context.newPage();
    page.on("pageerror", error => issues.push(String(error)));
    page.on("response", res => { if (res.status() >= 400) issues.push(res.url()); });
    await check(page, base, context);
    assert.deepEqual(issues, []);
    await context.close();
  } finally {
    server?.stop(true);
    await browser.close();
  }
}

// Supply animation timestamps from the harness. Only browser APIs are replaced.
// The game's input aggregator, fixed clock, collision and presentation all run.
export function manualFrames() {
  let now = 10000, pending = [];
  window.requestAnimationFrame = cb => pending.push(cb);
  window.advance = ticks => {
    now += ticks*1000/60;
    const frame = pending;
    pending = [];
    frame.forEach(cb => cb(now));
  };
}
