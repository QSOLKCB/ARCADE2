import {canonical,digest,fields,freeze,integer,list,parseData} from "./data.js";
import {lower} from "./adapters.js";
import {overlap} from "../platform/sim.js";
export {canonical};

export const COMPILER="arcade2.foundry/1";
export const MAX_BYTES=131072;
const shape=(w,h,resize="",extra={})=>({w,h,resize,extra});
const param=(min,max,value,unit)=>({min,max,value,unit});
const links={links:[]};
const common={solid:shape(96,16,"wh"),exit:shape(32,42,"wh")};
export const LABS=freeze({
  sector:{
    name:"SECTOR ZERO", rules:"a2-002-v2/room-1", height:384,
    palette:{sky:"#1b2257",terrain:"#406799",accent:"#58f4e2"},
    types:{...common,spawn:shape(12,22),crate:shape(16,16),key:shape(12,12),secret:shape(12,12),
      ladder:shape(20,80,"wh"),lift:shape(72,10,"wh",{range:96}),
      robot:shape(16,22,"",{range:80}),turret:shape(16,22)},
    params:{speed:param(256,512,512,"1/256 px/tick"),acceleration:param(32,256,128,"1/256 px/tick²"),
      jumpSpeed:param(320,512,512,"1/256 px/tick"),gravity:param(5,16,8,"1/256 px/tick²"),
      buffer:param(0,12,6,"ticks")}
  },
  kinetic:{
    name:"KINETIC",rules:"a2-005-v1/room-1",height:270,
    palette:{sky:"#243e61",terrain:"#316b77",accent:"#b4f879"},
    types:{...common,spawn:shape(14,24),crate:shape(22,22),secret:shape(18,18),
      ledge:shape(88,9,"w"),ice:shape(104,24,"wh"),barrier:shape(16,80,"wh"),
      plate:shape(56,5,"w",{load:2}),switch:shape(18,24),socket:shape(20,24),cell:shape(14,14),
      door:shape(18,120,"wh",links),bridge:shape(80,12,"w",{links:[],range:96}),
      elevator:shape(72,12,"w",{links:[],range:80}),belt:shape(96,6,"w",links),
      spring:shape(48,9,"w",links),fan:shape(64,88,"wh",links),water:shape(128,72,"wh",links),
      rotor:shape(28,28)},
    params:{motorSpeed:param(16,96,40,"1/32 px/tick"),playerMass:param(1,5,2,"mass units"),
      crateMass:param(1,8,3,"mass units")}
  }
});
export const sources=["switch","plate","socket"];
const slug=x=>typeof x==="string" && /^[a-z][a-z0-9-]{0,31}$/.test(x);
const label=x=>typeof x==="string" && /^[A-Za-z0-9][A-Za-z0-9 .,!'()+&_-]{0,47}$/.test(x) && x===x.trim();
const colour=x=>typeof x==="string" && /^#[0-9a-f]{6}$/.test(x);
const baseY={kinetic:232,sector:352};

export function blank(lab,id,name) {
  const spec=LABS[lab], width=960, height=spec.height, floor=baseY[lab];
  const params=Object.fromEntries(Object.entries(spec.params).map(([key,p])=>[key,p.value]));
  const entities=["solid","spawn","exit"].map((type,i)=>{
    const {w,h}=spec.types[type];
    return i===0 ? {id:"floor",type,x:0,y:floor,w:width,h:height-floor}
      : {id:type,type,x:i===1?32:width-64,y:floor-h,w,h};
  });
  return {schema:1,id,name,lab,rules:spec.rules,compiler:COMPILER,params,palette:{...spec.palette},
    levels:[{id:"room",name:"Room 1",width,height,entities}]};
}

export function validate(p) {
  const issues=[];
  const issue=(message,level,id,severity="error")=>issues.push({level,id,message,severity});
  const fail=message=>[{severity:"error",message}];
  if (!fields(p,["schema","id","name","lab","rules","compiler","params","palette","levels"]) || p.schema!==1)
    return fail("Expected an exact Foundry schema 1 project");
  if (!slug(p.id) || !label(p.name)) return fail("Invalid project ID or title (1–48 plain characters)");
  if (typeof p.lab!=="string" || !Object.hasOwn(LABS,p.lab)) return fail("Unknown target laboratory");
  const spec=LABS[p.lab];
  if (p.compiler!==COMPILER || p.rules!==spec.rules) return fail("Incompatible compiler or target rules");
  if (!fields(p.params,Object.keys(spec.params))) return fail("Incorrect tuning fields");
  for (const [key,{min,max,unit}] of Object.entries(spec.params))
    if (!integer(p.params[key],min,max)) issue(key+" requires "+min+"–"+max+" "+unit);
  if (!fields(p.palette,["sky","terrain","accent"]) || !Object.values(p.palette).every(colour))
    issue("Use three local colours in lowercase #rrggbb");
  if (!list(p.levels,1,8)) return fail("A project needs 1–8 rooms");
  const levels=new Set();
  for (const room of p.levels) {
    if (!fields(room,["id","name","width","height","entities"]) || !slug(room.id) || !label(room.name))
      return fail("Invalid room fields, identity or title");
    if (levels.has(room.id)) issue("Duplicate room ID",room.id);
    levels.add(room.id);
    if (!integer(room.width,480,3072) || room.height!==spec.height || !list(room.entities,2,128)) {
      issue("Use width 480–3072, height "+spec.height+" and 2–128 entities",room.id);
      continue;
    }
    checkRoom(room,spec,issue);
  }
  if (!issues.some(i=>i.severity==="error") && canonical(p).length>MAX_BYTES)
    issue("Project exceeds "+MAX_BYTES+" canonical bytes");
  return issues;
}

function checkRoom({id,width,height,entities},spec,issue) {
  const byID=new Map(), kinds={};
  const error=(e,msg)=>issue(msg,id,e.id);
  const warn=(e,msg)=>issue(msg,id,e.id,"warning");
  for (const e of entities) {
    if (!e || !Object.getOwnPropertyDescriptor(e,"type")?.value ||
        typeof e.type!=="string" || !Object.hasOwn(spec.types,e.type)) {
      issue("Unsupported entity type",id,slug(e?.id)?e.id:undefined);
      return;
    }
    const {w,h,resize,extra}=spec.types[e.type];
    if (!fields(e,["id","type","x","y","w","h",...Object.keys(extra)]) ||
        !slug(e.id) || ["hand","world"].includes(e.id)) {
      issue("Invalid fields or reserved entity ID",id,slug(e.id)?e.id:undefined);
      return;
    }
    if (byID.has(e.id)) error(e,"Duplicate entity ID");
    byID.set(e.id,e);
    (kinds[e.type]??=[]).push(e);
    if (!integer(e.x,0,width) || !integer(e.y,0,height) || !integer(e.w,1,width-e.x) ||
        !integer(e.h,1,height-e.y) || (!resize.includes("w") && w!==e.w) ||
        (!resize.includes("h") && h!==e.h)) {
      error(e,"Invalid bounds or fixed dimensions for "+e.type);
      return;
    }
    if ("range" in extra && !integer(e.range,1,e.type==="elevator"?e.y:width-e.x-e.w))
      error(e,"Travel must be positive and stay within the room");
    if ("load" in extra && !integer(e.load,1,5)) error(e,"Plate load must be 1–5");
    if ("links" in extra && (!list(e.links,e.type==="door"?1:0,8) || !e.links.every(slug) ||
        new Set(e.links).size!==e.links.length)) {
      error(e,"Use unique source IDs (1–8 for a door, 0–8 otherwise)");
      return;
    }
  }
  for (const type of ["spawn","exit"]) if (kinds[type]?.length!==1)
    issue("Exactly one "+type+" required",id,kinds[type]?.[1]?.id);
  if (kinds.lift?.length>1) error(kinds.lift[1],"Only one lift supported per room");
  if (kinds.crate?.length>16) error(kinds.crate[16],"At most 16 crates per room");
  for (const e of entities) {
    for (const key of e.links??[]) if (!sources.includes(byID.get(key)?.type))
      error(e,"Missing or incompatible input "+key+" (use a local plate, switch or socket)");
    if (e.type==="socket" && !kinds.cell) warn(e,"Socket has no energy cell in this room");
    if (["belt","plate","spring"].includes(e.type) &&
        !entities.some(b=>["ice","solid","ledge","bridge","elevator"].includes(b.type) &&
          e.y+e.h===b.y && b.x<e.x+e.w && e.x<b.x+b.w))
      warn(e,"No initial surface at the foot of this device");
  }
  const spawn=kinds.spawn?.[0], exit=kinds.exit?.[0];
  if (!spawn || !exit) return;
  for (const a of [spawn,...kinds.crate??[]]) {
    const b=entities.find(e=>a!==e && overlap(a,e) &&
      (["solid","ice","barrier","crate","door"].includes(e.type) ||
       (a===spawn && ["exit","robot","turret","rotor"].includes(e.type))));
    if (b) error(a,"Initial overlap with "+b.id);
  }
  // A cut through the entire room by a permanent solid. This is a
  // sufficient obstruction test only. We never infer reachability from it.
  for (const e of entities.filter(e=>["solid","ice"].includes(e.type))) {
    const split=(a,b)=>a.x+a.w<=e.x && b.x>=e.x+e.w;
    const contains=e.x<=exit.x && e.x+e.w>=exit.x+exit.w && e.y<=exit.y && e.y+e.h>=exit.y+exit.h;
    if (contains || (e.h===height && (split(spawn,exit) || split(exit,spawn))))
      warn(e,"Unreachable exit under permanent solid separation");
  }
}

export function admit(project) {
  const diagnostics=validate(project);
  const error=diagnostics.find(d=>d.severity==="error");
  if (error) throw Object.assign(Error([error.level,error.id,error.message].filter(Boolean).join(" · ")),{diagnostics});
  return project;
}
export const parseProject=text=>admit(parseData(text,MAX_BYTES));

// Capture the entire revision before either asynchronous digest.
const admitted=new WeakSet();
export function requireCompiled(value) {
  if (!admitted.has(value)) throw Error("Recompile the original project before playback");
}
export async function compile(input) {
  const project=freeze(JSON.parse(canonical(admit(input))));
  const levels=project.levels.map(level=>lower(project,level));
  const projectHash=await digest(project);
  const body={compiler:COMPILER,projectHash,rules:project.rules,levels};
  const result=freeze({...body,project,hash:await digest(body)});
  admitted.add(result);
  return result;
}
