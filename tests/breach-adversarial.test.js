import {test, expect} from "bun:test";
import {layout} from "../breach/levels.js";
import {setup, observe, schedule, killed, resolve} from "../breach/director.js";

// Director-only experiments. Constructed room entry, occupancy and retirements
// let us move a blocker in exactly on expiry. Campaign evidence lives elsewhere.
// Do not import the scheduler's cost table, account(), safe() or geometry helpers.
const prices={mite:1,stalker:2,sentry:2,spitter:3,guard:4,warden:9};
const health={mite:9,stalker:18,sentry:22,spitter:20,guard:45,warden:220};
const widths={mite:12,stalker:18,sentry:20,spitter:20,guard:26,warden:42};
const spans=(a,b)=>Math.max(a.x,b.x)<Math.min(a.x+a.w,b.x+b.w) &&
  Math.max(a.y,b.y)<Math.min(a.y+a.h,b.y+b.h);
const cx=b=>b.x+b.w/2, cy=b=>b.y+b.h/2;
const place=(b,x,y)=>{ b.x=x-b.w/2; b.y=y-b.h/2; };
const U=16;
function check(condition,reason) {
  if (!condition) throw Error(reason);
}
function spatial(s,room,e,b) {
  const inset=24*U;
  check(b.w===b.h && b.w===widths[b.kind]*U,"resized actor");
  check(b.x>=room.x+inset && b.y>=room.y+inset &&
    b.x+b.w<=room.x+room.w-inset && b.y+b.h<=room.y+room.h-inset,"outside region");
  check(Math.hypot(cx(s.p)-cx(b),cy(s.p)-cy(b))>=80*U,"player exclusion radius");
  check(!spans(s.p,b),"player overlap");
  for (const boxes of [s.walls,s.doors,s.props,s.hazards,s.safeZones,s.enemies,e.reserved]) {
    for (const o of boxes) if (o!==b) check(!spans(o,b),"overlap with "+o.id);
  }
}

