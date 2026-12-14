// A keyboard pilot. Read the map and HUD, send ordinary digital controls.
// No positioning, inventory injection, director calls or hidden simulation commands.
import {B,U,create,step} from "../breach/sim.js";
import {LEVELS,center} from "../breach/levels.js";
import {makeRecording,newTiming,observe,verifyRun,verifyReplay} from "../breach/records.js";

export function route(category="campaign",profile="authored") {
  const s=create(profile,category), inputs=[];
  const room=id=>s.rooms.find(a=>a.id===id);
  const check=(ok,task)=>{
    if (!ok) throw Error([task,category,profile,s.tick,s.level,s.room,center(s.p).map(v=>v/U),
      s.p.hp,s.ended,s.director.state,s.enemies.map(a=>a.kind+"@"+center(a).map(v=>v/U))].join(" "));
  };
  let held=0;
  function send(x=0,y=0,keys=0) {
    check(!s.ended && !s.deaths,"early end");
    const i={x,y,ax:0,ay:0,held:keys,pressed:keys&~held};
    inputs.push(i); step(s,i); held=keys;
  }
  const toward=d=>Math.abs(d)<=1.5*U?0:Math.sign(d);
  function walk(x,y) {
    for (let n=0;n<200;n++) {
      const [u,v]=center(s.p);
      const dx=toward(x-u),dy=toward(y-v);
      if (!dx && !dy) return;
      send(dx,dy,s.enemies.length?B.fire:0);
    }
    check(false,"blocked toward "+[x/U,y/U]);
  }
  function cross(id) {
    const queue=[[s.room]],seen=new Set([s.room]);
    for (const path of queue) {
      const last=path.at(-1);
      if (last===id) return path[1];
      for (const door of s.doors) {
        if (!door.open || last!==door.a && last!==door.b) continue;
        const next=last===door.a?door.b:door.a;
        if (!seen.has(next)) { seen.add(next); queue.push([...path,next]); }
      }
    }
    check(false,"no route to "+id);
  }
  function clear(id) {
    const e=s.encounters.find(a=>a.room===id);
    if (!e) return;
    for (let n=0;n<1500 && !e.settled;n++) {
      const coil=s.items.find(a=>a.room===id && a.enabled && !a.taken && ["DAWN","DUSK"].includes(a.label));
      if (coil) {
        walk(...center(coil));
        send(0,0,B.use); send();
        walk(...center(room(id)));
      } else send(0,0,s.enemies.length?B.fire:0);
    }
    check(e.settled,"lockdown");
    if (s.room===id && s.items.some(a=>a.room===id && a.kind==="relay" && !a.taken)) {
      send(0,0,B.use); send();
    }
  }
  function visit(id) {
    while (s.room!==id) {
      const next=cross(id);
      walk(...center(room(next)));
      clear(next);
      if (s.ended || next===id) return;
    }
  }
  function collect(item) {
    visit(item.room);
    const [x,y]=center(item), [cx,cy]=center(room(item.room));
    walk(x,cy); walk(x,y);
    check(item.taken,"missed "+item.id);
    walk(x,cy); walk(cx,cy);
  }
  for (const [n,spec] of LEVELS.entries()) {
    check(n===s.level,"deck");
    if (category==="100") for (const item of s.items.filter(a=>a.kind==="log")) collect(item);
    if (n!==5) for (const item of s.items.filter(a=>a.kind==="task")) {
      visit(item.room);
      walk(...center(item));
      for (let t=0;t<60&&!item.taken;t++) send(0,0,item.label==="NEST"?B.fire:B.use);
      check(item.taken,item.label);
      send(); walk(...center(room(item.room)));
    }
    for (const id of spec.relays) visit(id);
    if (!s.p.card) visit(spec.card);
    check(s.p.card && s.relayCount===2,"clearance");
    visit(spec.vault);
    send(); send(0,0,B.use);
    check(n!==s.level || s.ended==="won","airlock");
  }
  check(s.ended==="won" && !s.deaths && !s.assists,"completion");
  return inputs;
}

if (import.meta.main) {
  const [category="campaign",profile="authored"]=process.argv.slice(2);
  const inputs=route(category,profile), s=create(profile,category), timing=newTiming();
  for (const i of inputs) {
    const {level,tick}=s;
    step(s,i);
    observe(timing,s,level,tick);
  }
  const recording=await makeRecording(s,inputs);
  if (category==="campaign") await verifyReplay(recording);
  else await verifyRun(recording,category);
  console.error(profile,category,s.ended,s.tick,timing.splits.join(","),s.secrets,s.kills,s.p.hp,recording.digest);
  console.log(JSON.stringify(recording));
}
