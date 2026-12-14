// The first probe reuses one exact history across profiles. It is intentionally
// open loop. The second probe isolates a scheduling threshold with fixed poses.
import {create,load,step,digest,U} from "../breach/sim.js";
import {route} from "./breach-route.js";

const idle={x:0,y:0,ax:0,ay:0,held:0,pressed:0};
function decision(s) {
  const d=s.director, e=s.encounters.find(e=>e.id===d.active);
  return [s.tick,d.active,d.pressure,d.reason,e.budget,e.warning,e.recovery];
}

export function pressureProbe(profile,hp) {
  const s=create(profile);
  load(s,2);
  const r=s.rooms.find(r=>r.id==="B");
  s.p.x=r.x+192*U; s.p.y=r.y+112*U; s.p.hp=hp;
  s.localTick=s.tick=209;
  step(s,idle);
  return decision(s);
}

export async function compare(inputs) {
  const runs=[];
  for (const profile of ["authored","adaptive"]) {
    const s=create(profile), decisions=[];
    let completions=0, refused=0;
    for (const i of inputs) {
      const d=s.director, before=d.refusals;
      step(s,i);
      if (d.state==="anticipation" && d.since===s.localTick) decisions.push(decision(s));
      if (s.events.includes("clear")) completions++;
      refused+=d.refusals-before;
      if (s.ended) break;
    }
    runs.push({profile,decisions,ticks:s.tick,deck:s.level+1,room:s.room,ended:s.ended,
      completions,refused,kills:s.kills,hp:s.p.hp,sha256:await digest(s)});
  }
  return runs;
}

if (import.meta.main) {
  const inputs=route("campaign","authored");
  console.log("Identical authored pilot input prefix · tick / encounter / pressure / reason / budget / warning / recovery");
  for (const r of await compare(inputs)) console.log(JSON.stringify(r));
  console.log("Constructed deck 3 activation · HP / tick / encounter / pressure / reason / budget / warning / recovery");
  for (const hp of [45,46,79,80]) for (const profile of ["authored","adaptive"])
    console.log(hp,profile,pressureProbe(profile,hp).join(" / "));
}
