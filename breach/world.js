import {overlap,sweep} from "../platform/sim.js";
import {stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {B,LEVELS,U,center,layout} from "./levels.js";
import {observe,setup} from "./director.js";

export const blockers=s=>[...s.walls,...s.props,...s.doors.filter(d=>!d.open)];
export function distance(a,b) {
  const [x,y]=center(a), [u,v]=center(b);
  return (x-u)**2+(y-v)**2;
}
export function move(a,vx,vy,walls) {
  a.vx=sweep(a,vx,"x",walls); a.x+=a.vx;
  a.vy=sweep(a,vy,"y",walls); a.y+=a.vy;
}
export function walk(s,i,press) {
  const p=s.p;
  if (p.inv) p.inv--;
  if (p.dashCD) p.dashCD--;
  if (press&B.dash && !p.dashCD && (i.x||i.y)) {
    p.dash=8; p.dashCD=90; p.dx=i.x; p.dy=i.y; p.inv=Math.max(p.inv,12);
    s.events.push("dash");
  }
  const x=p.dash?p.dx:i.x, y=p.dash?p.dy:i.y;
  const speed=(x&&y?34:48)*(p.dash?2:1);
  const v=stepBody2D({},{x,y:-y},{profile:"shmup",motor:{speed}});
  move(p,v.vx,-v.vy,blockers(s));
  if (p.dash) p.dash--;
  observe(s);
}

const account=kind=>({cell:"cells",ammo:"ammo"})[kind];
function stock(s,transaction) {
  for (const i of s.items) {
    const key=account(i.kind);
    if (key && !i.taken) s.ledger[key][transaction]+=i.amount;
  }
}

export function load(s,n) {
  if (s.items) stock(s,"discarded");
  const {spawn,...map}=layout(n,s.category==="survival",s.cycle);
  Object.assign(s,map,{level:n,localTick:0,enemies:[],bolts:[],relayCount:0,message:"",notice:0});
  Object.assign(s.p,spawn,{card:false,vx:0,vy:0,ax:1,ay:0,inv:0,dash:0,dashCD:0});
  stock(s,"generated");
  setup(s); observe(s); gates(s);
}

export function gates(s) {
  const active=s.encounters.find(e=>e.id===s.director.active && !e.settled);
  const taskLock=s.level!==5 && s.items.some(a=>a.kind==="task"&&!a.taken);
  for (const d of s.doors) {
    d.lock=active && (d.a===active.room || d.b===active.room)?"combat":
      d.vault && !s.p.card?"card":d.vault && (s.relayCount<2||taskLock)?"relay":"";
    if (d.open!==!d.lock) { d.open=!d.lock; d.changed=s.localTick; }
  }
  s.exit.open=s.category!=="survival" && s.p.card && s.relayCount===2 && s.encounters.every(e=>e.settled===1);
}

export function notify(s,message,duration=150) {
  s.message=message; s.notice=duration;
}

function take(s,i) {
  if (i.taken) return;
  const p=s.p;
  switch(i.kind) {
    case "med":
      if (p.hp===p.maxHp) return;
      p.hp=Math.min(p.maxHp,p.hp+i.amount); break;
    case "ammo": case "cell": {
      const key=account(i.kind);
      if (p[key]+i.amount>(key==="ammo"?48:3)) return;
      p[key]+=i.amount; break;
    }
    case "card": p.card=true; notify(s,"Access card acquired"); break;
    case "shield":
      if (p.shield) return;
      p.shield=30; break;
    case "log":
      s.secrets++; s.score+=500; notify(s,i.text,260); s.events.push("log"); break;
    default: return;
  }
  i.taken=true;
  s.events.push("pickup");
}

function nearby(s) {
  return s.items.find(i=>!i.taken && (["relay","bench","repair"].includes(i.kind) ||
    i.kind==="task" && i.label!=="NEST") &&
    i.room===s.room && distance(s.p,i)<=(32*U)**2);
}
function cost(s,i) {
  if (i.kind==="task") return i.enabled?"":"Waiting for signal";
  if (i.kind==="relay") return s.encounters.some(e=>e.room===i.room && e.settled)?"":"Clear this chamber";
  if (i.kind==="repair" && s.p.hp===100) return "Suit intact";
  if (i.kind==="bench" && s.p.upgrade) return "Already upgraded";
  return s.p.cells?"":"Needs one cell";
}

// The two air scrubbers require uninterrupted operation. The grid and
// archive instead pass a single permission to the next terminal.
function completeTask(s,i) {
  i.taken=true;
  s.score+=150;
  s.events.push("use");
  if (s.level===1) {
    const room=i.room==="G"?"B":"F";
    s.hazards=s.hazards.filter(a=>a.room!==room);
    notify(s,"Air clean · discharge isolated in "+room);
  } else if (s.level===5) {
    const boss=s.enemies.find(a=>a.kind==="warden");
    boss.protected=false;
    notify(s,i.label+" coil disconnected");
  } else {
    const next=s.items.find(a=>a.kind==="task"&&!a.taken);
    if (next) next.enabled=true;
    if (s.level===2 && !next) s.hazards=[];
    notify(s,s.level===2?(next?"Fuse recovered":"Grid stable"):next?"Next register · "+next.label:"Clock restored");
  }
}

export function interact(s,press,held=0) {
  for (const i of s.items) if (!i.taken && overlap(s.p,i)) take(s,i);
  const i=nearby(s);
  for (const vent of s.items) if (vent.label==="VENT" && !vent.taken) {
    vent.hold=i===vent && held&B.use?vent.hold+1:0;
    if (vent.hold===45) completeTask(s,vent);
  }
  if (!i || !(press&B.use) || i.label==="VENT") return;
  const reason=cost(s,i);
  if (reason) { notify(s,reason,70); s.events.push("deny"); return; }
  if (i.kind==="task") { completeTask(s,i); return; }
  if (i.kind==="relay") {
    s.relayCount++; s.score+=200; notify(s,"Relay online · "+s.relayCount+"/2");
  } else {
    s.p.cells--; s.ledger.cells.spent++;
    if (i.kind==="bench") { s.p.upgrade=true; notify(s,"Pulse amplifier installed"); }
    else { s.p.hp=Math.min(100,s.p.hp+45); notify(s,"Suit repaired"); }
  }
  i.taken=true; s.events.push("use");
}

export function guidance(s) {
  const i=nearby(s), d=s.director;
  const action=i?.label==="VENT"?"Hold · Purging "+Math.floor(i.hold*100/45)+"%":"Operate "+i?.label;
  const prompt=s.exit.open&&overlap(s.p,s.exit)?"Leave deck":
    i?(cost(s,i)||({relay:"Restart relay",bench:"Amplify Spark · 1 cell",repair:"Repair suit · 1 cell",task:action})[i.kind]):"";
  const active=s.encounters.find(e=>e.id===d.active&&!e.settled);
  const task=s.items.find(a=>a.enabled&&!a.taken);
  const relays=s.items.filter(a=>a.kind==="relay"&&!a.taken).sort((a,b)=>distance(s.p,a)-distance(s.p,b));
  const goal=task || relays[0] || (!s.p.card && s.items.find(a=>a.kind==="card")) || s.exit;
  const name=s.rooms.find(r=>r.id===goal.room)?.name;
  let objective;
  if (s.category==="survival") objective="Survive the next breach · Wave "+d.wave;
  else if (task && s.level===5) objective="Shield up · Disconnect "+task.label+" on the "+(task.label==="DAWN"?"left":"right")+".";
  else if (active) objective=active.boss?"Break the Warden's lockdown.":"Clear the lockdown · Watch the warning rings.";
  else if (s.exit.open) objective="Operate the airlock or search for more recordings.";
  else if (s.encounters.some(e=>e.room===s.room && !e.settled) && d.state!=="exploration")
    objective="Recovery · Hold the room for the next signal.";
  else if (task) {
    const direction=["","Purge both vents · Hold Use",task.label==="FUSE"?"Recover the fuse":"Install the fuse",
      "Fire on the three nests","Set station clock · "+task.label][s.level];
    objective=direction+" · "+name+" ("+task.room+")";
  }
  else if (goal.kind==="relay") objective="Restart two relays in either order · "+name+" ("+goal.room+")";
  else if (goal.kind==="card") objective="Find the access card · "+name+" ("+goal.room+")";
  else objective="Reach "+LEVELS[s.level].rooms[goal.room.charCodeAt(0)-65]+" ("+goal.room+") for final clearance.";
  return {objective,prompt,target:(active&&!(s.level===5&&task))||s.category==="survival"?null:goal.id};
}
