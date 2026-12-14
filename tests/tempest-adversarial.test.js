import {expect,test} from "bun:test";
import {settle} from "../tempest/combat.js";
import {createDelivery} from "../tempest/events.js";

// Constructed contact histories. No game geometry, cooldown constants,
// reward helpers, ledger fields or event emitters are used by the oracle.
const U=16;
function generator(seed) {
  let x=seed>>>0;
  return n=>{
    x^=x<<13; x^=x>>>17; x^=x<<5;
    return Math.floor((x>>>0)*n/4294967296);
  };
}
function scramble(a,draw) {
  for (let i=a.length-1;i>0;i--) {
    const j=draw(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function fixture(seed,draw) {
  const x=85+draw(70), y=80+draw(60);
  function rect(id,kind,l,t,w,h,hp) {
    return {id,kind,x:l*U,y:t*U,w:w*U,h:h*U,hp};
  }
  const rim=rect("rim","panel",x+57,y-3,7,6,300);
  rim.x+=seed%3-1; // Vary the first Comet distance by a single subunit.
  const objects=[rim,rect("box","crate",x-39,y+3,22,20,12),
    rect("motor","motor",x+55+draw(8),y-25,26,42,36),
    rect("span","bridge",x+10,y-46,56+draw(41),9,12)];
  for (let n=0;n<5;n++)
    objects.push(rect("drum"+n,"barrel",x+n*68+draw(10),y-10+draw(10),20,22,6));
  const materials=["glass","panel","barricade","crate"];
  for (let n=0;n<7;n++) objects.push(rect("sheet"+n,materials[draw(4)],
    x-62+draw(380),y-60+draw(120),10+draw(20),8+draw(43),1+draw(79)));
  for (const a of objects) a.broken=false;
  const anchor=rect("cadence","atlas",x+460,y,35,41,500);
  const enemies=[anchor,rect("sentry","sentry",x+82,y+35,14,22,22),
    rect("wheel","roller",x-39,y-24,17,16,17)];
  for (const a of enemies) a.active=true;
  const hazards=["a","b"].map(id=>({...rect(id,"arc",x+145,y,23,61,0),
    motor:"motor",warning:true,active:true,disabled:false}));
  const s={level:seed%6,tick:0,score:0,destroyed:0,kills:0,hits:0,eventCount:0,omitted:0,
    objects:scramble(objects,draw),enemies:scramble(enemies,draw),items:[],events:[],hazards};
  const shots=Array.from({length:6},(_,i)=>({
    id:"direct"+i,kind:i%2?"halo":"pulse",power:i%2?10:6,next:{}
  }));
  const bursts=[0,1,2].map(i=>({
    ...rect("root"+i,"comet",x+[0,25,150+draw(70)][i]-5,y-5,10,10,0),
    power:33,next:{},detonated:false
  }));
  return {s,shots,bursts,anchor,rim};
}

const radius={comet:57,barrel:82,motor:46,bridge:46};
function admittedGeometry(b,t) {
  if (b.kind==="bridge") {
    const width=Math.min(t.x+t.w,b.x+b.w)-Math.max(t.x,b.x);
    return width>0 && t.y+t.h>b.y+b.h;
  }
  // Distance from centre to the clamped closest point, with inclusive rim.
  const x=b.x+b.w/2,y=b.y+b.h/2;
  const nearX=Math.min(t.x+t.w,Math.max(t.x,x));
  const nearY=Math.min(t.y+t.h,Math.max(t.y,y));
  return Math.hypot(x-nearX,y-nearY)<=U*radius[b.kind];
}

// Maintain a journal of admitted observations and compute eligibility from
// elapsed time since the last one. Blast propagation is by breadth layers.
function oracle(s) {
  const targets=[...s.objects,...s.enemies];
  const actors=new Map(targets.map(a=>[a.id,a]));
  const assets=new Set(s.objects.map(a=>a.id));
  const seen=new Set(), history=new Map();
  const events=[];
  let depth=0, repeats=0;
  function note(type,box,amount=0,source=box.id,target="") {
    events.push([events.length+1,s.tick,s.level,type,source,target,box.kind,amount,
      box.x+box.w/2,box.y+box.h/2]);
  }
  function admit(a,t,generated) {
    if (t.hp===0 || t.active===false) return;
    const pair=a.id+"/"+t.id;
    if (history.has(pair)) {
      if (a.kind!=="halo" || s.tick-history.get(pair)<8) return;
      repeats++;
    }
    history.set(pair,s.tick);
    if (t.guard) { note("blocked",t,0,a.id,t.id); return; }
    const before=t.hp;
    t.hp=Math.max(0,before-a.power);
    const asset=assets.has(t.id);
    note(asset?"fracture":"hit",t,before-t.hp,a.id,t.id);
    if (!asset) s.hits++;
    if (t.hp) return;
    if (asset) {
      t.broken=true;
      s.destroyed++;
      s.score+=50;
      if (t.kind==="crate") {
        s.items.push({id:"drop-"+t.id,kind:s.destroyed%2?"fuel":"med",
          x:t.x+t.w/2-8*U,y:t.y+t.h-16*U});
      }
      for (const h of s.hazards.filter(z=>z.motor===t.id)) {
        h.disabled=true; h.active=h.warning=false; note("activate",h,0,t.id,h.id);
      }
      const power={motor:22,barrel:36,bridge:22}[t.kind];
      if (power) generated.push({...t,id:"burst-"+t.id,power});
    } else {
      s.score+=t.kind==="atlas"?400:100;
      s.kills++;
      note("explosion",t,30);
    }
    note("destroy",t,before-t.hp,a.id,t.id);
  }
  return {s,actors,events,seen,depth:()=>depth,repeats:()=>repeats,
    process(tick,contacts,bursts) {
      s.tick=tick;
      let wave=[...bursts], generated=0, generation=0;
      for (const c of contacts) admit(c.attack,actors.get(c.target.id),wave);
      generated+=wave.length-bursts.length;
      while (wave.length) {
        const children=[];
        for (const b of wave) {
          if (seen.has(b.id)) continue;
          seen.add(b.id);
          note("explosion",b,radius[b.kind]);
          for (const t of targets) if (admittedGeometry(b,t)) admit(b,t,children);
        }
        generation++;
        generated+=children.length;
        wave=children;
      }
      depth=Math.max(depth,generation);
      return generated;
    }
  };
}

const project=e=>[e.id,e.tick,e.level,e.type,e.source,e.target,e.kind,e.amount,e.x,e.y];
const status=s=>[s.hits,s.destroyed,s.kills,s.score,s.items.map(i=>[i.id,i.kind,i.x,i.y]),
  s.objects.map(o=>[o.id,o.hp,o.broken]),s.enemies.map(a=>[a.id,a.hp]),
  s.hazards.map(h=>[h.id,h.disabled,h.warning,h.active])];

// Build expected traces by construction. Observers can combine ticks, omit
// requests permanently, repeat stale prefixes and re-enter with the same ID.
function delivery(seed,variant) {
  const draw=generator((seed+variant*4127)*739);
  const names=["animation","audio","particles","camera"];
  const channel=createDelivery(names);
  const lanes=names.map(name=>({name,period:1+draw(5),pending:[],observed:[],expected:[],attempts:0}));
  let gaps=0;
  function send(lane,rows) {
    lane.attempts+=rows.length;
    channel.accept(lane.name,rows,e=>{
      lane.observed.push(e.id);
      if (draw(9)===0) {
        lane.attempts++;
        channel.accept(lane.name,[e],()=>{ throw Error("duplicate on reentry"); });
      }
    });
  }
  return {
    advance(events,tick,final) {
      for (const lane of lanes) {
        lane.pending.push(...events);
        if (!final && tick%lane.period || !lane.pending.length) continue;
        const rows=lane.pending;
        // Last ID always included, so omitted interior IDs are now stale.
        const kept=rows.filter((e,i)=>lane.name==="audio" || i===rows.length-1 || draw(8)!==0);
        gaps+=rows.length-kept.length;
        lane.expected.push(...kept.map(a=>a.id));
        send(lane,kept.flatMap(e=>draw(4)===0?[e,e]:[e]));
        for (let i=0,n=draw(4);i<n;i++) send(lane,rows.slice(draw(rows.length)));
        send(lane,rows);
        lane.pending=[];
      }
    },
    finish(check,total) {
      let suppressed=0;
      for (const lane of lanes) {
        const stats=channel.stats[lane.name];
        check(Bun.deepEquals(lane.observed,lane.expected,true),"wrong observer order "+lane.name);
        check(stats.last===total && stats.accepted===lane.expected.length,"consumer gap accounting");
        check(stats.suppressed===lane.attempts-lane.expected.length,"lost rejection");
        suppressed+=stats.suppressed;
      }
      return {suppressed,gaps};
    }
  };
}

function trial(seed,variant) {
  const draw=generator(Math.imul(seed,0x9e3779b9));
  const {s,shots,bursts,anchor,rim}=fixture(seed,draw);
  const model=oracle(structuredClone(s)), consumer=delivery(seed,variant);
  const targets=[...s.objects,...s.enemies.filter(a=>a!==anchor)];
  const recorded=[];
  const check=(valid,message)=>{
    if (!valid) throw Error("seed "+seed+" tick "+s.tick+" run "+variant+" · "+message);
  };
  // Submit the same canonical attack tokens on successive ticks, including
  // after retirement. The controller has no access to the model journal.
  for (let tick=1;tick<=25;tick++) {
    s.tick=tick; s.events=[];
    for (const a of s.enemies) {
      const active=a===anchor || draw(5)!==0;
      const guard=a===anchor?(tick===1 && seed%2===0):draw(4)===0;
      for (const actor of [a,model.actors.get(a.id)]) {
        actor.active=active;
        actor.guard=guard;
      }
    }
    const contacts=[];
    const add=(attack,target)=>{
      for (let j=1+draw(4);j>0;j--) contacts.push({attack,target});
    };
    add(shots[0],anchor);
    add(shots[1],anchor);
    for (let i=draw(7);i>0;i--) add(shots[2+draw(4)],targets[draw(targets.length)]);
    scramble(contacts,draw);
    const roots=tick===1?scramble([bursts[0],bursts[0],bursts[1]],draw):
      tick===3?[bursts[2],bursts[1]]:draw(4)===0?[bursts[draw(3)]]:[];
    const generated=model.process(tick,contacts,roots);
    const length=settle(s,contacts,roots);
    check(length===roots.length+generated && length<=roots.length+s.objects.length,"unbounded chain");
    const emitted=s.events.map(project);
    check(Bun.deepEquals(emitted,model.events.slice(recorded.length),true),"event stream diverged");
    check(Bun.deepEquals(status(s),status(model.s),true),"resources, health or destruction diverged");
    check(s.omitted===0 && s.eventCount===model.events.length,"invalid event identity");
    // Re-observe after all mutations. Every contact should already be spent
    // or still ineligible. Duplicate root references consume no extra cause.
    settle(s,contacts,roots);
    check(Bun.deepEquals(s.events.map(project),emitted,true),"repeated settlement");
    check(Bun.deepEquals(status(s),status(model.s),true),"repeated reward");
    recorded.push(...emitted);
    consumer.advance(s.events,tick,tick===25);
  }
  const times=id=>recorded.filter(e=>e[4]===id && e[5]===anchor.id).map(e=>e[1]).join(",");
  check(times("direct0")==="1","reused ordinary hit");
  check(times("direct1")==="1,9,17,25","pulse timing");
  const boundary=recorded.some(e=>e[4]==="root0" && e[5]===rim.id);
  check(boundary===(seed%3!==2),"Comet rim");
  const observers=consumer.finish(check,s.eventCount);
  return {recorded,status:status(s),observers,depth:model.depth(),repeats:model.repeats(),
    charges:model.seen.size,drops:s.items.length,destroyed:s.destroyed};
}

test("1,024 paired histories agree with the journal despite duplicate observations and skipped effects",()=>{
  const stats={events:0,charges:0,destroyed:0,drops:0,pulsesAfterFirst:0,maxDepth:0,suppressed:0,gaps:0};
  for (let seed=1;seed<=1024;seed++) {
    const a=trial(seed,0), b=trial(seed,1);
    if (!Bun.deepEquals(a.recorded,b.recorded,true)||!Bun.deepEquals(a.status,b.status,true))
      throw Error("seed "+seed+" · delivery changed settlement");
    stats.events+=a.recorded.length;
    stats.charges+=a.charges;
    stats.drops+=a.drops;
    stats.destroyed+=a.destroyed;
    stats.pulsesAfterFirst+=a.repeats;
    stats.maxDepth=Math.max(stats.maxDepth,a.depth);
    stats.suppressed+=a.observers.suppressed;
    stats.gaps+=a.observers.gaps;
  }
  if (Bun.env.TEMPEST_STATS==="1") console.log(stats);
  expect(stats.maxDepth).toBeGreaterThanOrEqual(4);
  expect(stats.charges).toBeGreaterThan(3072);
  expect(stats.pulsesAfterFirst).toBeGreaterThan(3072);
  expect(stats.drops).toBeGreaterThanOrEqual(1024);
  expect(stats.suppressed).toBeGreaterThan(stats.events);
  expect(stats.gaps).toBeGreaterThan(0);
},30000);

test("detached copies within a detector batch share one token, retained owners span batches",()=>{
  const asset={id:"crate1",kind:"crate",x:0,y:0,w:64,h:64,broken:false,hp:100};
  const s={tick:1,level:0,objects:[asset],enemies:[],events:[],eventCount:0,hits:0};
  const burst={id:"blast",kind:"comet",x:0,y:0,w:64,h:64,power:33,detonated:false,next:{}};
  const copy=structuredClone(burst);
  settle(s,[],[burst,copy]);
  expect(asset.hp).toBe(67);
  expect(s.events.map(e=>e.type)).toEqual(["explosion","fracture"]);
  // Across batches, keep the original attack object until it retires.
  s.tick++;
  settle(s,[],[burst,copy]);
  expect([asset.hp,s.eventCount]).toEqual([67,2]);

  const target={id:"cadence",kind:"atlas",active:true,x:0,y:0,w:64,h:64,hp:100};
  s.enemies.push(target);
  const beam={id:"beam",kind:"halo",power:10,next:{}};
  const single={id:"single",kind:"pulse",power:6,next:{}};
  for (let tick=4;tick<=20;tick++) {
    s.tick=tick;
    settle(s,[beam,single].flatMap(attack=>[
      {attack,target},{attack:{...attack,next:{}},target},{attack,target}
    ]));
  }
  expect(target.hp).toBe(64);
  expect(s.events.filter(e=>e.type==="hit").map(e=>[e.tick,e.source]))
    .toEqual([[4,"beam"],[4,"single"],[12,"beam"],[20,"beam"]]);

  // One token appeared as a direct contact and as a duplicate burst.
  // Its separately eligible second target still receives the radial hit.
  const both={...burst,id:"mixed",detonated:false,next:{}};
  settle(s,[{attack:structuredClone(both),target}],[both,structuredClone(both)]);
  expect([target.hp,asset.hp]).toEqual([31,34]);
  expect(s.events.filter(e=>e.source==="mixed").map(e=>e.type))
    .toEqual(["hit","explosion","fracture"]);
});
