// Open-loop schedules in the original decoded input alphabets. No state reads.
// Sector runs are the exact frames of tests/speedrun.test.js, including its
// initial held fire without a down edge. The same history works on Classic.
import {B} from "../core/input.js";
const runs={
  any:[[180,127,2,0],[103,0,18,0],[781,127,2,0],[135,0,18,0],[335,127,2,0],
    [103,0,18,0],[518,127,2,0],[135,0,18,0],[297,127,2,0],[135,0,18,0],
    [300,127,2,0],[103,0,18,0],[164,127,2,0]],
  "100":[[180,127,2,0],[103,0,18,0],[391,127,2,0],[36,0,3,1],[44,-127,3,0],
    [438,127,2,0],[135,0,18,0],[335,127,2,0],[103,0,18,0],[234,127,2,0],
    [52,0,2,0],[284,127,2,0],[135,0,18,0],[297,127,2,0],[135,0,18,0],
    [300,127,2,0],[103,0,18,0],[137,127,2,0],[29,0,2,0],[36,0,3,1],
    [34,-127,3,0],[15,0,0,0],[27,127,2,0],[36,127,3,0]]
};
export function sectorRoute(profile="flow",category="any"){
  if (!["classic","flow"].includes(profile) || !Object.hasOwn(runs,category)) throw Error("Unknown Sector route");
  return runs[category].flatMap(([length,x,held,first])=>
    Array.from({length},(_,t)=>({x,held,pressed:t===0?first:0})));
}

export function flowRoute(profile="flow"){
  if (!["flow","legacy"].includes(profile)) throw Error("Unknown Flow route");
  const legacy=profile==="legacy";
  const lane=new Map(legacy?
    [[42,B.down],[56,0],[110,B.up],[138,0],[190,B.down],[204,0],[246,B.down],[260,0],[318,B.up],[332,0]]:
    [[33,B.down],[47,0],[82,B.up],[110,0],[223,B.down],[237,0]]);
  let vertical=0,held=0;
  return Array.from({length:legacy?1312:934},(_,tick)=>{
    vertical=lane.get(tick)??vertical;
    const previous=held;
    held=vertical|(!legacy||tick%12===0?B.fire:0);
    return {x:127,held,pressed:held&~previous};
  });
}
