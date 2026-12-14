import {test,expect} from "bun:test";
import {create,snapshot,digest,step,U} from "../breach/sim.js";
import {render} from "../breach/render.js";
import {updateCamera} from "../breach/camera.js";
import {route} from "../scripts/breach-route.js";

function freeze(v) {
  if(v && typeof v==="object") {
    for(const child of Object.values(v)) freeze(child);
    Object.freeze(v);
  }
  return v;
}

// Validate drawing commands, instead of assuming identical GPU pixels.
// Exercise the uncached fallback as well as the native canvas surface path.
function draw(view,settings={},ghost=null,native=false) {
  let hash=0,count=0,depth=0;
  function record(...values) {
    for(const n of values) {
      if(!Number.isFinite(n)) throw Error("Nonfinite coordinate");
      hash=Math.imul(hash^Math.round(n*1000),16777619);
    }
  }
  function color(c) {
    if(typeof c!=="string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)) throw Error("Invalid color "+c);
    hash=Math.imul(hash^parseInt(c.slice(1),16),16777619);
  }
  function canvas() {
    const context={
      save() { depth++; },
      restore() { if(--depth<0) throw Error("Unbalanced restore"); },
      translate:record,scale:record,
      drawImage(_source,...args) { record(...args); },
      createRadialGradient(...args) {
        record(...args);
        return {addColorStop(at,c) { record(at); color(c); }};
      },
      fillRect(x,y,w,h) {
        if(![x,y,w,h].every(Number.isInteger)) throw Error("Fractional pixel");
        if(!this.fillStyle?.addColorStop) color(this.fillStyle);
        record(x,y,w,h);
        count++;
      }
    };
    const surface={ownerDocument:native?{createElement:canvas}:undefined,getContext:()=>context};
    context.canvas=surface;
    return surface;
  }
  render(canvas().getContext("2d"),view,ghost,freeze(settings));
  if(depth!==0 || !count) throw Error("Incomplete frame");
  return hash;
}

test("BREACH camera, zoom, map, shake, flashes and ghost affect drawing only",async()=>{
  const s=create();
  const original=await digest(s);
  const frame=snapshot(s);
  expect(frame.p).not.toBe(s.p);
  expect(frame.director).not.toBe(s.director);
  expect(frame.encounters[0].pads).not.toBe(s.encounters[0].pads);
  // Synthetic hit makes both cosmetic feedback options observable.
  frame.events.push("hurt");
  const view=freeze(frame),camera=freeze(updateCamera(view));
  const ghost=freeze({x:s.p.x+50*U,y:s.p.y+40*U});
  for(const native of [false,true]) {
    const baseline=draw(view,{camera},null,native);
    for(const setting of [{map:false},{shake:true},{flashes:true},
      {camera:{...camera,zoom:1}},{camera:updateCamera(view,null,"fixed")}]) {
      expect(draw(view,setting,null,native)).not.toBe(baseline);
    }
    expect(draw(view,{camera},ghost,native)).not.toBe(baseline);
    expect(draw(view,{camera},null,native)).toBe(baseline);
  }
  expect(await digest(s)).toBe(original);
});

test("BREACH rendering frozen Objectives frames preserves a headless twin across all six decks",async()=>{
  const s=create("authored","100"),twin=create("authored","100");
  const frames=new Set(),decks=new Set(),kinds=new Set(),states=new Set();
  let camera;
  for(const input of route("100",s.profile)) {
    step(twin,input);
    step(s,input);
    const phase=s.director.state;
    const unseen=s.enemies.some(e=>!kinds.has(e.kind));
    if(!unseen && states.has(phase) && s.tick%173 && !s.events.includes("boss")) continue;
    for(const e of s.enemies) kinds.add(e.kind);
    decks.add(s.level); states.add(phase);
    const view=freeze(snapshot(s));
    camera=updateCamera(view,camera,["director","follow","fixed"][s.tick%3]);
    frames.add(draw(view,{camera,map:!!(s.tick%2),shake:true,flashes:true},null,true));
    expect(snapshot(s)).toEqual(view);
  }
  expect(decks.size).toBe(6);
  expect(kinds.size).toBe(6);
  expect(states.size).toBe(6);
  expect(frames.size).toBeGreaterThan(60);
  expect(s.ended).toBe("won");
  expect(await digest(s)).toBe(await digest(twin));
});

test("smoothing alone and zoom alone change frames without changing director history",async()=>{
  const commands=Array.from({length:420},(_,n)=>({
    x:n<220?0:Math.sign(300-n),y:n<80?-1:0,
    ax:0,ay:0,held:n>=120?1:0,pressed:n===120?1:0
  }));
  async function sample(variant) {
    const s=create("adaptive"), events=[], images=[];
    let camera;
    for (const i of commands) {
      step(s,i);
      const v=freeze(snapshot(s));
      camera=updateCamera(v,camera,"director");
      const style={...camera};
      if (variant==="snap") {
        style.x+=style.targetX-style.cx;
        style.y+=style.targetY-style.cy;
      }
      if (variant==="flat") {
        style.x=style.cx-240;
        style.y=style.cy-135;
        style.zoom=1;
      }
      if (s.tick%23===0) images.push(draw(v,{camera:style}));
      events.push([s.director.state,s.director.active,s.events.slice()]);
    }
    return {events,images,receipt:await digest(s)};
  }
  const base=await sample("smooth");
  expect(base.events.some(a=>a[0]==="engagement")).toBe(true);
  for (const mode of ["snap","flat"]) {
    const run=await sample(mode);
    expect(run.images).not.toEqual(base.images);
    expect(run.events).toEqual(base.events);
    expect(run.receipt).toBe(base.receipt);
  }
});
