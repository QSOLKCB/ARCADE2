import {test,expect} from "bun:test";
import {B,MODES,PROFILES,U} from "../brawler/actions.js";
import {create,step} from "../brawler/sim.js";
import {specification} from "../brawler/moves.js";
import {load} from "../brawler/world.js";
import {LEVELS} from "../brawler/levels.js";

// 1,024 repeatable hostile input streams, including impossible simultaneous
// chords, held actions and taps shorter than a sample. The level fixtures here
// are for local invariants only. No result from this file counts as a clear.
function trial(seed) {
  let word=seed;
  const random=()=>word=(Math.imul(word,1664525)+1013904223)>>>0;
  const s=create(PROFILES[seed%3],MODES[seed%5]);
  if (s.category!=="survival") load(s,seed%LEVELS.length);
  const contacts=new Map();
  const fail=reason=>{throw Error("seed "+seed+" tick "+s.tick+" · "+reason);};
  let i,held=0,deadline=0;
  for (let n=0;n<320 && !s.ended;n++) {
    if (n===deadline) {
      const style=random()>>>29;
      const next=style===0 ? 255 : style===1 ? 0 : 1<<(random()>>>29);
      const tap=style===1 ? B.grab : style===3 ? B.jump : 0;
      const x=n<48 ? 1 : (random()>>>16)%3-1;
      const y=(random()>>>16)%3-1;
      i={x,y,held:next,pressed:(next&~held)|tap};
      held=next;
      deadline=n+1+((random()>>>16)%21);
    } else if (i.pressed) i={...i,pressed:0};
    step(s,i);
    const actors=[s.p,...s.enemies];
    const ids=new Set(actors.map(a=>a.id));
    for (const a of actors) {
      if (![a.x,a.y,a.z,a.hp].every(Number.isInteger) || a.x<20*U || a.x>s.gate ||
          a.y<146*U || a.y>245*U || a.z<0 || a.hp<0 || a.hp>a.maxHp) fail("body");
      if (a.grab && !actors.some(t=>t.id===a.grab && t.heldBy===a.id)) fail("grip");
      if (a.heldBy && !actors.some(t=>t.id===a.heldBy && t.grab===a.id)) fail("captive");
      if (a.weapon && !s.items.some(o=>o.id===a.weapon && o.owner===a.id)) fail("equipment");
      if (a.attack && (a.attack.age>=a.attack.total || a.attack.age<0)) fail("attack age");
    }
    for (const o of s.items) {
      if (ids.has(o.id)) fail("duplicate object");
      ids.add(o.id);
      if (o.owner && (o.flying || !o.uses || !actors.some(a=>a.id===o.owner && a.weapon===o.id))) fail("owner");
    }
    if (s.reservation && !s.enemies.some(e=>e.id===s.reservation && e.attack)) fail("orphan reservation");
    for (const e of s.enemies) {
      const m=e.attack;
      if (m && m.age<m.startup+m.active && s.reservation!==e.id) fail("unreserved");
    }
    for (const h of s.contacts) {
      const key=h.id+"/"+h.target, last=contacts.get(key);
      const cadence=specification(h.source===1 ? s.profile : "",h.move==="crate" ? "toss" : h.move).cadence;
      if (last!==undefined && (!cadence || s.time-last<cadence)) fail("double settlement");
      contacts.set(key,s.time);
    }
    const {accepted,executed,expired}=s.stats;
    if (accepted!==executed+expired+Number(!!s.buffer)) fail("unresolved input");
    if (s.buffer && (s.time>s.buffer.until || s.ended)) fail("overdue input");
  }
  return JSON.stringify(s);
}
test("1,024 adversarial sequences retain custody, cadence, reservation and command accounting on replay",()=>{
  for (let seed=1;seed<=1024;seed++) expect(trial(seed)).toBe(trial(seed));
},30000);
