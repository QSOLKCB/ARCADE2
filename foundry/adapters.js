// Lower validated rooms to data, with no engine globals or executable layouts
// in the compiled artifact. Each adapter executes ONE room per playtest.
import * as sector from "../platform/sim.js";
import {rect,U,B} from "../kinetic/levels.js";
import {contacts,advanceBodies,repair,bodies} from "../kinetic/physics.js";
import {nearby,operate,settle} from "../kinetic/machines.js";

const xy = e => [e.x,e.y];
const box = e => [e.x,e.y,e.w,e.h];

function platformRoom({params},{id,width,height,entities}) {
  // Sector's mobile arrays are stable (defeated enemies keep their slot).
  // Keep the authored identities alongside them, including the robot/turret
  // partition that determines the official engine's collision precedence.
  const all = type => entities.filter(e=>e.type===type);
  const find = type => entities.find(e=>e.type===type);
  const ids = type => all(type).map(e=>e.id);
  const lift=find("lift");
  return {
    lab:"sector", id, width, height, motor:{...sector.PROFILES.flow,...params},
    spawn:xy(find("spawn")), exit:box(find("exit")),
    solids:all("solid").map(box), ladders:all("ladder").map(box),
    lift:lift?[...box(lift),lift.range]:null,
    keys:all("key").map(xy), crates:all("crate").map(xy), secrets:all("secret").map(xy),
    robots:all("robot").map(e=>[e.x,e.y,e.x,e.x+e.range]), turrets:all("turret").map(xy),
    ids:{spawn:find("spawn").id,exit:find("exit").id,lift:lift?.id??null,
      solids:ids("solid"),ladders:ids("ladder"),crates:ids("crate"),keys:ids("key"),
      secrets:ids("secret"),enemies:[...ids("robot"),...ids("turret")]}
  };
}

function mechanicalRoom({params},{id,width,height,entities}) {
  const s={lab:"kinetic",id,width:width*U,height:height*U,solids:[],machines:[],crates:[],cells:[],prints:[]};
  for (const e of entities) {
    const a=rect(e.id,e.type,...box(e));
    switch (e.type) {
      case "spawn": case "crate": {
        const player=e.type==="spawn";
        const body={...a,kind:player?"player":"crate",mass:player?params.playerMass:params.crateMass,
          vx:0,vy:0,ax:0,ay:0,forceX:0,forceY:0,impulseX:0,impulseY:0,friction:0,restitution:0,
          contacts:[],support:null,grounded:false,facing:1,coyote:0,buffer:0,cut:false,spring:null};
        if (player) s.p=body;
        else s.crates.push(body);
        break;
      }
      case "exit": s.exit=a; break;
      case "secret": s.prints.push({...a,taken:false}); break;
      case "cell": s.cells.push({...a,owner:"world",charge:1}); break;
      case "solid": case "ice": case "ledge": case "barrier":
        s.solids.push({...a,oneWay:e.type==="ledge",broken:false}); break;
      default: {
        const m={...a,on:false,links:[...e.links??[]]};
        switch (e.type) {
          case "bridge": case "elevator":
            Object.assign(m,{x0:a.x,y0:a.y,range:e.range*U,dir:1,speed:params.motorSpeed,dx:0,dy:0,oneWay:true,blocked:false});
            break;
          case "plate": Object.assign(m,{load:e.load,weight:0}); break;
          case "door": m.blocked=false; break;
          case "belt": m.speed=0; break;
          case "switch": case "socket": case "spring": case "fan": case "water": case "rotor": break;
          default: throw Error("Unavailable machine "+e.type);
        }
        s.machines.push(m);
      }
    }
  }
  return s;
}

export function lower(project,level) {
  if (project.lab==="sector") return platformRoom(project,level);
  if (project.lab==="kinetic") return mechanicalRoom(project,level);
  throw Error("Unavailable Foundry adapter");
}

export function start(compiled,index=0) {
  if (!Number.isInteger(index)||!compiled.levels[index]) throw RangeError("Missing Foundry room");
  const room=compiled.levels[index];
  if (room.lab==="sector") {
    const s=sector.createRoom(room);
    s.lab=room.lab;
    return s;
  }
  if (room.lab!=="kinetic") throw Error("Unavailable Foundry adapter");
  const s={...structuredClone(room),category:"foundry",tick:0,localTick:0,previous:0,ended:null,
    events:[],transitions:[],corrections:0,secrets:0,score:0,transfers:0,momentum:null,pushing:null};
  contacts(s); settle(s,true); contacts(s);
  return s;
}

