import {test,expect} from "bun:test";
import assert from "node:assert/strict";
import {B,create,snapshot,step,digest,U} from "../tempest/sim.js";
import {createDelivery,TYPES} from "../tempest/events.js";
import {createVisual,render,playerCenter,advance,observe} from "../tempest/render.js";
import {shakeOffset} from "../tempest/camera.js";
import {makePool,evolve,burst} from "../tempest/effects.js";
import {route} from "../scripts/tempest-route.js";

function freeze(o) {
  if(o&&typeof o==="object") {
    for(const key in o) freeze(o[key]);
    Object.freeze(o);
  }
  return o;
}

// Compare pixel commands, without requiring GPU or browser pixel identity.
// Exercise both the cached native panoramas and the uncached fallback.
function draw(s,v,opts={},native=true,ghost=null) {
  let hash=5381,count=0,saves=0;
  function coordinate(...args) {
    for(const n of args) {
      if(!Number.isFinite(n)) throw Error("invalid coordinate");
      hash=Math.imul(hash^Math.round(n*1024),33);
    }
  }
  function color(c) {
    if(!/^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(c)) throw Error("invalid pigment "+c);
    hash=Math.imul(hash^parseInt(c.slice(1),16),33);
  }
  function gradient(...args) {
    coordinate(...args);
    return {addColorStop(t,c){coordinate(t);color(c);}};
  }
  function canvas() {
    const ctx={
      translate:coordinate,scale:coordinate,
      createLinearGradient:gradient,createRadialGradient:gradient,
      drawImage(_source,...args){coordinate(...args);},
      save(){saves++;},restore(){if(--saves<0) throw Error("unbalanced context");},
      fillRect(...args){
        if(!args.every(Number.isInteger)) throw Error("unrounded pixel");
        if(!this.fillStyle?.addColorStop) color(this.fillStyle);
        coordinate(...args); count++;
      }
    };
    const layer={getContext:()=>ctx,ownerDocument:native?{createElement:canvas}:null};
    ctx.canvas=layer;
    return layer;
  }
  render(canvas().getContext(),s,ghost,{visual:v,...opts});
  assert(saves===0 && count>0);
  return hash;
}

const consumers=["visual","camera","animation"];
const event=(id,type="explosion")=>({id,type,tick:1,level:0,x:88*U,y:191*U,dx:1,dy:0,amount:42,kind:"barrel"});
const idle={x:0,ax:0,ay:0,held:0,pressed:0};
const effects={profile:"spectacle",motion:1,speed:1,shake:true,flashes:true};

function publish(v,delivery,events,opts=effects) {
  for(const name of consumers) delivery.accept(name,events,e=>observe(v,e,opts,name));
}

test("event fan-out is independent of repeated draws and a re-created canvas",async()=>{
  const s=create(),v=createVisual(effects),d=createDelivery(consumers);
  step(s,{...idle,held:B.fire,pressed:B.fire});
  const before=await digest(s), frame=freeze(snapshot(s));
  advance(v,frame,effects);
  const batch=freeze([...frame.events,event(s.eventCount+1),event(s.eventCount+2,"hurt")]);
  publish(v,d,batch);
  const after=structuredClone(v);
  for(let i=0;i<10;i++) {
    advance(v,frame,effects);
    publish(v,d,batch);
  }
  for(const name of consumers) expect(d.stats[name]).toEqual({
    accepted:batch.length,suppressed:10*batch.length,last:batch.length});
  expect(v).toEqual(after);
  expect(v.pool.count).toBeGreaterThan(0);
  expect(v.animation.name).toBe("recoil");
  freeze(v);
  for(const native of [true,false]) {
    const baseline=draw(frame,v,effects,native);
    expect(draw(frame,v,effects,native)).toBe(baseline);
    for(const change of [{shake:false},{flashes:false},{motion:0},{profile:"classic"}])
      expect(draw(frame,v,{...effects,...change},native)).not.toBe(baseline);
    expect(draw(frame,v,effects,native,{x:s.p.x+48*U,y:s.p.y})).not.toBe(baseline);
  }
  expect(await digest(s)).toBe(before);
  // A rebuilt consumer with the same ledger sees no old one-shots. A new
  // playback lifecycle instead intentionally receives its own first batch.
  const rebuilt=createVisual(effects);
  advance(rebuilt,frame,effects);
  publish(rebuilt,d,batch);
  expect(rebuilt.pool.count).toBe(0);
  publish(rebuilt,createDelivery(consumers),batch);
  expect(rebuilt).toEqual(after);
});

