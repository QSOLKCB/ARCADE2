// Reproduce the selector still and six district views from verified playback.
// Pick input-only frames, without moving actors or modifying the game state.
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {route} from "./brawler-route.js";
import {create,step} from "../brawler/sim.js";
import {makeRecording} from "../brawler/records.js";
import assert from "node:assert/strict";

const shots=[
  ["juno",34], ["raven",2256], ["titan",5484],
  ["raven",5109], ["titan",10629], ["juno",12820]
];
await checkBrowser(async (page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,upload,waitText}=browserControls(page);
  const captures=[];
  for (const profile of new Set(shots.map(s=>s[0]))) {
    const s=create(profile,"100"), inputs=route("100",profile);
    await page.goto(base+"brawler/index.html");
    await advance(0);
    for (const i of inputs) step(s,i);
    assert.equal(s.ended,"won");
    await upload(await makeRecording(s,inputs));
    await waitText("status","Verified replay");
    await advance(0);
    let tick=0;
    for (const [index,[fighter,at]] of shots.entries()) if (fighter===profile) {
      await advance(at-tick);
      tick=at;
      const pixels=await page.evaluate(()=>document.getElementById("world").toDataURL());
      captures[index]=pixels;
    }
  }
  const gallery=await page.evaluate(async captures=>{
    const c=document.createElement("canvas");
    c.width=964;
    c.height=818;
    const g=c.getContext("2d");
    g.fillStyle="#100f22";
    g.fillRect(0,0,c.width,c.height);
    for (const [i,src] of captures.entries()) {
      const img=new Image();
      img.src=src;
      await img.decode();
      g.drawImage(img,i%2*484,Math.floor(i/2)*274);
    }
    return c.toDataURL();
  },captures);
  for (const [path,url] of [["labs/brawler.png",captures[0]],["docs/A2-004-gallery.png",gallery]]) {
    await Bun.write(path,Buffer.from(url.split(",")[1],"base64"));
  }
});
