import {test,expect} from "bun:test";
import assert from "node:assert/strict";
import {create,step,snapshot,digest,B,U} from "../tempest/sim.js";
import {TYPES,EVENT_LIMIT,createDelivery,emit} from "../tempest/events.js";
import {box,layout,obstacle,enemy} from "../tempest/levels.js";
import {cover,surfaces} from "../tempest/world.js";
import {combat,settle} from "../tempest/combat.js";
import {route} from "../scripts/tempest-route.js";
import {overlap} from "../platform/sim.js";

const idle={x:0,ax:0,ay:0,held:0,pressed:0};
const tick=(s,cmd={})=>step(s,{...idle,...cmd});
const hold=(s,n,cmd={})=>{for(let j=0;j<n;j++) tick(s,cmd);};
const hit=(id,power=90,kind="pulse")=>({id,kind,power,next:{}});
function blank() {
  const s=create();
  s.objects=[]; s.enemies=[]; s.items=[]; s.machines=[]; s.hazards=[];
  s.solids.length=1;
  return s;
}

test("typed delivery takes a high water mark before callbacks, with gaps scoped to one consumer and run",()=>{
  const s=blank(), d=createDelivery(["visual","audio"]);
  for (const name of TYPES) emit(s,name,s.p);
  const first=s.events[0];
  d.accept("visual",[first],e=>d.accept("visual",[e],()=>assert.fail()));
  d.accept("visual",s.events.slice(2),()=>{});
  d.accept("visual",s.events,()=>assert.fail());
  expect(d.stats.visual).toEqual({accepted:TYPES.length-1,suppressed:TYPES.length+1,last:TYPES.length});
  const heard=[];
  d.accept("audio",s.events,e=>heard.push(e.type));
  expect(heard).toEqual(TYPES);
  expect(()=>emit(s,"unknown",s.p)).toThrow();
  expect(()=>d.accept("other",s.events,()=>{})).toThrow();
  expect(()=>d.accept("audio",[{id:0}],()=>{})).toThrow();
  const fresh=createDelivery(["visual"]);
  fresh.accept("visual",s.events,()=>{});
  expect(fresh.stats.visual.accepted).toBe(TYPES.length);
});

test("queue truncation cannot suppress destruction, drops, secondary blasts or score",()=>{
  const s=blank();
  s.objects=[obstacle("start","barrel",50),obstacle("loot","crate",105)];
  for(let i=0;i<EVENT_LIMIT;i++) emit(s,"impact",s.p);
  settle(s,[{attack:hit("test"),target:s.objects[0]}]);
  expect([s.events.length,s.omitted,s.eventCount]).toEqual([512,5,517]);
  expect([s.destroyed,s.score,s.items.length,cover(s).length]).toEqual([2,100,1,0]);
  tick(s,{pressed:B.jump});
  expect(s.events[0].id).toBe(518);
});

test("pulse is consumed at original cover even if an earlier observation breaks it",()=>{
  const s=blank();
  const glass=obstacle("pane","glass",60), crate=obstacle("box","crate",74);
  s.objects=[glass,crate];
  for (const id of ["first","second"]) s.bolts.push({...box(id,"pulse",56,200,5,5),
    vx:138,vy:0,life:30,power:12,next:{},hostile:false});
  tick(s);
  expect([glass.broken,crate.hp,s.bolts.length]).toEqual([true,12,0]);
  expect(s.events.filter(e=>e.type==="impact").map(e=>e.target)).toEqual(["pane","pane"]);
  expect(s.events.filter(e=>e.type==="destroy").map(e=>e.target)).toEqual(["pane"]);
  hold(s,9,{x:1});
  expect(s.p.x+s.p.w).toBe(74*U);
});

