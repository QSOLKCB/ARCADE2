// Original pixels only. Capture the game canvas during verified 100% playback
// in the same local browser harness as KINETIC. No composited HUD or fixtures.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {route} from "./breach-route.js";
import {create,step} from "../breach/sim.js";
import {makeRecording,verifyRun} from "../breach/records.js";

const s=create("authored","100"),inputs=route("100",s.profile);
const pictures=[["F",80],["D",38],["G",127],["F",75],["E",192],["E",512]];
const shots=[];
for(const i of inputs) {
  step(s,i);
  const {director:d,level:n}=s;
  const [room,offset]=pictures[n];
  if(d.state==="anticipation" && s.localTick===d.since && room===s.room) shots[n]=s.tick+offset;
}
const file=await makeRecording(s,inputs);
const {splits}=await verifyRun(file,"100");
assert.equal(shots.length,6);
console.log(file.digest,shots);
await checkBrowser(async (page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,upload,waitText}=browserControls(page);
  await page.goto(base+"breach/index.html");
  await advance(0);
  await upload(file);
  await waitText("status","Verified replay");
  await page.evaluate(()=>{document.getElementById("lab").open=true;});
  await advance(0);
  let tick=0;
  const captures=[];
  for(const [n,at] of shots.entries()) {
    assert(at>=(splits[n-1]??0) && at<splits[n]);
    await advance(at-tick);
    tick=at;
    assert((await page.textContent("#metrics")).includes("Tick "+tick+" ·"));
    captures.push(await page.evaluate(()=>document.getElementById("world").toDataURL()));
  }
  await advance(s.tick-tick);
  await waitText("status","Replay complete");
  const gallery=await page.evaluate(async captures=>{
    const c=document.createElement("canvas");
    c.width=964;
    c.height=818;
    const g=c.getContext("2d");
    g.fillStyle="#060c18";
    g.fillRect(0,0,c.width,c.height);
    for(const [i,src] of captures.entries()) {
      const img=new Image();
      img.src=src;
      await img.decode();
      g.drawImage(img,i%2*484,Math.floor(i/2)*274);
    }
    return c.toDataURL();
  },captures);
  for(const [path,url] of [["labs/breach.png",captures[0]],["docs/A2-006-gallery.png",gallery]]) {
    await Bun.write(path,Buffer.from(url.split(",")[1],"base64"));
  }
});
