import {test,expect} from "bun:test";
import {create,step,digest,U,RULES} from "../platform/sim.js";
import {LEVELS} from "../platform/levels.js";
import {B} from "../core/input.js";
import {formatTicks,recordKey,newTiming,observe,eligible,ghostAt,verifyRun,loadBest,saveBest} from "../platform/speedrun.js";

const idle={x:0,held:0,pressed:0};
function memoryStorage(){
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
async function campaign(full=false){
 const s=create(),inputs=[],timing=newTiming();
 const send=(x=0,held=0,pressed=0)=>{
  if(s.ended)return;
  const i={x,held,pressed},l=s.level,t=s.tick;
  inputs.push(i);step(s,i);observe(timing,s,l,t);
 };
 function move(x){
  for(let i=0;i<1600&&!s.ended&&Math.abs(s.p.x/U-x)>1;i++)send(Math.sign(x-s.p.x/U)*127,B.fire);
 }
 const route=[[[382,186,430]],[[474,138,550],[1144,186,1208]],[[468,138,540],[1062,138,1140],[1662,186,1740]]];
 for(let n=0;n<route.length;n++){
  if(s.level!==n)throw Error("route stalled");
  for(const [x,y,key] of route[n]){
   move(x);
   for(let i=0;i<400&&!s.ended&&s.p.y/U>y-10;i++)send(0,B.up|B.fire);
   move(key);
  }
  if(full){
   const [start,k]=[[1150,1064],[1612,1540],[1936,1870]][n];
   move(start);
   for(let i=0;i<100&&!s.ended&&!s.p.grounded;i++)send(0,B.fire);
   if(s.pickups.find(k=>k.type==="secret").active){
    send(0,B.jump|B.fire,B.jump);
    for(let i=0;i<35;i++)send(0,B.jump|B.fire);
    for(let i=0;i<65&&!s.ended&&s.p.x/U>k+3;i++)send(-127,B.jump|B.fire);
    for(let i=0;i<100&&!s.ended&&s.pickups.find(k=>k.type==="secret").active;i++)send();
   }
  }
  const target=LEVELS[n].exit[0]+5;
  for(let i=0;i<2400&&!s.ended&&s.level===n;i++){
   const d=Math.sign(target-s.p.x/U)*127;
   send(d,B.fire|(full&&n===2&&s.p.x/U>1920?B.jump:0),
     full&&n===2&&s.p.grounded&&s.p.x/U>1920&&i%40===0?B.jump:0);
  }
 }
 if(s.ended!=="won")throw Error("route did not finish");
 return {state:s,timing,recording:{schema:2,rules:RULES,profile:s.profile,inputs,digest:await digest(s)}};
}
const any=campaign(),full=campaign(true);

test("IGT uses integer ticks; pauses and zero-time observations add no splits",()=>{
 expect(formatTicks(0)).toBe("00:00.000");
 expect(formatTicks(1)).toBe("00:00.016");
 expect(formatTicks(60)).toBe("00:01.000");
 expect(formatTicks(3289)).toBe("00:54.816");
 expect(formatTicks(3600)).toBe("01:00.000");
 expect(()=>formatTicks(-1)).toThrow();
 const t=newTiming(),s=create();observe(t,s,0,0);expect(t.splits).toEqual([]);
 step(s,idle);observe(t,s,0,0);expect(t.splits).toEqual([]);
 expect(eligible(s,"any")).toBe(false);
});
test("Any% replay independently reconstructs completion and cumulative splits",async()=>{
 const a=await any,v=await verifyRun({...a.recording,ticks:1,splits:[1,2,3],score:99999},"any");
 expect(v.ticks).toBe(3289);expect(v.splits).toEqual([838,1932,3289]);
 expect(v.splits).toEqual(a.timing.splits);expect(v.score).toBe(a.state.score);
 expect(v.secrets).toBe(1);expect(v.trace.length).toBe((v.ticks+1)*3);
 expect(ghostAt(v.trace,0,0)).toEqual({x:24*U,y:330*U});
 expect(ghostAt(v.trace,838,0)).toBe(null);
 expect(ghostAt(v.trace,838,1)).toEqual({x:24*U,y:330*U});
 expect(ghostAt(v.trace,v.ticks+1,2)).toBe(null);
});
test("100% objectives is reachable with genuine input and refuses incomplete secrets",async()=>{
 const a=await any,b=await full;
 await expect(verifyRun(a.recording,"100")).rejects.toThrow("category not completed");
 const v=await verifyRun(b.recording,"100");
 expect(v.ticks).toBe(3619);expect(v.secrets).toBe(3);expect(v.splits).toEqual(b.timing.splits);
 expect(v.splits.at(-1)).toBe(v.ticks);
});
test("incomplete, tampered, wrong-rules and trailing-input recordings cannot qualify",async()=>{
 const a=await any,r=a.recording;
 await expect(verifyRun({...r,inputs:r.inputs.slice(0,60)},"any")).rejects.toThrow();
 await expect(verifyRun({...r,digest:"0".repeat(64)},"any")).rejects.toThrow("digest mismatch");
 await expect(verifyRun({...r,rules:"a2-002-v1"},"any")).rejects.toThrow();
 await expect(verifyRun({...r,inputs:[...r.inputs,idle]},"any")).rejects.toThrow("input after terminal");
 await expect(verifyRun(r,"practice")).rejects.toThrow();
});
test("PB storage admits only verified improvement; ties and slower runs retain faster evidence",async()=>{
 const a=await any,b=await full,storage=memoryStorage();
 expect(await loadBest(storage,"flow","any")).toBe(null);
 const first=await saveBest(storage,b.recording,"any");expect(first.improved).toBe(true);
 const faster=await saveBest(storage,a.recording,"any");expect(faster.improved).toBe(true);
 expect(faster.saved).toBe(true);
 const tie=await saveBest(storage,a.recording,"any");expect(tie.improved).toBe(false);
 const slower=await saveBest(storage,b.recording,"any");expect(slower.improved).toBe(false);
 expect(slower.best.ticks).toBe(3289);
 expect((await loadBest(storage,"flow","any")).ticks).toBe(3289);
 expect(await loadBest(storage,"classic","any")).toBe(null);
 expect(await loadBest(storage,"flow","100")).toBe(null);
 await saveBest(storage,b.recording,"100");
 expect((await loadBest(storage,"flow","100")).ticks).toBe(3619);
 expect(recordKey("flow","any")).not.toBe(recordKey("flow","100"));
 expect(recordKey("flow","any")).not.toBe(recordKey("classic","any"));
});
test("invalid local PB is refused and can be replaced; blocked storage is reported",async()=>{
 const a=await any,storage=memoryStorage(),key=recordKey("flow","any");
 storage.setItem(key,JSON.stringify({...a.recording,digest:"0".repeat(64)}));
 await expect(loadBest(storage,"flow","any")).rejects.toThrow("digest mismatch");
 expect((await saveBest(storage,a.recording,"any")).saved).toBe(true);
 expect((await loadBest(storage,"flow","any")).ticks).toBe(3289);
 const denied={getItem:()=>null,setItem(){throw Error("quota denied");}};
 const v=await saveBest(denied,a.recording,"any");expect(v.saved).toBe(false);expect(v.reason).toBe("quota denied");expect(v.best.ticks).toBe(3289);
});

// Receipts generated from the merged A2-002A implementation at 85699bf.
test("original SECTOR ZERO PB keys and schema-2 receipts survive observer sharing", async () => {
  const storage = memoryStorage();
  for (const [category, run, receipt] of [
    ["any", await any, "ff49d0bf7e26a58ed7e091917f7ab8da75e70c3fa130e892728e7b1d7f43bbfb"],
    ["100", await full, "fe3e4c14c3ba57aa94000b3b59c673b5e7bf0c4a6ed66c1f8c31d34ce5bd1f8f"]
  ]) {
    const key = "arcade2:sector-zero:pb:1:a2-002-v2:flow:" + category;
    const raw = JSON.stringify({schema:2, rules:"a2-002-v2", profile:"flow",
      inputs:run.recording.inputs, digest:receipt});
    storage.setItem(key, raw);
    const best = await loadBest(storage, "flow", category);
    expect(best.ticks).toBe(run.state.tick);
    expect(best.recording.digest).toBe(receipt);
    expect(storage.getItem(key)).toBe(raw);
  }
});
