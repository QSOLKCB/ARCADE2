// Observer only: no authoritative state or replay schema changes.
import {create,step,digest,LIMIT,RULES,PROFILES} from "./sim.js";
import {LEVELS} from "./levels.js";

export const CATEGORIES=Object.freeze(["any","100"]);
export const RECORD_VERSION=1, MAX_RECORD_BYTES=3_000_000;
export function formatTicks(ticks){
 if(!Number.isSafeInteger(ticks)||ticks<0)throw Error("invalid ticks");
 const ms=Math.floor(ticks*1000/60);
 return String(Math.floor(ms/60000)).padStart(2,"0")+":"+String(Math.floor(ms/1000)%60).padStart(2,"0")+"."+String(ms%1000).padStart(3,"0");
}
export function recordKey(profile,category){
 if(!Object.hasOwn(PROFILES,profile)||!CATEGORIES.includes(category))throw Error("invalid record category");
 return "arcade2:sector-zero:pb:"+RECORD_VERSION+":"+RULES+":"+profile+":"+category;
}
export function newTiming(){return {splits:[]};}
export function observe(timing,s,previousLevel,previousTick){
 if(s.tick===previousTick)return;
 if(s.level!==previousLevel||s.ended==="won")timing.splits.push(s.tick);
}
export function eligible(s,category){
 if(!CATEGORIES.includes(category))throw Error("invalid category");
 return s.ended==="won"&&(category==="any"||s.secrets===LEVELS.length);
}
export function ghostAt(trace,tick,level){
 if(!trace||!Number.isSafeInteger(tick)||tick<0||tick*3+2>=trace.length||trace[tick*3]!==level)return null;
 return {x:trace[tick*3+1],y:trace[tick*3+2]};
}
// Recompute all derived evidence from the input stream. No imported time,
// score, split, category eligibility or ghost coordinates are trusted.
export async function verifyRun(recording,category){
 if(!recording||recording.schema!==2||recording.rules!==RULES||!Object.hasOwn(PROFILES,recording.profile)||
    !Array.isArray(recording.inputs)||recording.inputs.length>LIMIT||
    typeof recording.digest!=="string"||!/^[0-9a-f]{64}$/.test(recording.digest)||!CATEGORIES.includes(category))throw Error("invalid speedrun replay");
 const s=create(recording.profile),timing=newTiming(),trace=new Int32Array((recording.inputs.length+1)*3);
 const sample=()=>{trace.set([s.level,s.p.x,s.p.y],s.tick*3);};
 sample();
 for(const i of recording.inputs){
  if(s.ended)throw Error("input after terminal");
  const level=s.level,tick=s.tick;step(s,i);observe(timing,s,level,tick);sample();
 }
 if(!eligible(s,category)||timing.splits.length!==LEVELS.length)throw Error("category not completed");
 const hash=await digest(s);
 if(hash!==recording.digest)throw Error("digest mismatch");
 return {recording,profile:s.profile,category,ticks:s.tick,splits:timing.splits.slice(),secrets:s.secrets,score:s.score,trace};
}
function parse(raw){
 if(typeof raw!=="string"||raw.length>MAX_RECORD_BYTES)throw Error("record too large");
 return JSON.parse(raw);
}
async function verifyStored(raw,profile,category){
 const r=parse(raw);
 if(r.profile!==profile)throw Error("record profile mismatch");
 return verifyRun(r,category);
}
export async function loadBest(storage,profile,category){
 const raw=storage.getItem(recordKey(profile,category));
 if(raw===null)return null;
 return verifyStored(raw,profile,category);
}
// A same-tab caller serializes writes. Recheck raw storage after the awaited
// verification to avoid replacing a record that changed during that await.
// Web Storage is not an atomic cross-tab transaction; no competitive claim.
export async function saveBest(storage,recording,category){
 const candidate=await verifyRun(recording,category),key=recordKey(candidate.profile,category);
 const raw=JSON.stringify(recording);
 if(raw.length>MAX_RECORD_BYTES)return {best:candidate,saved:false,improved:true,reason:"record too large"};
 try{
  for(let attempt=0;attempt<3;attempt++){
   const previous=storage.getItem(key);let best=null;
   if(previous!==null){try{best=await verifyStored(previous,candidate.profile,category);}catch{/* invalid evidence is not a PB */}}
   if(storage.getItem(key)!==previous)continue;
   if(best&&best.ticks<=candidate.ticks)return {best,saved:true,improved:false};
   storage.setItem(key,raw);
   return {best:candidate,saved:true,improved:true};
  }
  return {best:candidate,saved:false,improved:true,reason:"record changed in another tab"};
 }catch(e){return {best:candidate,saved:false,improved:true,reason:String(e.message||e)};}
}
