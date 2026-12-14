import {overlap} from "../platform/sim.js";
import {LEVELS,center,U} from "./levels.js";

export const COST=Object.freeze({stalker:2,sentry:2,spitter:3,mite:1,guard:4,warden:9});
const SIZE={stalker:18,sentry:20,spitter:20,mite:12,guard:26,warden:42};
const HP={stalker:18,sentry:22,spitter:20,mite:9,guard:45,warden:220};
const sum=rows=>rows.reduce((n,b)=>n+b.cost,0);

export function encounter(s,room,kinds,index) {
  const r=s.rooms.find(r=>r.id===room);
  const region={x:r.x+24*U,y:r.y+24*U,w:r.w-48*U,h:r.h-48*U};
  const pads=[[54,47],[346,193],[346,47],[54,193],[130,48],[270,192],[270,48],[130,192]]
    .map(([x,y])=>({x:r.x+x*U,y:r.y+y*U}));
  const prefix=s.cycle?"loop"+s.cycle+"-":"";
  return {id:prefix+"D"+s.level+"-"+room+"-"+index,room,region,pads,kinds,boss:kinds.includes("warden"),
    status:"dormant",budget:0,spent:0,pending:[],reserved:[],settled:0,started:0,warning:48,
    recovery:90,duration:0,cursor:(index+s.level)%pads.length,refusals:0,born:0,next:0};
}

export function setup(s) {
  const spec=LEVELS[s.level];
  s.director={state:"exploration",active:null,since:0,remaining:0,refusals:0,totalCompleted:0,
    recentDamage:0,damage:[],pressure:0,transitions:[],wave:0,lastDuration:0,recovery:0,reason:"Awaiting entry",lastEnd:0};
  s.encounters=s.category==="survival"?[]:
    [...spec.relays,spec.vault].map((room,i)=>encounter(s,room,spec.groups[i].split(" "),i));
}

export function observe(s) {
  const [x,y]=center(s.p);
  s.visibility={x:x-160*U,y:y-90*U,w:320*U,h:180*U};
  const r=s.rooms.find(r=>x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h);
  s.room=r.id; r.visited=true;
}

function transition(s,state,remaining=0) {
  const d=s.director;
  d.state=state; d.since=s.localTick; d.remaining=remaining;
  d.transitions.push(s.tick+" "+state+" "+(d.active??""));
  if (d.transitions.length>7) d.transitions.shift();
}

// Ordered sources of pressure, sampled once at activation. Adaptation changes
// only published scheduling parameters and a single ordinary threat slot.
function activate(s,e) {
  const d=s.director, adaptive=s.profile==="adaptive";
  const stock=s.items.some(i=>i.kind==="med"&&!i.taken);
  const [low,scarce,hurt,long,rested]=[s.p.hp<=45,s.p.ammo<5,d.recentDamage>=15,
    d.lastDuration>510,s.localTick-d.lastEnd>=210];
  d.pressure=2*Number(low)+Number(scarce)+Number(hurt)+Number(long)+Number(!stock);
  const relief=adaptive && d.pressure>=2;
  const surge=adaptive && !d.pressure && rested && s.p.hp>=80 && s.level+d.totalCompleted>=1;
  const kinds=e.kinds.slice();
  if (relief && kinds.length>2) {
    const i=kinds.findLastIndex(kind=>kind!=="warden");
    if (i>=0) kinds.splice(i,1);
  }
  if (surge) kinds.push("mite");
  d.reason=relief?"Relief · one fewer slot, longer warning":
    surge?"Surge · one extra mite":adaptive?"Steady · base schedule":"Authored · base schedule";
  e.warning=relief?66:48;
  e.recovery=relief?128:84;
  e.pending=kinds.map((kind,i)=>({id:e.id+"."+i,kind,cost:COST[kind]}));
  e.budget=sum(e.pending); e.status="warning"; e.started=s.localTick; e.next=s.localTick;
  d.active=e.id;
  transition(s,"anticipation",e.warning);
}

export function safe(s,e,b,ignoreId=null) {
  const r=e.region;
  if (b.x<r.x || b.y<r.y || b.x+b.w>r.x+r.w || b.y+b.h>r.y+r.h) return false;
  const [x,y]=center(b), [px,py]=center(s.p);
  if ((x-px)**2+(y-py)**2<(80*U)**2 || overlap(b,s.p)) return false;
  const touches=a=>overlap(a,b);
  return !s.safeZones.some(touches) && !s.walls.some(touches) && !s.doors.some(touches) &&
    !s.props.some(touches) && !s.hazards.some(touches) && !s.enemies.some(touches) &&
    !e.reserved.some(a=>a.id!==ignoreId && touches(a));
}

