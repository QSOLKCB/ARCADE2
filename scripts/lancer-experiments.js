// Deterministic report. Keep timing measurements out of the hashed output.
import assert from "node:assert/strict";
import {create,step,PROFILES,DIFFICULTIES,B,LEVELS,RULES} from "../lancer/sim.js";
import {verifyReplay,verifyRun,newTiming,observe,makeRecording} from "../lancer/records.js";
import {experiment} from "../lancer/reach.js";
import {rect} from "../lancer/flight.js";
import {settle,control} from "../lancer/combat.js";
import {route} from "./lancer-route.js";
import {threat} from "../lancer/patterns.js";

function play(profile,category,inputs) {
  const s=create(profile,category), timing=newTiming();
  let costTicks=0,hostileTicks=0,peak=0,repairs=0,supplies=0,flight=null,areaHit=null;
  const ages=new Map(),patterns=new Set();
  for (const i of inputs) {
    const {level,tick}=s;
    step(s,i); observe(timing,s,level,tick);
    const count=s.bolts.filter(b=>b.hostile).length;
    hostileTicks+=count; costTicks+=threat(s);
    peak=Math.max(peak,count);
    for (const b of s.bolts) if (b.hostile && !ages.has(b.id)) ages.set(b.id,{tick:s.tick,area:b.kind==="beam" || b.kind==="field"});
    for (const e of s.events) {
      if (e.type==="pickup" && e.kind!=="core") {
        supplies++;
        if (e.kind==="repair") repairs++;
      }
      if (e.type==="enemy") patterns.add(e.kind);
      // A launch cannot damage until the next travel pass. Areas persist after contact.
      if (e.type==="hurt" && ages.has(e.source)) {
        const start=ages.get(e.source),ticks=s.tick-start.tick;
        if (start.area) areaHit=Math.min(areaHit??Infinity,ticks);
        else flight=Math.min(flight??Infinity,ticks);
      }
    }
    if (s.ended) break;
  }
  return {s,splits:timing.splits,costTicks,hostileTicks,peak,repairs,supplies,flight,areaHit,patterns:[...patterns]};
}

// Fixed-position range. Identical hull and target health for each trial.
// Report aggregate damage after 120 ticks, with no moving enemies or supplies.
function range(weapon,shape) {
  const s=create();
  s.p.weapon=weapon;
  const offsets={single:[[216,135]],column:[[216,135],[310,135],[370,135]],
    wings:[[216,135],[216,89],[216,181]],bank:[[220,245],[220,25]]};
  for (const [x,y] of offsets[shape])
    s.enemies.push({...rect("dummy"+s.enemies.length,"turret",x-9,y-9,18,18),hp:5000});
  for (let t=1;t<=120;t++) {
    s.tick=t;
    if (s.p.cooldown) s.p.cooldown--;
    settle(s);
    control(s,{held:B.fire},0);
  }
  return s.enemies.reduce((v,a)=>v+5000-a.hp,0);
}
const chambers=Object.keys(DIFFICULTIES).map(d=>{
  const {warning,horizon,count}=experiment(d);
  return {difficulty:d,warning,horizon,after15:count,
    immediately:experiment(d,0).count,lastDelay:warning-30,
    atBoundary:experiment(d,warning-30).count,oneLater:experiment(d,warning-29).count};
});
const equipment=["pulse","fan","rail","seeker","prism"].map(weapon=>({
  weapon,...Object.fromEntries(["single","column","wings","bank"].map(k=>[k,range(weapon,k)]))
}));
const flights=[],reference=[];
for (const profile of PROFILES) {
  for (const category of ["campaign","rush","any","100"]) {
    const inputs=route(category,profile);
    const {s,...measures}=play(profile,category,inputs);
    const replay=await makeRecording(s,inputs);
    if (["any","100"].includes(category)) await verifyRun(replay,category);
    else await verifyReplay(replay);
    assert.equal(s.ended,"won");
    assert.equal(s.stats.clears,LEVELS.length);
    assert.equal(s.stats.phases,LEVELS.length*2);
    assert.equal(s.omitted+s.assists+s.deaths,0);
    assert(inputs.every(i=>i.held===B.fire && !(i.pressed&~B.fire)));
    flights.push({profile,category,ticks:s.tick,cores:s.secrets,damage:s.stats.damage,blocks:s.stats.blocks,
      launches:s.stats.fired,minWarning:s.stats.minWarning,...measures,receipt:replay.digest,
      file:Bun.SHA256.hash(JSON.stringify(replay)+"\n","hex")});
  }
  const inputs=Array.from({length:36000},(_,t)=>({x:0,y:0,held:1,pressed:t===0?1:0}));
  const {s}=play(profile,"any",inputs);
  reference.push({profile,policy:"stationary pulse",ticks:s.tick,level:s.level+1,ended:s.ended,
    damage:s.stats.damage,clears:s.stats.clears});
}
console.log(JSON.stringify({rules:RULES,chambers,equipment,reference,flights},null,2));
