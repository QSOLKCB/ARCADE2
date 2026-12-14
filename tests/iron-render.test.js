import {test, expect} from "bun:test";
import {B} from "../core/input.js";
import {create, step, snapshot} from "../iron/sim.js";
import {render, playerCenter} from "../iron/render.js";
import {route} from "../scripts/iron-route.js";

function freeze(data) {
  if (data && typeof data === "object") {
    Object.values(data).forEach(freeze);
    Object.freeze(data);
  }
  return data;
}

// Probe canvas commands separately from visual checks in Chrome. Frozen
// snapshots cause even transient writes to recorded state to throw.
function draw(frame, ghost) {
  let depth = 0, calls = 0;
  const ctx = {
    save() { depth++; },
    restore() { if (--depth < 0) throw Error("unbalanced canvas stack"); },
    translate() {}, scale() {},
    createLinearGradient() { return {addColorStop() {}}; },
    fillRect(x,y,w,h) {
      if (!this.fillStyle || ![x,y,w,h].every(Number.isInteger)) throw Error("invalid pixel command");
      calls++;
    }
  };
  render(ctx, frame, ghost);
  if (depth || !calls) throw Error("unbalanced or empty frame");
  return calls;
}

test("IRON FRONT draws frozen campaign snapshots and a visual-only ghost", () => {
  const s = create("flow","100"), seen = new Set(), phases = new Set();
  const airborne = new Set();
  for (const i of route("100")) {
    step(s,i);
    const boss = s.enemies.find(e=>e.type==="boss" && e.active && e.hp);
    const sky = s.enemies.some(e=>e.hover && e.active && e.hp);
    const sample = s.tick%241===0 || !seen.has(s.level) ||
      (boss && !phases.has(boss.phase)) || (sky && !airborne.has(s.level));
    if (!sample) continue;
    seen.add(s.level);
    if (boss) phases.add(boss.phase);
    if (sky) airborne.add(s.level);
    const frame = freeze(snapshot(s));
    const marker = freeze({x:s.p.x,y:s.p.y});
    expect(draw(frame,marker)).toBeGreaterThan(draw(frame,null));
    expect(snapshot(s)).toEqual(frame);
  }
  expect([...seen]).toEqual([0,1,2]);
  expect([...airborne]).toEqual([0,1]);
  expect([...phases]).toEqual([1,2,3]);
  expect(s.ended).toBe("won");
});

test("pointer origin tracks the displayed body center through crouch and scroll", () => {
  const s = create();
  expect(playerCenter(snapshot(s))).toEqual({x:75,y:215});
  step(s,{x:0,ax:0,ay:0,held:B.crouch,pressed:B.crouch});
  expect(playerCenter(snapshot(s))).toEqual({x:75,y:221});
  const frames = route().slice(0,100);
  for (const i of frames.slice(0,90)) step(s,i);
  const first = playerCenter(snapshot(s)), start = s.p.x;
  for (const i of frames.slice(90)) step(s,i);
  expect(s.p.x).toBeGreaterThan(start);
  expect(playerCenter(snapshot(s))).toEqual(first);
});
