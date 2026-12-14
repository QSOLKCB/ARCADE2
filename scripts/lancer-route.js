// Feedback pilot. Only observes a running sortie and issues ordinary frames.
// Stage data, enemy clocks, load, HP and the random-access test helpers are
// never used to advance the world. No continuation from a damaged fixture.
import {create,step,PROFILES,B,U} from "../lancer/sim.js";
import {makeRecording,verifyReplay,verifyRun,newTiming,observe} from "../lancer/records.js";

const x=a=>(a.x+a.w/2)/U, y=a=>(a.y+a.h/2)/U;
const distance=(a,b)=>Math.abs(a-b);
function goal(s,cores) {
  const p=s.p;
  if (s.boss) {
    const t=s.enemies.find(a=>a.kind==="relay")??s.enemies.find(a=>a.kind==="core");
    return y(t)+Math.max(-28,Math.min(28,t.vy*27/U));
  }
  const items=s.items.filter(a=>x(a)>=x(p)-7 && x(a)<x(p)+100 && (a.kind!=="core" || cores));
  items.sort((a,b)=>Number(b.kind==="core")-Number(a.kind==="core") || x(a)-x(b));
  if (items.length) return y(items[0]);
  return 136+53*Math.sin(Math.floor(s.localTick/94)*1.9);
}

export function command(s,cores) {
  const p=s.p, aim=goal(s,cores);
  let dy=aim-y(p);
  const locked=cores && s.items.some(a=>a.kind==="core" && x(a)-x(p)<85 && x(a)>x(p)-8);
  if (!locked && !p.inv) {
    let urgency=-1, escape=0;
    for (const a of s.bolts) if (a.hostile) {
      for (const t of [4,10,16]) {
        if (t>=a.life || distance(x(a)+t*a.vx/U,x(p))>a.w/U/2+6) continue;
        const offset=y(p)-y(a)-t*a.vy/U, radius=a.h/U/2+6;
        if (Math.abs(offset)>radius || a.kind==="field") continue;
        const score=radius-Math.abs(offset)-t/4;
        if (score>urgency) {
          urgency=score; escape=y(p)>222?-1:y(p)<48?1:Math.sign(offset)||1;
        }
      }
    }
    if (escape) dy=escape*40;
  }
  return {x:0,y:Math.abs(dy)>3?Math.sign(dy):0,held:B.fire,pressed:s.tick?0:B.fire};
}
export function route(category="campaign",profile=PROFILES[0]) {
  const s=create(profile,category), inputs=[];
  while (!s.ended) {
    const i=command(s,category==="100");
    inputs.push(i); step(s,i);
  }
  if (s.ended!=="won" || s.deaths || s.assists || category==="100" && s.secrets!==12)
    throw Error([profile,category,s.ended,s.level,s.localTick,s.deaths,s.secrets,s.stats.damage].join(" "));
  return inputs;
}

if (import.meta.main) {
  const [category="campaign",profile=PROFILES[0]]=process.argv.slice(2);
  const inputs=route(category,profile), s=create(profile,category), timing=newTiming();
  for (const i of inputs) {
    const {level,tick}=s;
    step(s,i);
    observe(timing,s,level,tick);
  }
  const r=await makeRecording(s,inputs);
  if (["any","100"].includes(category)) await verifyRun(r,category);
  else await verifyReplay(r);
  console.error(profile,category,s.tick,timing.splits.join(","),s.secrets,s.kills,s.stats.damage,r.digest);
  console.log(JSON.stringify(r));
}