test("newly disabled field cancels pending damage and a falling span only strikes below itself",()=>{
  const s=blank(), machine=obstacle("cut","motor",78);
  const bridge=obstacle("loft","bridge",150,118,90);
  const crate=obstacle("under","crate",222),off=obstacle("side","crate",240);
  s.objects=[machine,bridge,crate,off];
  s.hazards=[{...box("rail","arc",38,186,30,36),motor:"cut",active:true,offset:0}];
  s.bolts.push({...box("a","pulse",75,202,5,5),vx:130,vy:0,power:40,life:2,next:{}});
  combat(s,idle,0);
  expect([machine.broken,s.hazards[0].disabled,s.p.hp]).toEqual([true,true,100]);
  const drop={attack:hit("bridge"),target:bridge};
  settle(s,[drop,drop]);
  expect([bridge.broken,crate.broken,off.broken]).toEqual([true,true,false]);
  expect(surfaces(s)).not.toContain(bridge);
  expect(s.items.map(a=>a.id)).toEqual(["drop-under"]);
});

test("ground action, air control, duck clearance, landing and dash are independent of aim",()=>{
  const s=blank();
  tick(s,{x:1,ax:-1,held:B.crouch|B.fire});
  expect([s.p.crouch,s.p.h,s.p.vx,s.bolts[0].vx]).toEqual([true,20*U,8,-138]);
  tick(s,{x:1,ax:-1,ay:-1,held:B.fire|B.jump,pressed:B.jump});
  expect(s.events[0].type).toBe("jump");
  expect(s.p.vy).toBe(-128);
  hold(s,5,{x:1,ax:-1,ay:-1,held:B.fire|B.jump});
  expect([s.shots,s.p.grounded,s.p.vx,s.bolts.find(b=>b.id==="pulse2").vx]).toEqual([2,false,46,-98]);
  let landings=0;
  for(let i=0;i<80;i++) {
    tick(s);
    landings+=s.events.filter(e=>e.type==="land").length;
  }
  expect(landings).toBe(1);
  const x=s.p.x;
  hold(s,8,{x:1,held:B.dash,pressed:B.dash});
  expect([s.p.x-x,s.p.dash,s.p.inv]).toEqual([8*94,0,5]);
  tick(s,{x:1,pressed:B.dash});
  expect(s.events.some(e=>e.type==="dash")).toBe(false);
});

test("translated support carries the operator and cannot push through solid cover",()=>{
  const s=blank();
  s.p.y=128*U;
  const skiff={...box("ride","shuttle",0,160,100,12),travel:100*U,homeX:0,homeY:160*U};
  s.machines=[skiff];
  s.objects=[obstacle("bulkhead","barricade",79,114)];
  hold(s,20);
  expect(s.p.x).toBe(58*U);
  hold(s,10);
  expect(s.p.x+s.p.w).toBe(79*U);
  expect(skiff.x).toBe(30*U);
  expect(overlap(s.p,s.objects[0])).toBe(false);
});

test("class recovery survives swaps and each Halo respects target cadence during continuous overlap",()=>{
  const s=blank();
  tick(s,{held:B.fire});
  tick(s,{held:B.fire,pressed:B.swap});
  expect([s.shots,s.p.weapon]).toEqual([1,"comet"]);
  hold(s,5,{held:B.fire});
  expect([s.shots,s.p.cooldown]).toEqual([2,25]);
  tick(s,{held:B.fire,pressed:B.swap});
  hold(s,24,{held:B.fire});
  expect([s.shots,s.p.weapon,s.p.cooldown]).toEqual([3,"halo",31]);
  const t=obstacle("long","panel",120);
  t.w=150*U;
  t.hp=t.maxHp=200;
  s.objects=[t];
  const times=[];
  for (let n=0;n<100;n++) {
    tick(s);
    for(const e of s.events) if (e.type==="fracture"&&e.source==="pulse3") times.push(e.tick);
  }
  expect(times.length).toBeGreaterThan(7);
  expect(times.slice(1).every((t,i)=>t-times[i]===8)).toBe(true);
});

test("powered suit has a single 50 fuel debit, 300 tick life, stronger output and rounded incoming reduction",()=>{
  const s=blank();
  s.p.fuel=100;
  const bolt=id=>({...box(id,"plasma",41,195,6,6),vx:25,vy:0,life:12,power:7,hostile:true});
  s.bolts.push(bolt("orb"));
  tick(s,{held:B.fire|B.boost,pressed:B.boost});
  expect([s.p.hp,s.p.fuel,s.p.boost,s.bolts[0].power]).toEqual([96,50,300,10]);
  hold(s,299,{pressed:B.boost,held:B.boost});
  expect([s.p.boost,s.p.fuel]).toEqual([1,50]);
  s.bolts.push({...bolt("next"),x:s.p.x});
  tick(s);
  expect([s.p.boost,s.p.hp]).toEqual([0,89]);
});

