// Native editor frame, with the first platform selected in Skyline Courier.
// Uses only the public UI and a centre crop of its visible canvas.
import assert from "node:assert/strict";
import {checkBrowser} from "./browser.js";

await checkBrowser(async(page,base)=>{
  await page.goto(base+"foundry/index.html");
  await page.waitForFunction(()=>document.getElementById("checks").textContent.includes("Compiled"),null,{timeout:5000});
  assert.equal(await page.inputValue("#project"),"Afterlight Dispatch");
  const canvas=page.locator("#scene");
  const p=await canvas.evaluate(c=>{
    const {x,y,z}=JSON.parse(c.dataset.world),r=c.getBoundingClientRect();
    return [r.x+x+230*z,r.y+y+280*z];
  });
  await page.mouse.click(...p);
  await page.mouse.move(0,0);
  assert((await page.textContent("#summary")).includes("1 selected"));
  const pagePng=await page.screenshot();
  const thumb=await canvas.evaluate(c=>{
    const out=document.createElement("canvas");
    out.width=480;out.height=270;
    const {x,y,z}=JSON.parse(c.dataset.world);
    const w=Math.min(c.width-x,384*z*16/9),h=w*9/16;
    const g=out.getContext("2d");
    g.imageSmoothingQuality="high";
    g.drawImage(c,x,y+384*z-h,w,h,0,0,480,270);
    return out.toDataURL();
  });
  for(const [file,png] of [["labs/foundry.png",Buffer.from(thumb.split(",")[1],"base64")],
    ["docs/A2-009-gallery.png",pagePng]]) {
    await Bun.write(file,png);
    console.log(Bun.SHA256.hash(png,"hex"),file);
  }
});
