import {B, PROFILES, U} from "../brawler/actions.js";
import {create, step, snapshot, LIMIT} from "../brawler/sim.js";
import {makeRecording, verifyRun, verifyReplay, CATEGORIES} from "../brawler/records.js";

const axis = (delta,tolerance) => Math.abs(delta) <= tolerance ? 0 : Math.sign(delta);

// A recording pilot sees detached snapshots. Between encounters it walks to
// the next tape (Objectives only), provisions and the east exit, in that order.
// Combat targets the nearest threat. Commit to one direction between samples
// and use only chords and transitions available on a default keyboard.
function approach({p,enemies,items,category,gate}, previous) {
  const targets = enemies.filter(e => e.hp > 0);
  if (!targets.length) {
    const pickup = items.find(item => item.kind === "tape" && category === "100" && item.x <= gate)
      ?? items.find(item => item.x >= p.x-20*U && item.x <= gate &&
        (item.kind === "shield" || (item.kind === "food" && p.hp < p.maxHp)));
    const x = pickup ? axis(pickup.x-p.x,5*U) : 1;
    const y = pickup ? axis(pickup.y-p.y,5*U) : axis(195*U-p.y,8*U);
    const obstacle = items.find(o => o.hp > 0 && Math.abs(o.x-p.x)<53*U && Math.abs(o.y-p.y)<17*U);
    if (obstacle) return [Math.sign(obstacle.x-p.x),0,B.kick];
    return [x,y,0];
  }

  const cost = e => Math.abs(e.x-p.x) + 2*Math.abs(e.y-p.y) + (e.down ? 100*U : 0);
  const target = targets.reduce((a,b) => cost(a) <= cost(b) ? a : b);
  const dx = (target.x-p.x)/U, dy = (target.y-p.y)/U;
  const x = axis(dx,30) || (dx*p.face < 0 ? Math.sign(dx) : 0);
  const y = axis(dy,5);
  const nearby = targets.filter(e => !e.down && Math.abs(e.x-p.x) <= 80*U && Math.abs(e.y-p.y) <= 40*U);
  if (!p.attack && p.meter >= 100 && !(previous & B.special) &&
      (nearby.length >= 2 || nearby.some(e => e.boss || e.kind === "brute"))) return [x,y,B.special];
  if (Math.abs(dx) > 53 || Math.abs(dy) > 14 || target.down > 6) return [x,y,0];
  if (target.guard || p.attack?.key === "second") return [x,0,B.heavy];
  return [x,y,Math.abs(dx) > 42 ? B.kick : B.light];
}

export function choose(view,previous) {
  const {p,enemies,buffer} = view;
  const [x,y,button] = approach(view,previous);
  if (p.down || p.stun || p.heldBy) return [x,y,0];
  if (p.grounded && !p.attack) {
    if (p.guard && p.counter) return [x,y,B.light];
    const threat = !p.inv && enemies.find(e => {
      const m = e.attack;
      return m && !m.breaker && m.startup-m.age < 7 && m.age < m.startup+m.active &&
        Math.abs(e.x-p.x) < (m.reach+20)*U && Math.abs(e.y-p.y) < m.depth*U;
    });
    if (threat) return [Math.sign(threat.x-p.x),0,B.guard];
  }
  // Hold through a jab pair and deliberately queue a finisher. Otherwise
  // keep steering through recovery without drumming on an unavailable move.
  const chain = (p.attack?.key === "light" && button === B.light) ||
    (p.attack?.key === "second" && button === B.heavy);
  return [x,y,!buffer && (!p.attack || chain) ? button : 0];
}

export function route(category="any",profile="juno") {
  if (!["any","100","campaign"].includes(category) || !PROFILES.includes(profile)) throw Error("unknown route");
  const s = create(profile,category), inputs = [];
  let prior = 0;
  while (!s.ended && inputs.length < LIMIT) {
    const [x,y,held] = choose(snapshot(s),prior);
    for (let n=0; n<4 && !s.ended; n++) {
      const sample = {x,y,held,pressed:held & ~prior};
      inputs.push(sample);
      step(s,sample);
      prior = held;
    }
  }
  if (s.ended !== "won") throw Error(`${profile} ${category}: ${s.ended} at stage ${s.level+1}, wave ${s.wave}, tick ${s.tick}`);
  return inputs;
}

// bun scripts/brawler-route.js 100 raven > /tmp/raven.json
if (import.meta.main) {
  const [category="any",profile="juno"] = process.argv.slice(2);
  const inputs = route(category,profile);
  // Replay the fixed sequence independently. Navigation decisions above no
  // longer run and the pilot cannot supply any starting state or result.
  const s = create(profile,category), splits = [];
  for (const frame of inputs) {
    const {level} = s;
    step(s,frame);
    if (level !== s.level || s.ended === "won") splits.push(s.tick);
  }
  const recording = await makeRecording(s,inputs);
  if (CATEGORIES.includes(category)) await verifyRun(recording,category);
  else await verifyReplay(recording);
  console.error(category,profile,JSON.stringify(splits),s.score,s.p.hp,s.deaths,s.secrets,recording.digest);
  console.log(JSON.stringify(recording));
}
