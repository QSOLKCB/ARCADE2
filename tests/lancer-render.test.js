import {test,expect} from "bun:test";
import assert from "node:assert/strict";
import {create,step,snapshot,digest,B,PROFILES,LEVELS,U} from "../lancer/sim.js";
import {createDelivery} from "../tempest/events.js";
import {projectile} from "../lancer/patterns.js";
import {settle} from "../lancer/combat.js";
import {createVisual,advance,observe,render} from "../lancer/render.js";
import {warning,bolt} from "../lancer/art.js";
import {brush} from "../iron/art.js";

const idle={x:0,y:0,held:0,pressed:0};
const effects={profile:"spectacle",flashes:true,shake:true,motion:1};
const aids={hitboxes:true,trajectories:true,formations:true,exclusions:true};
function freeze(x) {
  if(x && typeof x==="object" && !Object.isFrozen(x)) {
    for(const value of Object.values(x)) freeze(value);
    Object.freeze(x);
  }
  return x;
}

// This trace checks integer drawing, valid colours, balanced state and
// deterministic commands. It makes no assertion about GPU rasterisation.
function surface(native=true) {
  const doc=native?{createElement:surface}:null;
  let depth=0,hash=1234;
  function add(value) {
    if(!Number.isFinite(value)) throw Error("nonfinite coordinate");
    hash=Math.imul(hash^Math.round(value*16),16777619);
  }
  function color(c) {
    if(!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)) throw Error("bad paint "+c);
    add(parseInt(c.slice(1),16));
  }
  function numbers(...args) { for(const n of args) add(n); }
  function gradient(...args) {
    numbers(...args);
    return {addColorStop(k,c){add(k);color(c);}};
  }
  const ctx={
    save(){depth++;},restore(){assert(depth>0);depth--;},
    translate:numbers,scale:numbers,createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(...args) {
      if(!args.every(Number.isInteger)) throw Error("fractional rectangle");
      if(!this.fillStyle?.addColorStop) color(this.fillStyle);
      numbers(...args);
    },
    drawImage(pic,...args) {add(pic.hash());numbers(...args);}
  };
  return ctx.canvas={ownerDocument:doc,getContext:()=>ctx,
    hash(){assert.equal(depth,0);return hash;},reset(){hash=1234;}};
}
function draw(s,opts={},screen=surface(),ghost=null) {
  screen.reset();
  render(screen.getContext(),s,ghost,opts);
  return screen.hash();
}

test("frozen snapshots, repeated submission and rebuilt panoramas leave the run and effects untouched",async()=>{
  const s=create(PROFILES[2],"practice"),v=createVisual(effects);
  const d=createDelivery(["visual"]);
  for(let i=0;i<152;i++) {
    step(s,{...idle,held:B.fire|B.charge});
    const view=snapshot(s);
    advance(v,view,effects);
    d.accept("visual",view.events,e=>observe(v,e,effects));
  }
  const before=await digest(s),frame=freeze(snapshot(s)),stored=structuredClone(v);
  expect(v.pool.count).toBeGreaterThan(0);
  advance(v,frame,effects);
  d.accept("visual",frame.events,()=>{throw Error("stale batch");});
  expect(v).toEqual(stored);
  const options={...effects,visual:freeze(v)};
  const canvas=surface(),cached=draw(frame,options,canvas);
  expect(draw(frame,options,canvas)).toBe(cached);
  expect(draw(frame,options)).toBe(cached);
  expect(draw(frame,options,surface(false))).toBe(draw(frame,options,surface(false)));
  expect(draw(frame,options,canvas,{x:55*U,y:100*U})).not.toBe(cached);
  expect(draw(frame,{...options,motion:0})).not.toBe(cached);
  expect(draw(frame,{...options,...aids})).not.toBe(cached);
  const race={...frame,category:"any"};
  expect(draw(race,options)).toBe(draw(race,{...options,...aids}));
  expect(await digest(s)).toBe(before);
});

