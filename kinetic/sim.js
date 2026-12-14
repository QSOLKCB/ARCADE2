import {overlap} from "../platform/sim.js";
import {B,U,LEVELS,rooms,build} from "./levels.js";
import {contacts,advanceBodies,repair,bodies} from "./physics.js";
import {balances,canDrop,nearby,note,operate,settle} from "./machines.js";

export {B,U};
export const RULES="a2-005-v1", DT=1/60, LIMIT=108000;
export function validInput(i) {
  return !!i && Number.isInteger(i.x) && Math.abs(i.x)<=1 &&
    [i.held,i.pressed].every(v=>Number.isInteger(v) && v>=0 && v<=127);
}

export function create(profile="operator",category="campaign") {
  if (profile!=="operator" || !["practice","campaign","challenge","any","100"].includes(category))
    throw Error("invalid KINETIC identity");
  const s={rules:RULES,profile,category,tick:0,previous:0,commands:"",ended:null,events:[],transitions:[],
    resets:0,rewinds:0,assists:0,deaths:0,transfers:0,checkpoints:0,corrections:0,
    secrets:0,score:0,completedPrints:0};
  load(s,0);
  return s;
}

export function load(s,n) {
  Object.assign(s,build(n,s.category),{history:[],checkpoint:null,secrets:s.completedPrints});
  contacts(s);
  settle(s,true);
  contacts(s);
  note(s,rooms(s.category)[n].name);
}

// Snapshot a room without the monotonic command clock, counters or history.
// An immutable checkpoint can be shared by all rewinds until replaced.
function capture(s) {
  const {p,crates,cells,machines,solids,localTick,momentum,pushing,blueprint,secrets}=s;
  return structuredClone({p,crates,cells,machines,solids,localTick,momentum,pushing,blueprint,secrets});
}
function mark(s,m) {
  m.on=true;
  s.checkpoint=capture(s); s.checkpoints++;
  s.events.push("checkpoint"); note(s,"relay saved");
}
function recover(s,local) {
  if (local && s.checkpoint) {
    Object.assign(s,structuredClone(s.checkpoint));
    s.history=[];
  } else load(s,s.level);
  note(s,local && s.checkpoint?"relay restored":"room restored");
}
function fail(s) {
  s.events.push("death"); s.deaths++;
  if (s.category==="any" || s.category==="100") s.ended="lost";
  else recover(s,true);
}

export function step(s,i) {
  if (!validInput(i)) throw Error("invalid KINETIC frame");
  if (s.ended) return;
  s.events=[]; s.tick++;
  // Bind even neutralized presses, rejected commands and rewound inputs.
  s.commands+=String.fromCharCode(i.x+1,i.held,i.pressed);
  const press=i.pressed & ~s.previous;
  s.previous=i.held;
  simulate(s,i,press);
  s.score=s.secrets*500+(s.level+Number(s.ended==="won"))*1000;
  if (!s.ended && s.tick===LIMIT) s.ended="limit";
}

function simulate(s,i,press) {
  const practice=s.category==="practice", campaign=s.category==="campaign";
  if ((i.held|i.pressed)&(B.next|B.reset|B.rewind)) s.assists++;
  if (practice && (press&B.next)) {
    s.completedPrints=0;
    load(s,(s.level+1)%LEVELS.length);
    return;
  }
  if ((practice || campaign || s.category==="challenge") && (press&B.reset)) {
    s.resets++; recover(s,false); s.events.push("reset"); return;
  }
  if (practice) {
    if ((i.held|press)&B.rewind) {
      if (s.history.length) {
        Object.assign(s,s.history.pop());
        s.rewinds++; s.events.push("rewind"); note(s,"rewind");
      }
      return;
    }
    if (s.history.length>=180) s.history.shift();
    s.history.push({...capture(s),checkpoint:s.checkpoint});
  }
  s.localTick++;
  if (!repair(s)) { fail(s); return; }
  contacts(s);
  const relay=operate(s,press);
  if (relay?.on) {
    s.resets++; recover(s,true); s.events.push("reset"); return;
  }
  settle(s);
  advanceBodies(s,i,press);
  if (bodies(s).some(a=>a.y>=270*U) ||
      s.machines.some(m=>m.on && (m.kind==="rotor" || m.kind==="arc") && overlap(s.p,m))) {
    fail(s); return;
  }
  if (!s.blueprint.taken && overlap(s.p,s.blueprint)) {
    s.blueprint.taken=true; s.secrets++; s.events.push("secret"); note(s,"blueprint acquired");
  }
  const station=s.machines.find(m=>m.kind==="station");
  if (station && !station.on && s.p.grounded &&
      (relay || (campaign && overlap(station,s.p)))) mark(s,station);
  if (overlap(s.p,s.exit)) {
    s.events.push("clear");
    s.completedPrints=s.secrets;
    if (s.level===rooms(s.category).length-1) s.ended="won";
    else load(s,s.level+1);
  }
}

export function snapshot(s) {
  const {commands,history,checkpoint,...view}=s;
  const hand=s.cells.some(c=>c.owner==="hand");
  const on=id=>s.machines.some(m=>m.id===id && m.on);
  const objective=rooms(s.category)[s.level].hint({on,hand,x:s.p.x/U,broken:s.solids.some(a=>a.broken)});
  return structuredClone({...view,objective,canDrop:canDrop(s),prompt:nearby(s)?.prompt??"",balance:balances(s),historyDepth:history.length});
}

export async function digest(s) {
  const bytes=new TextEncoder().encode(JSON.stringify(s));
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
}
