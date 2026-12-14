import {fields,list,integer,parseData,freeze,digest} from "./data.js";
import {requireCompiled} from "./schema.js";
import {start,advance,view,snapshot} from "./adapters.js";

export const MAX_REPLAY_BYTES=3*1024*1024;
export const parseReplay=text=>parseData(text,MAX_REPLAY_BYTES);
const schema="arcade2.foundry.replay/1";
const verified=new WeakSet();
function binding(compiled,index) {
  requireCompiled(compiled);
  if (!integer(index,0,compiled.levels.length-1)) throw Error("Unknown playtest level");
  return {schema,compiler:compiled.compiler,projectHash:compiled.projectHash,compiledHash:compiled.hash,
    rules:compiled.rules,index,level:compiled.levels[index].id};
}
function check(compiled,replay) {
  if (!replay || replay.schema!==schema) throw Error("Unknown custom replay format");
  const expected=binding(compiled,replay.index);
  if (!fields(replay,[...Object.keys(expected),"inputs","tick","ended","result","hash"]) ||
      Object.entries(expected).some(([k,v])=>replay[k]!==v)) throw Error("Replay requires the exact original compiled project");
}
function commands(inputs) {
  if (!list(inputs,0,54000) || !inputs.every(i=>fields(i,["x","held","pressed"]) &&
      integer(i.x,-1,1) && integer(i.held,0,51) && integer(i.pressed,0,51)))
    throw Error("Invalid input history");
  return structuredClone(inputs);
}
// Yield between batches on longer recordings. Playback and validation still
// advance exclusively on ordered commands, independent of callback time.
async function run(compiled,index,inputs,stopOnEnd) {
  const state=start(compiled,index);
  for (let i=0;i<inputs.length;i++) {
    if (stopOnEnd && state.ended) break;
    advance(state,inputs[i]);
    if ((i&1023)===1023) await new Promise(resolve=>setTimeout(resolve,0));
  }
  return state;
}
export async function record(compiled,index,inputs) {
  const id=binding(compiled,index);
  const frames=commands(inputs);
  const state=await run(compiled,index,frames,false);
  const body={...id,inputs:frames,tick:state.tick,ended:state.ended,result:await digest(snapshot(state))};
  const replay=freeze({...body,hash:await digest(body)});
  verified.add(replay);
  return replay;
}
export async function verify(compiled,replay) {
  check(compiled,replay);
  const {tick,ended,hash,result}=replay;
  const copy=await record(compiled,replay.index,replay.inputs);
  if (tick!==copy.tick || ended!==copy.ended || hash!==copy.hash || result!==copy.result)
    throw Error("Replay receipt mismatch");
  return copy;
}
export function requireVerified(compiled,index,replay) {
  if (!verified.has(replay) || replay.index!==index) throw Error("Verify the replay before playback");
  check(compiled,replay);
}
export async function witness(compiled,index,inputs) {
  const r=await record(compiled,index,inputs);
  return {reachable:r.ended==="won"?true:null,tick:r.tick,compiledHash:r.compiledHash,hash:r.hash};
}
export async function compare(a,b,index,inputs) {
  const frames=commands(inputs);
  for (const compiled of [a,b]) binding(compiled,index);
  if (a.rules!==b.rules || a.levels[index].id!==b.levels[index].id)
    throw Error("Compare the same laboratory and room ID");
  return Promise.all([a,b].map(async compiled=>{
    const state=await run(compiled,index,frames,true);
    const {x,y}=view(state).entities.find(e=>e.type==="player");
    return {hash:compiled.hash,tick:state.tick,ended:state.ended,x,y};
  }));
}
