import {test,expect} from "bun:test";
import {B,PROFILES,U} from "../brawler/actions.js";
import {create,snapshot,step} from "../brawler/sim.js";
import {playerCenter,portrait,render} from "../brawler/render.js";
import {route} from "../scripts/brawler-route.js";

function freeze(value) {
  if(value&&typeof value==="object") {
    for(const member of Object.values(value)) freeze(member);
    Object.freeze(value);
  }
  return value;
}

// Capture the public drawing commands separately from actual Chrome pixels.
// Frozen frames fail on transient mutations, including sorting entities in place.
function trace(draw) {
  const ops=[];
  let depth=0;
  draw({
    save(){ depth++; },
    restore(){ if(--depth<0) throw Error("extra restore"); },
    createLinearGradient(){ return {addColorStop:(at,c)=>ops.push([at,c])}; },
    translate(x,y){ ops.push(["translate",x,y]); },
    scale(x,y){ ops.push(["scale",x,y]); },
    fillRect(x,y,w,h) {
      if(![x,y,w,h].every(Number.isInteger)||!this.fillStyle) throw Error("invalid pixel");
      ops.push([this.fillStyle,x,y,w,h]);
    }
  });
  if(depth||!ops.length) throw Error("incomplete frame");
  return Bun.hash(JSON.stringify(ops));
}

test("Street roster, ghost and impact options are presentation only",()=>{
  const portraits=PROFILES.map(name=>trace(ctx=>portrait(ctx,name)));
  expect(new Set(portraits).size).toBe(3);
  const s=create();
  expect(playerCenter(s)).toEqual({x:96,y:168});
  for(let t=0;t<90&&!s.hitstop;t++) step(s,{x:1,y:0,pressed:0,held:B.heavy});
  expect(s.hitstop).toBeGreaterThan(0);
  const frame=freeze(snapshot(s));
  const plain=trace(ctx=>render(ctx,frame));
  const ghost=freeze({x:s.p.x-50*U,y:s.p.y+15*U});
  expect(trace(ctx=>render(ctx,frame,ghost))).not.toBe(plain);
  for(const option of [{shake:false},{flashes:false}]) {
    expect(trace(ctx=>render(ctx,frame,null,option))).not.toBe(plain);
  }
  expect(trace(ctx=>render(ctx,frame))).toBe(plain);
  expect(snapshot(s)).toEqual(frame);
});

test("Street stage changes and both boss phases draw from frozen input-only campaign frames",()=>{
  const s=create("raven","100"),seen=new Set();
  for(const input of route("100","raven")) {
    step(s,input);
    const boss=s.enemies.find(e=>e.boss);
    const key=s.level+"/"+(boss?.phase??0);
    if(seen.has(key)) continue;
    seen.add(key);
    const frame=freeze(snapshot(s));
    trace(ctx=>render(ctx,frame));
    expect(snapshot(s)).toEqual(frame);
  }
  expect(s.ended).toBe("won");
  expect(seen.size).toBe(18);
},15000);