test("each Practice district draws distinct mobile formations, moving cover and boss machinery",()=>{
  const s=create(PROFILES[1],"practice"),canvas=surface();
  const stages=new Set(),bosses=new Set();
  for(const [n,level] of LEVELS.entries()) {
    if(n) step(s,{...idle,pressed:B.next});
    expect(s.level).toBe(n);
    const flight=n===1?137:185;
    for(let t=0;t<flight;t++) step(s,idle);
    const view=freeze(snapshot(s));
    stages.add(draw(view,aids,canvas));
    expect(view.terrain.length).toBeGreaterThan(0);
    expect(view.enemies.length).toBeGreaterThan(0);
    while(s.localTick<level.length+96) {
      if(s.ended) throw Error("Practice unexpectedly ended");
      step(s,idle);
    }
    const boss=freeze(snapshot(s));
    expect(boss.boss.kind).toBe(level.boss);
    expect(boss.enemies.filter(a=>a.boss).length).toBe(4);
    bosses.add(draw(boss,effects,canvas));
  }
  expect(stages.size).toBe(6);
  expect(bosses.size).toBe(6);
});

test("ship silhouettes and warning geometry are visible even at minimum impact",()=>{
  const s=freeze(snapshot(create())),screen=surface();
  const signatures=["lancer","wraith","bastion"].map(ship=>
    draw({...s,ship},{motion:0,capacity:0},screen));
  expect(new Set(signatures).size).toBe(3);
  const b=brush(screen.getContext()), shapes=new Set();
  for(const [kind,w,h] of [["beam",480,7],["field",38,238]]) {
    const area=freeze({kind,x:0,y:16*U,w:w*U,h:h*U,vy:kind==="beam"?U:0,hostile:true});
    screen.reset(); warning(b,{areas:[area],x:320*U,y:25*U,vectors:[],left:12},s);
    shapes.add(screen.hash());
    screen.reset(); bolt(b,area,0); shapes.add(screen.hash());
  }
  expect(shapes.size).toBe(4);
});

test("wave warning dots match the first eighteen ticks including the initial vertical offset",()=>{
  const s=create(), dots=[];
  const x=305*U+5,y=136*U+7,vx=-48,vy=-3;
  const r=freeze({kind:"wave",areas:[],x,y,vectors:[[vx,vy]],left:12});
  warning({rect(x,y,w,h){
    if(w===2&&h===1) dots.push([x,y]);
  }},r,s);
  const b=projectile(s,"drone","cycle","wave",true,x,y,6,6,vx,vy,1,184);
  const actual=[];
  for(let i=1;i<=18;i++) {
    settle(s);
    if(!(i%3)) actual.push([Math.round((b.x+b.w/2)/U),Math.round((b.y+b.h/2)/U)]);
  }
  expect(dots).toEqual(actual);
});

test("a persistent field cannot conceal the pilot core during recovery",()=>{
  const s=create(),screen=surface(),ctx=screen.getContext();
  const {fillRect}=ctx,paint=[];
  s.p.inv=41;
  projectile(s,"test","band","field",true,96*U,135*U,38,238,0,0,1,24);
  ctx.fillRect=function(x,y,w,h){
    if(w===38&&h===238) paint.push("field");
    if(w===6&&h===6&&this.fillStyle==="#64ffff") paint.push("core");
    fillRect.call(this,x,y,w,h);
  };
  draw(freeze(snapshot(s)),{},screen);
  expect(paint).toEqual(["field","core"]);
});

test("empty, compact and saturated banks preserve receipts through profile changes and skipped draws",async()=>{
  const keys=Array.from({length:780},(_,i)=>({
    x:0,y:Math.floor(i/18)%2?1:-1,held:B.fire|B.missile,pressed:i%92===0?B.swap:0
  }));
  const base=create(PROFILES[5],"practice");
  for(const i of keys) step(base,i);
  const receipt=await digest(base);
  expect(base.eventCount).toBeGreaterThan(120);
  for(const capacity of [0,12,512]) {
    const s=create(PROFILES[5],"practice");
    const opts={...effects,capacity}, v=createVisual(opts),screen=surface();
    const d=createDelivery(["visual"]);
    for(const i of keys) {
      step(s,i);
      const view=snapshot(s);
      opts.profile=["classic","enhanced","spectacle"][Math.floor(s.tick/80)%3];
      advance(v,view,opts);
      d.accept("visual",view.events,e=>observe(v,e,opts));
      assert(v.pool.count<=v.pool.capacity);
      if(s.tick%69===0) draw(freeze(view),{visual:v,...opts,...aids},screen);
    }
    expect(await digest(s)).toBe(receipt);
    expect(d.stats.visual.accepted).toBe(base.eventCount);
    expect(v.pool.peak).toBeLessThanOrEqual(capacity);
    if(!capacity) expect(v.pool.dropped).toBeGreaterThan(0);
    else expect(v.pool.peak).toBeGreaterThan(0);
  }
});
