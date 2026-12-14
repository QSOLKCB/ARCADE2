import {test, expect} from "bun:test";
import {B} from "../resistance/actions.js";
import {create, step, snapshot} from "../resistance/sim.js";
import {playerCenter, render} from "../resistance/render.js";
import {route} from "../scripts/resistance-route.js";

const idle = {x:0,ax:0,ay:0,held:0,pressed:0,order:0};
function freeze(value) {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}

// Capture drawing commands, not browser pixels. A frozen view will throw on
// accidental writes, including temporary changes during telegraph projection.
function inspect(frame,ghost=null) {
  const ops = [];
  let depth = 0;
  render({
    save() { depth++; },
    restore() { if (--depth<0) throw Error("unbalanced canvas restore"); },
    translate(x,y) { ops.push(["translate",x,y]); },
    scale(x,y) { ops.push(["scale",x,y]); },
    createLinearGradient() { return {addColorStop: (n,c)=>ops.push(["stop",n,c])}; },
    fillRect(x,y,w,h) {
      if (![x,y,w,h].every(Number.isInteger) || !this.fillStyle) throw Error("invalid pixel command");
      ops.push([x,y,w,h,this.fillStyle]);
    }
  },frame,ghost);
  if (depth || ops.length===0) throw Error("unbalanced or empty canvas frame");
  return Bun.hash(JSON.stringify(ops));
}

test("Resistance camera follows the feet through ascent, crouch and rescue", () => {
  const s = create("rotary");
  expect(playerCenter(s)).toEqual({x:75,y:215});
  const frames = [];
  for (let t=1;t<=258;t++) {
    const climbing = t>=110 && t<=210;
    step(s,{...idle,x:t<110 || t>214 ? 127 : 0,held:B.fire|(climbing?B.up:0),pressed:t===258?B.use:0});
    if ([99,177,250,258].includes(t)) frames.push(freeze(snapshot(s)));
  }
  expect(frames[1].p.climbing).toBe(true);
  expect(frames[2].inReach).toBe(true);
  expect(frames[3].prisoner.freed).toBe(true);
  expect(playerCenter(frames[0])).toEqual({x:145,y:215});
  expect(playerCenter(frames[1])).toEqual({x:145,y:153});
  expect(playerCenter(frames[3])).toEqual({x:145,y:153});
  step(s,{...idle,held:B.crouch,pressed:B.crouch});
  expect(playerCenter(s)).toEqual({x:145,y:159});
  expect(new Set(frames.map(frame=>inspect(frame))).size).toBe(4);
});

test("Resistance warning paths and ghost read detached state without spending a volley", () => {
  const s = create();
  for (let t=0;t<1600;t++) {
    step(s,{...idle,x:127,held:B.fire});
    if (s.enemies.some(e=>e.gate && e.active && e.hp && e.cooldown===9)) break;
  }
  expect(s.enemies.some(e=>e.gate && e.active && e.hp && e.cooldown===9)).toBe(true);
  const frame = freeze(snapshot(s)), before = inspect(frame);
  const ghost = freeze({x:s.p.x,y:s.p.y});
  expect(inspect(frame,ghost)).not.toEqual(before);
  expect(inspect(frame)).toEqual(before);
  expect(snapshot(s)).toEqual(frame);
  step(s,idle);
  expect(s.tick).toBe(frame.tick+1);
});

test("Resistance can draw each stage, armoury and shield cycle from recorded input", () => {
  const s = create("direct","100"), sampled = new Set();
  for (const i of route("100","direct")) {
    step(s,i);
    const gate = s.enemies.find(e=>e.active && e.gate && e.hp);
    const phase = gate && gate.type + "/" + gate.phase + (gate.shielded ? "/shield" : "/open");
    const key = s.armoury ? "shop/" + s.level : phase || "stage/" + s.level;
    if (sampled.has(key)) continue;
    sampled.add(key);
    const view = freeze(snapshot(s));
    inspect(view);
    expect(snapshot(s)).toEqual(view);
  }
  for (let i=0;i<7;i++) expect(sampled.has("stage/" + i)).toBe(true);
  for (let i=0;i<6;i++) expect(sampled.has("shop/" + i)).toBe(true);
  for (const kind of ["crusher","oracle","boss"]) {
    expect(sampled.has(kind + "/1/shield")).toBe(true);
    expect(sampled.has(kind + "/2/open")).toBe(true);
  }
  expect(s.ended).toBe("won");
});