test("boss hull supports landing, shell absorbs simultaneous hits, destruction opens the exit once",()=>{
  const s=blank(), boss=enemy("boss","crusher",100,null,90);
  s.enemies=[boss];
  s.p.x=110*U; s.p.y=boss.y-s.p.h-U;
  hold(s,3);
  expect([s.p.grounded,s.p.y+s.p.h,overlap(s.p,boss)]).toEqual([true,boss.y,false]);
  const salvo=tag=>settle(s,[0,1].map(i=>({attack:hit(tag+i,30),target:boss})));
  salvo("A");
  expect([boss.phase,boss.guard,boss.hp]).toEqual([2,true,60]);
  expect(s.events.filter(a=>a.type==="blocked").length).toBe(1);
  hold(s,30);
  salvo("B");
  expect([boss.phase,boss.guard,boss.hp]).toEqual([3,true,30]);
  hold(s,30);
  salvo("C");
  expect([s.gate.open,s.kills,s.score]).toEqual([true,1,2000]);
  expect(s.events.filter(a=>a.type==="clear")).toHaveLength(1);
});

test("every authored start has disjoint cover, unique IDs, independent shots and traversable core approaches",async()=>{
  for (let level=0;level<6;level++) {
    const map=layout(level,level+1,false);
    const all=[...map.objects,...map.enemies,...map.items,...map.machines,...map.hazards,...map.solids,map.gate];
    expect(new Set(all.map(a=>a.id)).size).toBe(all.length);
    for (let i=0;i<map.objects.length;i++) {
      const a=map.objects[i];
      assert(!map.objects.slice(i+1).some(o=>overlap(o,a)),a.id);
      if (a.kind!=="bridge") assert(!map.enemies.some(e=>overlap(e,a)),a.id);
    }
  }
  const s=create("flow","100"), ids=new Set(), sources=new Set();
  let sequence=0, phases=0;
  for (const i of route("100")) {
    assert.equal(i.held&~(B.fire|B.jump),0);
    step(s,i);
    for (const e of s.events) {
      assert.equal(e.id,++sequence);
      assert.equal(e.tick,s.tick);
      assert(TYPES.includes(e.type));
      if (e.type==="destroy") {
        assert(!ids.has(e.target)); ids.add(e.target);
      }
      if (e.type==="phase") phases++;
      if (e.type==="explosion") {
        assert(!sources.has(e.source)); sources.add(e.source);
      }
    }
    assert(!cover(s).some(o=>overlap(o,s.p)));
    assert(s.p.hp>0 && s.deaths===0);
  }
  expect([sequence,ids.size,phases,s.omitted,s.secrets,s.ended]).toEqual(
    [s.eventCount,s.kills+s.destroyed,12,0,12,"won"]);
  const hash=await digest(s);
  const view=snapshot(s);
  view.p.hp=0;
  view.events.length=0;
  expect(await digest(s)).toBe(hash);
});

test("Practice visits do not reuse IDs, terminal history stops at loss and campaign spends spare lives",()=>{
  const s=create("flow","practice");
  const ids=new Set();
  for (let n=0;n<13;n++) {
    for(const a of s.objects) { assert(!ids.has(a.id)); ids.add(a.id); }
    tick(s,{pressed:B.next});
  }
  expect(s.assists).toBe(13);
  for(const mode of ["campaign","practice","any","survival"]) {
    const q=create("flow",mode);
    for(let n=0;n<3;n++) {q.p.hp=0; tick(q);}
    expect(q.deaths).toBe(mode==="practice"||mode==="campaign"?3:1);
    expect(q.ended).toBe(mode==="practice"?null:"lost");
    if (q.ended) {
      const tickAtEnd=q.tick;
      tick(q,{held:B.fire});
      expect(q.tick).toBe(tickAtEnd);
    }
  }
});