function refuse(s,e) {
  s.director.refusals++; e.refusals++;
}

function reserve(s,e) {
  const token=e.pending[0];
  if (!token) return false;
  const size=SIZE[token.kind]*U;
  for (let n=0;n<e.pads.length;n++) {
    const pad=e.pads[e.cursor];
    e.cursor=(e.cursor+1)%e.pads.length;
    const b={...token,x:pad.x-size/2,y:pad.y-size/2,w:size,h:size};
    if (!safe(s,e,b)) { refuse(s,e); continue; }
    e.pending.shift();
    e.reserved.push({...b,reservedAt:s.localTick,due:s.localTick+e.warning});
    s.events.push("warning"); return true;
  }
  return false;
}

function admit(s,e) {
  for (const b of [...e.reserved]) {
    if (s.localTick<b.due) continue;
    const allowed=safe(s,e,b,b.id);
    e.reserved.splice(e.reserved.indexOf(b),1);
    if (!allowed) {
      refuse(s,e);
      e.pending.unshift({id:b.id,kind:b.kind,cost:b.cost});
      e.next=s.localTick;
      continue;
    }
    const hp=HP[b.kind];
    s.enemies.push({...b,encounter:e.id,born:s.localTick,hp,maxHp:hp,phase:1,flash:0,
      windup:0,ax:0,ay:1,cooldown:32,patrol:1,vx:0,vy:0});
    e.born++;
    s.events.push(b.kind==="warden"?"boss":"spawn");
  }
}

export function account(s,e) {
  const active=sum(s.enemies.filter(a=>a.encounter===e.id));
  const reserved=sum(e.reserved), pending=sum(e.pending);
  return {active,reserved,pending,total:active+reserved+pending};
}

export function killed(s,a) {
  const e=s.encounters.find(e=>e.id===a.encounter);
  e.spent+=a.cost;
}

function nextWave(s) {
  const d=s.director, n=++d.wave;
  const kinds=LEVELS[(n-1)%6].groups[n%3].split(" ");
  if (n%5===0 && !kinds.includes("warden")) kinds.push("warden");
  // Keep only the latest generation. The monotonic wave number namespaces
  // tokens even after old encounter details fall out of the rolling log.
  s.encounters=[encounter(s,"E",kinds,n)];
}

export function schedule(s) {
  const d=s.director;
  d.damage=d.damage.filter(hit=>s.localTick-hit.tick<240);
  d.recentDamage=d.damage.reduce((n,hit)=>n+hit.amount,0);
  if (d.state==="resolution" || d.state==="recovery") {
    if (--d.remaining>0) return;
    if (d.state==="resolution") {
      d.active=null; transition(s,"recovery",d.recovery); return;
    }
    transition(s,"exploration");
  }
  if (d.state==="exploration") {
    if (s.category==="survival") nextWave(s);
    const e=s.encounters.find(e=>e.room===s.room && e.status==="dormant");
    if (!e) return;
    const [x,y]=center(s.rooms.find(r=>r.id===s.room));
    if (s.category!=="survival" && !overlap(s.visibility,{x,y,w:1,h:1})) return;
    activate(s,e);
  }
  const e=s.encounters.find(e=>e.id===d.active);
  if (account(s,e).total+e.spent!==e.budget) throw Error("threat budget mismatch");
  admit(s,e);
  if (s.localTick>=e.next && e.pending.length) {
    const limit=e.born===0?2:3;
    while (s.enemies.length+e.reserved.length<limit && reserve(s,e)) {
      if (e.born) break;
    }
    e.next=s.localTick+36;
  }
  if (e.born && e.status==="warning") {
    e.status="active"; transition(s,"engagement");
  } else if (e.status==="warning") {
    d.remaining=e.reserved.length?Math.min(...e.reserved.map(b=>b.due-s.localTick)):e.next-s.localTick;
  } else if (d.state==="engagement" && e.born>=3) transition(s,"escalation");
  e.duration=s.localTick-e.started;
}

// Only the active generation can settle. Remove its lingering attack fields
// before admitting the recovery interval or opening the exits.
export function resolve(s) {
  const d=s.director,e=s.encounters.find(e=>e.id===d.active);
  if (!e || e.status!=="active" || account(s,e).total) return;
  if (e.spent!==e.budget || e.settled) throw Error("invalid encounter settlement");
  e.settled++; e.status="complete"; d.totalCompleted++;
  d.lastDuration=e.duration; d.lastEnd=s.localTick; d.recovery=e.recovery;
  s.bolts=s.bolts.filter(b=>!b.hostile);
  s.events.push("clear");
  transition(s,"resolution",24);
}
