// Original canvas captures from the live applications, before CSS scaling.
import {checkBrowser, manualFrames} from "./browser.js";
await checkBrowser(async (page, base) => {
  await page.addInitScript(manualFrames);
  for (const [name, url, ticks, fire] of [
    ["flow", "index.html", 82, "j"],
    ["platform", "platform/index.html", 120, "j"],
    ["iron", "iron/index.html", 93, "f"],
    ["resistance", "resistance/index.html", 74, "f"]
  ]) {
    await page.goto(base + url);
    await page.evaluate(() => { advance(0); document.getElementById("start").click(); advance(0); });
    await page.keyboard.down("d");
    await page.keyboard.down(fire);
    const pixels = await page.evaluate(t => {
      for (let i=0; i<t; i++) advance(1);
      return document.getElementById("world").toDataURL().split(",")[1];
    }, ticks);
    await page.keyboard.up("d");
    await page.keyboard.up(fire);
    await Bun.write("labs/" + name + ".png", Buffer.from(pixels,"base64"));
  }
});
