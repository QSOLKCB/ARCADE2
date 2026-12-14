// Feedback pilot. It reads the visible layout and sends ordinary keyboard
// samples from tick zero. No warps, forced damage, load calls or equipment.
import {create,step,B,U} from "../tempest/sim.js";
import {LEVELS} from "../tempest/levels.js";
import {makeRecording,verifyReplay,verifyRun,newTiming,observe} from "../tempest/records.js";

export function route(category="campaign") {
  const s=create("flow",category), inputs=[];
  let held=0;
  const x=()=>s.p.x/U+9, foot=()=>(s.p.y+s.p.h)/U;
  function check(ok,reason) {
    if (!ok) throw Error([category,reason,"deck",s.level+1,"tick",s.tick,x(),foot(),s.p.hp,s.ended,
      s.objects.filter(o=>!o.broken&&o.kind==="motor").map(o=>o.x/U),s.enemies.find(a=>a.boss)?.hp].join(" "));
  }
  function send(dir=0,jump=false,ax=1,ay=0) {
    check(!s.ended && !s.deaths,"pilot stopped");
    const keys=B.fire|(jump?B.jump:0);
    const i={x:dir,ax,ay,held:keys,pressed:keys&~held};
    inputs.push(i); step(s,i); held=keys;
  }
  function seek(goal,jump=false) {
    for (let n=0;n<1400;n++) {
      const dx=goal-x();
      if (Math.abs(dx)<5 && Math.abs(s.p.vx)<19) return;
      const lead=s.p.vx/U*1.3;
      send(Math.abs(dx-lead)<2?0:Math.sign(dx-lead),jump);
    }
    check(false,"seek "+goal);
  }
  function land() {
    for (let t=0;t<75 && !s.p.grounded;t++) send();
    send();
  }
  function high(o) {
    seek(o.x/U-93);
    land();
    for (let t=0;t<260&&!o.broken;t++) send(0,t%52<40);
    check(o.broken,"high motor "+o.x/U);
    land();
  }
  function core(a) {
    const target=a.x/U+9;
    seek(target-110);
    land();
    for (let attempt=0;attempt<4 && !a.taken;attempt++) {
      if (foot()>175) {
        for (let t=0;t<37;t++) send(0,true);
        land();
      }
      seek(target,true);
      land();
    }
    check(a.taken,"core "+target);
  }
  for (const [n,spec] of LEVELS.entries()) {
    const tasks=s.objects.filter(o=>o.kind==="motor"&&o.y<150*U);
    if (category==="100") tasks.push(...s.items.filter(a=>a.kind==="core"));
    for (const a of tasks.sort((a,b)=>a.x-b.x)) {
      if (!a.broken&&!a.taken) a.kind==="core"?core(a):high(a);
    }
    seek(spec.width-372);
    land();
    const boss=s.enemies.find(a=>a.boss);
    for (let j=0;j<850&&!s.gate.open;j++) {
      const evade=boss && boss.windup>0 && boss.windup<6 && s.p.grounded;
      send(0,evade || !s.p.grounded && s.p.vy<0);
    }
    check(s.gate.open,"gate");
    for (let j=0;j<300 && n===s.level && !s.ended;j++) send(1);
    check(s.level===n+1||s.ended==="won","exit");
  }
  check(s.ended==="won"&&!s.deaths&&!s.assists,"completion");
  return inputs;
}

if (import.meta.main) {
  const category=process.argv[2]??"campaign",inputs=route(category),s=create("flow",category);
  const timing=newTiming();
  for (const i of inputs) {
    const {tick,level}=s;
    step(s,i); observe(timing,s,level,tick);
  }
  const rec=await makeRecording(s,inputs);
  if (category==="campaign") await verifyReplay(rec);
  else await verifyRun(rec,category);
  console.error(category,s.ended,s.tick,timing.splits.join(","),s.secrets,s.kills,s.destroyed,s.p.hp,s.eventCount,s.omitted,rec.digest);
  console.log(JSON.stringify(rec));
}
