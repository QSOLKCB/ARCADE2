// Reproduce the selector and documentation art from verified Objectives
// playback. The only inputs are the unedited route and frame timestamps.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {route} from "./kinetic-route.js";
import {create,step} from "../kinetic/sim.js";
import {makeRecording,verifyRun} from "../kinetic/records.js";

const shots=[292,1442,1899,2952,3859,4830];
const s=create("operator","100"),inputs=route("100");
for(const i of inputs) step(s,i);
const file=await makeRecording(s,inputs);
const {splits}=await verifyRun(file,"100");
await checkBrowser(async (page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,upload,waitText}=browserControls(page);
  await page.goto(base+"kinetic/index.html");
  await advance(0);
  await upload(file);
  await waitText("status","Verified replay");
  await advance(0);
  let tick=0;
  const captures=[];
  for(const [n,at] of shots.entries()) {
    assert(at>=(splits[n-1]??0) && at<splits[n]);
    await advance(at-tick);
    tick=at;
    captures.push(await page.evaluate(()=>document.getElementById("world").toDataURL()));
  }
  const gallery=await page.evaluate(async captures=>{
    const c=document.createElement("canvas");
    c.width=964;
    c.height=818;
    const g=c.getContext("2d");
    g.fillStyle="#0c1122";
    g.fillRect(0,0,c.width,c.height);
    for(const [i,src] of captures.entries()) {
      const img=new Image();
      img.src=src;
      await img.decode();
      g.drawImage(img,i%2*484,Math.floor(i/2)*274);
    }
    return c.toDataURL();
  },captures);
  for(const [path,url] of [["labs/kinetic.png",captures[0]],["docs/A2-005-gallery.png",gallery]]) {
    await Bun.write(path,Buffer.from(url.split(",")[1],"base64"));
  }
});