test("all event recipes obey the fixed bank, retire and reuse the exact same slots",()=>{
  for(const opts of [{profile:"classic"},{profile:"enhanced"},effects,{...effects,capacity:0}]) {
    const pool=makePool(opts),slots=new Set(pool.slots);
    for(let i=0;i<360;i++) {
      evolve(pool,opts);
      for(const kind of TYPES) burst(pool,event(i+1,kind),opts);
      assert(pool.count<=pool.capacity);
    }
    expect(pool.peak).toBe(pool.capacity);
    expect(pool.dropped).toBeGreaterThan(0);
    for(let i=0;i<90;i++) evolve(pool,opts);
    expect(pool.count).toBe(0);
    expect(new Set(pool.slots).size).toBe(slots.size);
    expect(pool.slots.every(f=>slots.has(f))).toBe(true);
  }
  const shrinking=makePool(effects);
  for(let n=1;n<=20;n++) burst(shrinking,event(n),effects);
  expect(shrinking.count).toBe(512);
  evolve(shrinking,{profile:"classic"});
  expect(shrinking.count).toBe(64);
});

test("camera tracking and pointer projection ignore impacts, zoom-free shake and shuffled draw schedules",()=>{
  const s=create(),v=createVisual(),plain=createVisual();
  const reduced={profile:"classic",motion:0,shake:false};
  let peak=0;
  for(let n=0;n<1100;n++) {
    step(s,{...idle,x:n%390<275?1:-1,held:B.fire,pressed:n%75===1?B.dash:0});
    const state=snapshot(s);
    const old=v.camera.speed;
    advance(v,state,effects); advance(plain,state,reduced);
    if(n<1000) observe(v,event(n+1),effects,"camera");
    const shake=shakeOffset(v.camera,effects);
    assert(Math.abs(shake[0])<=6 && Math.abs(shake[1])<=4);
    assert(Math.abs(v.camera.speed-old)<=1 && Math.abs(v.camera.speed)<=8);
    assert(v.camera.x>=0 && v.camera.x<=s.width/U-480);
    assert(v.camera.x===plain.camera.x);
    assert.deepEqual(playerCenter(state,v),playerCenter(state,plain));
    assert.deepEqual(shakeOffset(v.camera,reduced).map(Math.abs),[0,0]);
    peak=Math.max(peak,v.camera.impulse);
    if(n%257===0) draw(state,v,effects);
  }
  expect(peak).toBe(6);
  expect(v.camera.impulse).toBe(0);
});

test("detached clip state covers ground, air, landing, posture, damage, knockback and terminal poses",async()=>{
  const s=create(),before=await digest(s),state=snapshot(s);
  const p=state.p, v=createVisual(effects);
  const progress=(changes,name)=>{
    state.tick++; Object.assign(p,changes);
    advance(v,state,effects);
    expect(v.animation.name).toBe(name);
    draw(state,v,effects);
  };
  progress({},"idle");
  progress({vx:1},"walk");
  progress({vx:44},"run");
  progress({grounded:false,vy:-12},"jump");
  progress({vy:12},"fall");
  observe(v,event(1,"land"),effects,"animation");
  progress({grounded:true,vy:0},"land");
  progress({crouch:true,h:20*U},"crouch");
  progress({crouch:false,h:32*U,dash:7},"dash");
  observe(v,event(2,"hurt"),effects,"animation");
  progress({dash:0},"recoil");
  progress({stun:7},"knockback");
  state.ended="lost";
  progress({hp:0},"death");
  expect(await digest(s)).toBe(before);
});

test("verified route shapes stay detached with six boss designs and independent animation rates",async()=>{
  const s=create("flow","100"), twin=create("flow","100");
  const fast=createVisual(),slow=createVisual(), delivery=createDelivery(consumers);
  const frames=new Set(),bosses=new Set();
  const slowOpts={...effects,speed:.5,motion:0,profile:"classic"};
  const fastOpts={...effects,speed:2};
  for(const i of route("100")) {
    step(s,i); step(twin,i);
    const view=snapshot(s);
    advance(fast,view,fastOpts);
    advance(slow,view,slowOpts);
    publish(fast,delivery,view.events,fastOpts);
    if(s.tick%327 && !s.events.some(e=>e.type==="phase"||e.type==="clear")) continue;
    freeze(view);
    const boss=view.enemies.find(a=>a.boss&&a.active);
    if(boss) bosses.add(boss.kind);
    frames.add(draw(view,fast,fastOpts));
    expect(snapshot(s)).toEqual(view);
    expect(fast.camera.x).toBe(slow.camera.x);
  }
  expect(bosses.size).toBe(6);
  expect(frames.size).toBeGreaterThan(30);
  expect(fast.animation.time).toBe(4*slow.animation.time);
  expect(s.ended).toBe("won");
  expect(await digest(s)).toBe(await digest(twin));
},20000);