// The activation oracle receives the generated conditions before observing
// any scheduler decisions. Low stock, recent damage and recovery use both sides
// of each boundary. A delayed warm start allows the surge branch to be tested.
function trial(seed) {
  let rnd=Math.imul(seed,0x9e3779b9)>>>0;
  const draw=n=>{
    rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;
    return Math.floor(n*rnd/4294967296);
  };
  const level=(seed>>1)%6, profile=seed%2?"adaptive":"authored";
  const s={...layout(level),level,profile,category:"campaign",enemies:[],bolts:[],events:[]};
  setup(s);
  // Stratify the room selection. Adjacent LCG seeds sampled directly on
  // their first draw reached only 12 of the 18 authored rooms.
  const e=s.encounters[Math.floor(seed/12)%3], room=s.rooms.find(r=>r.id===e.room), d=s.director;
  const scarred=draw(4)===0, scarce=draw(3)===0, long=draw(4)===0, depleted=draw(5)===0;
  const hp=[45,46,79,80,100][draw(5)], rested=draw(2)===0;
  const entry=rested?450:449;
  s.p={...s.spawn,hp,ammo:scarce?4:5};
  d.lastDuration=long?511:510;
  d.lastEnd=240;
  d.damage=[{tick:entry-(scarred?239:240),amount:15}];
  if (depleted) for (const a of s.items) if (a.kind==="med") a.taken=true;
  const pressure=(hp<=45?2:0)+scarred+scarce+long+depleted;
  const relief=profile==="adaptive" && pressure>=2;
  const surge=profile==="adaptive" && pressure===0 && rested && hp>=80 && level>0;
  const kinds=[...e.kinds];
  if (relief) {
    let i=kinds.length-1;
    while (kinds[i]==="warden") i--;
    kinds.splice(i,1);
  }
  if (surge) kinds.push("mite");
  const budget=kinds.reduce((n,k)=>n+prices[k],0);
  const warning=relief?66:48, recovery=relief?128:84;
  const history=[], claims=new Map(), born=new Set(), retired=new Set();
  let spent=0, stalled=0, finished=0, interference=false;
  const baseZones=s.safeZones.length;
  for (let t=0;t<1000;t++) {
    try {
      s.tick=s.localTick=entry+t;
      s.events=[];
      s.safeZones.length=baseZones;
      place(s.p,cx(room)+(t?draw(289)-144:0)*U,cy(room)+(t?draw(149)-74:0)*U);
      // Some trials start with no legal pad. Later make a single due claim
      // unsafe, or straddle the exact 80 pixel threshold by a single subunit.
      if (seed%16===0 && t<37) s.safeZones.push(room);
      const due=e.reserved.filter(b=>b.due===s.localTick);
      let refused=null, edge=null;
      if (due.length && !interference) {
        interference=true;
        const b=due[0], how=(seed>>2)%8;
        if (how<3) {
          const dx=(cx(room)>cx(b)?1:-1)*(80*U+how-1);
          place(s.p,cx(b)+dx,cy(b));
          if (how===0) refused=b.id;
          else edge=b.id;
        } else {
          s.safeZones.push({...b,id:"new exclusion"});
          refused=b.id;
        }
      }
      observe(s);
      schedule(s);
      check(d.pressure===pressure && e.warning===warning && e.recovery===recovery,"pressure schedule");
      check(e.budget===budget,"changed composition budget");
      if (refused) {
        check(!s.enemies.some(a=>a.id===refused),"admitted blocked reservation");
        stalled++;
      }
      if (edge) check(s.enemies.some(a=>a.id===edge),"rejected legal distance boundary");
      for (const a of s.enemies) if (a.born===s.localTick) {
        const q=claims.get(a.id);
        check(q && q.due===s.localTick && q.x===a.x && q.y===a.y,"missing or altered reservation");
        check(!born.has(a.id) && a.encounter===e.id,"duplicate birth or wrong generation");
        check(a.hp===health[a.kind] && a.maxHp===a.hp,"health adaptation");
        spatial(s,room,e,a);
        born.add(a.id);
      }
      const next=new Map();
      for (const b of e.reserved) {
        check(b.due===b.reservedAt+warning && b.due>s.localTick,"warning window");
        const q=claims.get(b.id);
        if (q && q.due>s.localTick) {
          check(q.due===b.due && q.x===b.x && q.y===b.y,"reservation moved during warning");
        } else {
          check(b.reservedAt===s.localTick,"backdated warning");
          spatial(s,room,e,b);
        }
        next.set(b.id,{due:b.due,x:b.x,y:b.y});
      }
      for (const [id,q] of claims) check(q.due===s.localTick || next.has(id),"vanished warning");
      claims.clear();
      for (const [id,q] of next) claims.set(id,q);
      const live=[...e.pending,...e.reserved,...s.enemies];
      const ids=new Set();
      let total=0;
      for (const a of live) {
        check(!retired.has(a.id) && !ids.has(a.id),"duplicate claim");
        ids.add(a.id);
        const slot=kinds.findIndex((_,i)=>a.id===e.id+"."+i);
        check(kinds[slot]===a.kind && a.cost===prices[a.kind],"slot identity or weight");
        total+=prices[a.kind];
      }
      check(total<=budget && total+spent===budget && spent===e.spent,"threat accounting");
      check(s.enemies.length+e.reserved.length<=3,"simultaneous pressure cap");
      // Isolate retirement from combat. Several can retire together.
      s.enemies=s.enemies.filter(a=>{
        if (a.born+6+draw(72)>s.localTick) return true;
        killed(s,a);
        retired.add(a.id);
        spent+=prices[a.kind];
        return false;
      });
      resolve(s);
      resolve(s);
      check(e.spent===spent,"retirement cost");
      if (spent===budget && !finished) finished=s.localTick;
      check(e.settled===Number(!!finished) && d.totalCompleted===e.settled,"premature or duplicate settlement");
      check(s.events.filter(v=>v==="clear").length===Number(s.localTick===finished),"clear count");
      if (s.events.length || d.since===s.localTick) history.push([t,d.state,d.refusals,
        [...s.events],e.reserved.map(b=>[b.id,b.x,b.y,b.due]),s.enemies.map(a=>a.id)]);
      if (finished) {
        const elapsed=s.localTick-finished;
        const state=elapsed<24?"resolution":elapsed<24+recovery?"recovery":"exploration";
        check(d.state===state && e.status==="complete","recovery boundary");
        if (elapsed===24+recovery+5) {
          check(born.size===kinds.length && retired.size===born.size,"unsettled identities");
          return {s,history,stalled,relief,surge};
        }
      }
    } catch (error) {
      throw Error("BREACH seed "+seed+" at tick "+s.localTick+" · "+error.message,{cause:error});
    }
  }
  throw Error("BREACH seed "+seed+" failed to settle after blockers cleared");
}