// KINETIC uses the campaign's ordering and contact rules. Falls and rotors
// end this experiment. Only the transport may start a new recording.
function advanceMachines(s,input) {
  s.events=[]; s.tick++; s.localTick++;
  const press=input.pressed & ~s.previous;
  s.previous=input.held;
  if (!repair(s)) { s.ended="lost"; return; }
  contacts(s); operate(s,press); settle(s);
  advanceBodies(s,input,press);
  if (bodies(s).some(a=>a.y>=s.height) ||
      s.machines.some(m=>m.kind==="rotor"&&m.on&&sector.overlap(s.p,m))) {
    s.events.push("death"); s.ended="lost"; return;
  }
  for (const item of s.prints) if (!item.taken&&sector.overlap(s.p,item)) {
    item.taken=true; s.secrets++; s.score+=500; s.events.push("secret");
  }
  if (sector.overlap(s.p,s.exit)) {
    s.score+=1000; s.events.push("clear"); s.ended="won";
  }
  if (!s.ended&&s.tick>=sector.LIMIT) s.ended="limit";
}

export function advance(s,input) {
  const bits=s.lab==="sector"?51:B.jump|B.run|B.use|B.drop;
  if (!input||!Number.isInteger(input.x)||Math.abs(input.x)>1||
    ![input.held,input.pressed].every(n=>Number.isInteger(n)&&n>=0&&n<=bits&&(n&~bits)===0))
    throw Error("Unsupported Foundry input");
  if (s.ended) throw Error("Foundry input after terminal");
  if (s.lab==="kinetic") return advanceMachines(s,input);
  sector.step(s,input);
  // Dynamic effects occupy a namespace disjoint from authored identifiers.
  for (const [i,b] of [...s.bullets,...s.incoming].entries()) b.id??="@"+s.tick+"-"+i;
}

export function snapshot(s) {
  return structuredClone(s.lab==="sector"?sector.snapshot(s):s);
}

function position({x,y,w,h},u) {
  return {x:x/u,y:y/u,w:w/u,h:h/u};
}

function platformEntities(s) {
  const {room:l}=s, {ids}=l, out=[];
  const tile=(id,type,[x,y,w,h],extra={})=>out.push({id,type,x,y,w,h,...extra});
  l.solids.forEach((b,i)=>tile(ids.solids[i],"solid",b));
  l.ladders.forEach((b,i)=>tile(ids.ladders[i],"ladder",b));
  tile(ids.exit,"exit",l.exit,{on:!s.keys.some(k=>k.active)});
  if (l.lift) tile(ids.lift,"lift",l.lift,{x:s.liftX/sector.U,range:l.lift[4],on:true});
  const add=(id,type,b,extra={})=>out.push({id,type,...position(b,sector.U),...extra});
  s.keys.forEach((a,i)=>{ if (a.active) add(ids.keys[i],"key",a); });
  s.pickups.forEach((a,i)=>{ if (a.active) add(ids.secrets[i]??"@ammo-"+i,a.type,a); });
  s.crates.forEach((a,i)=>{ if (a.hp) add(ids.crates[i],"crate",a,{hp:a.hp}); });
  s.enemies.forEach((a,i)=>{
    if (a.hp) add(ids.enemies[i],a.turret?"turret":"robot",a,{hp:a.hp,facing:a.dir});
  });
  for (const b of [...s.bullets,...s.incoming]) out.push({
    id:b.id,type:"bullet",x:b.x/sector.U,y:b.y/sector.U,w:3,h:2,hostile:s.incoming.includes(b)
  });
  return out;
}

function mechanicalEntities(s) {
  return [...s.solids.filter(a=>!a.broken),s.exit,...s.machines,...s.crates,...s.cells,
    ...s.prints.filter(a=>!a.taken)].map(a=>({
      ...a,type:a.kind,...position(a,U),on:a===s.exit||!!a.on,...(a.range?{range:a.range/U}:{})
    }));
}

export function view(s) {
  const mech=s.lab==="kinetic", u=mech?U:sector.U;
  const entities=mech?mechanicalEntities(s):platformEntities(s), p=s.p;
  entities.push({id:mech?p.id:s.room.ids.spawn,type:"player",x:p.x/u,y:p.y/u,
    w:mech?p.w/u:12,h:mech?p.h/u:22,facing:p.facing,grounded:p.grounded,
    vx:p.vx/u,vy:p.vy/u,inv:p.inv??0,carrying:mech&&s.cells.some(c=>c.owner==="hand"),
    support:p.support??null,hp:s.hp??null});
  return structuredClone({tick:s.tick,ended:s.ended,entities,score:s.score,hp:s.hp??null,
    ammo:s.ammo??null,transfers:s.transfers??null,secrets:s.secrets,
    keysLeft:mech?null:s.keys.filter(k=>k.active).length,
    prompt:mech?nearby(s)?.prompt??"":"",events:s.events??[],transitions:s.transitions??[]});
}
