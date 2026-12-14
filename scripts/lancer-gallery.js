// Six unedited native Canvas frames from verified Lancer Master playback.
// Requires a local Chrome and PLAYWRIGHT_CORE as in scripts/browser.js.
import assert from "node:assert/strict";
import {checkBrowser,manualFrames,browserControls} from "./browser.js";
import {create,step} from "../lancer/sim.js";
import {makeRecording,verifyRun} from "../lancer/records.js";
import {route} from "./lancer-route.js";

const profile="lancer-master-meridian";
const inputs=route("100",profile),s=create(profile,"100");
for(const i of inputs) step(s,i);
const file=await makeRecording(s,inputs);
const {splits}=await verifyRun(file,"100");
const local=[1960,624,1008,457,1275,2539];
const shots=local.map((n,i)=>n+(splits[i-1]??0));
console.log(profile,file.digest,shots);

await checkBrowser(async(page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,waitText,upload,download}=browserControls(page);
  await page.goto(base+"lancer/index.html");
  await advance(0);
  await upload(file);
  await waitText("status","Verified replay");
  await page.evaluate(()=>{document.getElementById("lab").open=true;});
  await advance(0);
  const frames=[];
  let now=0;
  for(const [n,tick] of shots.entries()) {
    assert(tick<splits[n]);
    await advance(tick-now);
    const label="Tick "+tick+" · sector "+local[n];
    assert((await page.textContent("#metrics")).includes(label));
    frames.push(await page.evaluate(()=>document.getElementById("world").toDataURL()));
    now=tick;
  }
  await advance(s.tick-now);
  await waitText("status","Replay complete");
  assert.deepEqual(await download(),file);
  const gallery=await page.evaluate(async frames=>{
    const canvas=document.createElement("canvas");
    canvas.width=964; canvas.height=818;
    const g=canvas.getContext("2d");
    g.fillStyle="#060b1c";
    g.fillRect(0,0,964,818);
    for(const [i,src] of frames.entries()) {
      const img=new Image();
      img.src=src;
      await img.decode();
      g.drawImage(img,i%2*484,Math.floor(i/2)*274);
    }
    return canvas.toDataURL();
  },frames);
  for(const [file,src] of [["labs/lancer.png",frames[0]],["docs/A2-008-gallery.png",gallery]]) {
    const png=Buffer.from(src.split(",")[1],"base64");
    await Bun.write(file,png);
    console.log(Bun.SHA256.hash(png,"hex"),file);
  }
});
