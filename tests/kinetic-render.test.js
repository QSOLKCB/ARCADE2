import {expect,test} from "bun:test";
import {create,snapshot,step,U} from "../kinetic/sim.js";
import {render} from "../kinetic/render.js";
import {route} from "../scripts/kinetic-route.js";

function freeze(value) {
  if(value && typeof value==="object") {
    for(const member of Object.values(value)) freeze(member);
    Object.freeze(value);
  }
  return value;
}

// Inspect the brush commands rather than comparing rasterizer output across
// devices. Deep freezing catches even a temporary in-place sort of machines.
function draw(view,ghost=null,map=false) {
  const ops=[];
  let depth=0;
  render({
    save() { depth++; },
    restore() { if(--depth<0) throw Error("unbalanced restore"); },
    translate(x,y) { ops.push(["translate",x,y]); },
    scale(x,y) { ops.push(["scale",x,y]); },
    createLinearGradient() { return {addColorStop:(x,c)=>ops.push([x,c])}; },
    fillRect(x,y,w,h) {
      if(![x,y,w,h].every(Number.isInteger) || !this.fillStyle) throw Error("invalid pixel");
      ops.push([this.fillStyle,x,y,w,h]);
    }
  },view,ghost,{map});
  if(depth || !ops.length) throw Error("incomplete frame");
  return Bun.hash(JSON.stringify(ops));
}

test("KINETIC minimap and ghost affect pixels only",()=>{
  const s=create();
  const view=freeze(snapshot(s)),plain=draw(view);
  expect(view.p).not.toBe(s.p);
  expect(view.machines[0]).not.toBe(s.machines[0]);
  expect(draw(view,null,true)).not.toBe(plain);
  expect(draw(view,freeze({x:80*U,y:154*U}))).not.toBe(plain);
  expect(draw(view)).toBe(plain);
  expect(snapshot(s)).toEqual(view);
});

test("KINETIC all six stages draw from frozen Objectives frames",()=>{
  const s=create("operator","100"), stages=new Set(),frames=new Set();
  for(const input of route("100")) {
    step(s,input);
    if(stages.has(s.level) && s.tick%121) continue;
    const view=freeze(snapshot(s));
    stages.add(s.level);
    frames.add(draw(view));
    expect(snapshot(s)).toEqual(view);
  }
  expect(stages.size).toBe(6);
  expect(frames.size).toBeGreaterThan(40);
  expect(s.ended).toBe("won");
});
