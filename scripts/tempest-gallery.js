// Six original unmodified Canvas captures, taken during verified Objectives
// playback. Regenerate with the local browser qualification environment.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {route} from "./tempest-route.js";
import {create,step} from "../tempest/sim.js";
import {makeRecording,verifyRun} from "../tempest/records.js";

const s=create("flow","100"),inputs=route("100"),shots=[];
for(const frame of inputs) {
  step(s,frame);
  const n=s.level,events=s.events;
  if(shots[n]) continue;
  const has=(type,kind)=>events.some(e=>e.type===type&&e.kind===kind);
  const phase=k=>events.some(e=>e.type==="phase"&&e.amount===k);
  if(n===0&&phase(3)) shots[n]=s.tick-9;
  if(n===1&&has("pickup","core")) shots[n]=s.tick-2;
  if(n===2&&events.filter(e=>e.type==="explosion").length>=7) shots[n]=s.tick+8;
  if(n===3&&events.some(e=>e.type==="explosion"&&e.kind==="motor"&&e.y<150*16)) shots[n]=s.tick-22;
  if(n===4&&phase(3)) shots[n]=s.tick-10;
  if(n===5&&phase(3)) shots[n]=s.tick+78;
}
const file=await makeRecording(s,inputs);
const {splits}=await verifyRun(file,"100");
assert.equal(shots.length,6);
console.log(file.digest,shots);
await checkBrowser(async (page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,upload,waitText}=browserControls(page);
  await page.goto(base+"tempest/index.html");
  await advance(0);
  await page.selectOption("#presentation","spectacle");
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
  for(const [path,url] of [["labs/tempest.png",captures[0]],["docs/A2-007-gallery.png",gallery]]) {
    await Bun.write(path,Buffer.from(url.split(",")[1],"base64"));
  }
});