test("1,024 paired director trials bound threats, recheck spawns and settle once",()=>{
  let relief=0, surge=0, blocked=0, refused=0, admitted=0;
  const rooms=new Set();
  for (let seed=1;seed<=1024;seed++) {
    const a=trial(seed), b=trial(seed);
    check(Bun.deepEquals(a,b,true),"nondeterministic trial "+seed);
    relief+=a.relief;
    surge+=a.surge;
    blocked+=a.stalled;
    refused+=a.s.director.refusals;
    const completed=a.s.encounters.find(e=>e.settled);
    rooms.add(a.s.profile+"-"+completed.id);
    admitted+=completed.born;
  }
  expect(rooms.size).toBe(36);
  expect(relief).toBeGreaterThan(0);
  expect(surge).toBeGreaterThan(0);
  expect(blocked).toBeGreaterThan(0);
  expect(refused).toBeGreaterThan(blocked);
  if (Bun.env.BREACH_STATS==="1") console.log({relief,surge,blocked,refused,admitted});
},30000);

test("seed 34 regression · a stationary player cannot deny every final Warden pad",()=>{
  const s={...layout(5),level:5,category:"campaign"};
  setup(s);
  const e=s.encounters.find(a=>a.boss);
  const room=s.rooms.find(r=>r.id===e.room);
  // Two legal centres at least two exclusion radii apart suffice by the
  // triangle inequality. This checks static clearance before retiring cover.
  const legal=e.pads.filter(({x,y})=>{
    const box={x:x-21*U,y:y-21*U,w:42*U,h:42*U};
    return x>=room.x+45*U && y>=room.y+45*U &&
      x<=room.x+room.w-45*U && y<=room.y+room.h-45*U &&
      ![...s.walls,...s.doors,...s.safeZones,...s.props,...s.hazards].some(o=>spans(o,box));
  });
  expect(legal.some(a=>legal.some(b=>Math.hypot(a.x-b.x,a.y-b.y)>=160*U))).toBe(true);
});

test("survival allocates fresh identities when the previous wave falls out of the log",()=>{
  const s={...layout(0,true),level:0,profile:"adaptive",category:"survival",enemies:[],bolts:[]};
  s.p={...s.spawn,hp:100,ammo:12};
  setup(s);
  const ids=new Set(), clears=new Set(), bosses=new Set();
  for (let t=1;t<=10000 && clears.size<12;t++) {
    s.tick=s.localTick=t;
    s.events=[];
    observe(s);
    schedule(s);
    const e=s.encounters[0];
    for (const a of s.enemies) {
      check(!ids.has(a.id) && a.encounter===e.id,"reused survival identity");
      if (a.kind==="warden") bosses.add(s.director.wave);
      ids.add(a.id);
      killed(s,a);
    }
    s.enemies.length=0;
    resolve(s);
    resolve(s);
    if (s.events.includes("clear")) {
      check(!clears.has(e.id),"repeated survival clearance");
      clears.add(e.id);
    }
    check(s.director.totalCompleted===clears.size,"wave count diverged");
  }
  expect(clears.size).toBe(12);
  expect(bosses.has(5) && bosses.has(10)).toBe(true);
});
