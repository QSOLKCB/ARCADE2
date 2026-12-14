import {overlap} from "../platform/sim.js";
import {bodies,drive,obstacles,surface} from "./physics.js";
import {B,U} from "./levels.js";

export function note(s,text) {
  s.transitions.push(s.tick+" · "+text);
  if (s.transitions.length>6) s.transitions.shift();
}

function set(s,m,on) {
  if (on===m.on) return;
  m.on=on;
  note(s,m.id+(on?" on":" off"));
  if (s.localTick && (m.kind==="gate" || m.kind==="door")) s.events.push("power");
}

export function balances(s) {
  const b={world:0,hand:0,sockets:0,total:0};
  for (const {owner,charge} of s.cells) {
    b[owner==="hand"||owner==="world"?owner:"sockets"]+=charge;
    b.total+=charge;
  }
  return b;
}

export function canDrop(s) {
  // Loose cells are static pickups. A mobile base could strand one in midair
  // and a retractable door could later close around it.
  return s.p.grounded && s.solids.some(b=>b.id===s.p.support && !b.broken) &&
    !s.machines.some(m=>(m.kind==="door" || m.kind==="gate") && overlap(s.p,m));
}

export function nearby(s) {
  const {p}=s;
  const hand=s.cells.find(c=>c.owner==="hand");
  let best=null, distance=Infinity;
  for (const m of [...s.cells,...s.machines]) {
    const dx=m.x+m.w/2-p.x-p.w/2, dy=m.y+m.h/2-p.y-p.h/2;
    if (Math.abs(dx)>26*U || Math.abs(dy)>28*U || dx*dx+dy*dy>=distance) continue;
    let prompt,cell,owner;
    if (m.kind==="cell" && !hand && m.owner==="world") {
      prompt="Pick up cell"; cell=m; owner="hand";
    } else if (m.kind==="socket") {
      const fitted=s.cells.find(c=>c.owner===m.id);
      if (!!hand===!!fitted) continue;
      cell=hand || fitted; owner=hand?m.id:"hand";
      prompt=hand?"Install cell":"Retrieve cell";
    } else if (m.kind==="switch") prompt=m.on?"Reverse lever":"Pull lever";
    else if (m.kind==="station" && (s.category==="practice" || s.category==="campaign"))
      prompt=m.on?"Restore local puzzle":"Save checkpoint";
    else continue;
    const ray={x:Math.min(p.x+p.w/2,m.x+m.w/2),y:Math.min(p.y+p.h/2,m.y+m.h/2),
      w:Math.abs(dx)+1,h:Math.abs(dy)+1};
    if (obstacles(s).some(b=>!b.oneWay && overlap(ray,b))) continue;
    best={m,prompt,cell,owner}; distance=dx*dx+dy*dy;
  }
  return best;
}

// One command, one destination. Custody is a single discriminant on the
// token. A socket's lamp is derived from that assignment during sampling.
export function operate(s,press) {
  let cell,owner;
  if (press&B.drop) {
    cell=s.cells.find(c=>c.owner==="hand");
    if (!cell || !canDrop(s)) return;
    owner="world"; cell.x=s.p.x; cell.y=s.p.y+s.p.h-cell.h;
  } else if (press&B.use) {
    const action=nearby(s);
    if (!action) return;
    const {m}=action;
    if (m.kind==="station") return m;
    if (m.kind==="switch") {
      set(s,m,!m.on); s.events.push("use"); return;
    }
    ({cell,owner}=action);
  }
  if (cell) {
    note(s,cell.id+" "+cell.owner+" → "+owner);
    cell.owner=owner; s.transfers++;
    s.events.push("transfer");
  }
}

// Sample once before motion. No feedback edges from loads to their inputs
// in the same tick. Only switches, sockets and plates can drive a wire.
export function settle(s,initial=false) {
  const all=bodies(s);
  for (const m of s.machines) {
    if (m.kind==="socket") set(s,m,s.cells.some(c=>c.owner===m.id));
    if (m.kind==="plate") {
      m.weight=all.reduce((n,a)=>n+(a.grounded && surface(a,m)?a.mass:0),0);
      set(s,m,m.weight>=m.load);
    }
  }
  const sources=new Map(s.machines.filter(m=>["socket","switch","plate"].includes(m.kind)).map(m=>[m.id,m.on]));
  for (const m of s.machines) {
    if (sources.has(m.id) || m.kind==="station") continue;
    let signal=m.links.every(id=>m.inhibit===id ? !sources.get(id) : sources.get(id));
    if (m.invert) signal=!signal;
    if (m.kind==="gate") {
      const fire=m.trigger==="release" ? !signal && m.signal :
        m.trigger==="edge" ? signal!==m.signal : signal && !m.signal;
      if (fire) m.remaining=m.duration;
      else if (m.remaining) m.remaining--;
      m.signal=signal;
      signal=m.remaining>0 && (m.trigger!=="release" || s.cells.some(c=>c.owner==="hand"));
    }
    if (m.kind==="door" || m.kind==="gate") {
      m.blocked=!signal && all.some(b=>overlap(b,m));
      signal ||= m.blocked;
    }
    if (m.kind==="belt") {
      m.speed=signal?56:m.reverse?-48:0;
      signal=m.speed!==0;
    }
    if (m.kind==="arc") {
      const phase=s.localTick%180;
      signal=phase<64;
      m.warning=phase>=142;
    }
    set(s,m,signal);
  }
  if (!initial) for (const m of s.machines) if (m.range) drive(s,m);
}
