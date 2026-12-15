// Generate and re-admit original recordings. Only the optional CLI uses
// subprocesses and Info-ZIP. The player and the JSON files remain independent.
import assert from "node:assert/strict";
import {chmodSync,utimesSync} from "node:fs";
import {resolve} from "node:path";
import {version} from "../package.json";
import {flowRoute,sectorRoute} from "./archive-routes.js";
import * as flow from "../core/sim.js";
import * as platform from "../platform/sim.js";
import * as sector from "../platform/speedrun.js";
import {PROFILES} from "../lancer/levels.js";
import {examples} from "../foundry/examples.js";
import {canonical,compile,parseProject} from "../foundry/schema.js";
import {record,verify,parseReplay} from "../foundry/replay.js";
import {route as foundryRoute} from "./foundry-routes.js";

const name="ARCADE2-"+version+"-replays";
const out=resolve(import.meta.dir,"../dist");
export const historical=[
  ["iron","classic",["any","100"],[""]],
  ["resistance","resistance",["any","rescue","100"],["direct","rotary"]],
  ["brawler","street",["campaign","any","100"],["juno","raven","titan"]],
  ["kinetic","kinetic",["campaign","challenge","any","100"],[""]],
  ["breach","breach",["campaign","any","100"],["authored","adaptive"]],
  ["tempest","tempest",["campaign","any","100"],[""]],
  ["lancer","lancer",["campaign","rush","any","100"],PROFILES]
];
const sha=data=>Bun.SHA256.hash(data,"hex");
const serialize=value=>JSON.stringify(value)+"\n";

export async function earlyRecordings() {
  const runs=[];
  for (const profile of ["legacy","flow"]) {
    const base={schema:1,profile,tuning:{...flow.PRESETS[profile]},inputs:flowRoute(profile)};
    const state=flow.replay(base);
    assert(state.clear);
    runs.push(["flow-"+profile+".json",{...base,digest:await flow.digest(state)},null]);
  }
  for (const profile of ["classic","flow"]) for (const category of sector.CATEGORIES) {
    const base={schema:2,rules:platform.RULES,profile,inputs:sectorRoute(profile,category)};
    const digest=await platform.digest(platform.replay(base));
    runs.push(["sector-"+category+"-"+profile+".json",{...base,digest},category]);
  }
  return runs;
}

// --from reads the outputs of the separate historical CLI reproduction.
// In either mode every run passes its original verifier before packaging.
async function build(from) {
  const members=new Map(), runs=[], keys=new Set(), rooms=[];
  async function put(path,data) {
    assert(!members.has(path));
    const file=resolve(out,name,path);
    await Bun.write(file,data);
    chmodSync(file,0o644);
    utimesSync(file,946684800,946684800);
    members.set(path,sha(data));
  }
  for (const [file,r,category] of await earlyRecordings()) {
    const data=serialize(r), parsed=JSON.parse(data);
    const info={file,schema:r.schema,profile:r.profile,category,ticks:r.inputs.length,digest:r.digest};
    if (r.schema===1) {
      assert.equal(await flow.digest(flow.replay(parsed)),r.digest);
    } else {
      const checked=await sector.verifyRun(parsed,category);
      info.splits=checked.splits;
      info.key=sector.recordKey(r.profile,category);
      keys.add(info.key);
    }
    await put(file,data);
    runs.push(info);
  }
  for (const [dir,label,categories,profiles] of historical) {
    const api=await import("../"+dir+"/records.js");
    for(const profile of profiles) for(const category of categories) {
      const file=[label,category,profile].filter(Boolean).join("-")+".json";
      let data;
      if (from) data=await Bun.file(resolve(from,file)).bytes();
      else {
        const child=Bun.spawnSync([process.execPath,resolve(import.meta.dir,dir+"-route.js"),category,...profile?[profile]:[]]);
        if (child.exitCode) throw Error(child.stderr.toString());
        data=child.stdout;
      }
      assert(data.length<=api.MAX_RECORD_BYTES);
      const r=JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(data));
      if(profile) assert.equal(r.profile,profile);
      assert.equal(category,r.category);
      const info={file,schema:r.schema,profile:r.profile,category,ticks:r.inputs.length,digest:r.digest};
      if (api.CATEGORIES.includes(category)) {
        const checked=await api.verifyRun(r,category);
        info.splits=checked.splits;
        info.key=api.recordKey(r.profile,category);
        keys.add(info.key);
      } else assert.equal((await api.verifyReplay(r)).ended,"won");
      await put(file,data);
      runs.push(info);
    }
  }
  assert.equal(runs.length,72);
  assert.equal(keys.size,44);
  for(const p of examples) {
    const data=canonical(p);
    const c=await compile(parseProject(data));
    await put(p.id+".json",data);
    const recordings=[];
    for(let i=0;i<c.levels.length;i++) {
      const file=p.id+"-"+(i+1)+"-replay.json";
      const text=canonical(await record(c,i,foundryRoute(p.id,i)));
      const {level,tick,hash,result,ended}=await verify(c,parseReplay(text));
      assert.equal(ended,"won");
      recordings.push({level,tick,hash,result,ended});
      await put(file,text);
    }
    rooms.push({id:p.id,compiler:c.compiler,rules:c.rules,projectHash:c.projectHash,
      compiledHash:c.hash,diagnostics:[],recordings});
  }
  assert.deepEqual(rooms,await Bun.file(resolve(import.meta.dir,"../docs/A2-009-rooms.json")).json());
  await put("index.json",JSON.stringify({version,runs,rooms},null,2)+"\n");
  await put("README.txt","ARCADE2 Generation I / Local replay library\n"+
    "Open the corresponding game, then use its replay import control. Classic means IRON FRONT.\n"+
    "In Foundry import afterlight.json or relay.json first. Playtest, then Verify & replay its numbered file.\n"+
    "index.json lists reconstructed receipts. A PB key identifies a category only. Playback never saves a PB.\n"+
    "Use sha256sum -c SHA256SUMS here to check file bytes. Keep projects together with their recordings.\n");
  await put("SHA256SUMS",[...members.keys()].sort().map(path=>members.get(path)+"  "+path+"\n").join(""));
  const zip=Bun.spawnSync(["zip","-q","-X","-",...[...members.keys()].sort().map(path=>name+"/"+path)],
    {cwd:out,env:{...process.env,TZ:"UTC",ZIPOPT:""}});
  if (zip.exitCode) throw Error(zip.stderr.toString());
  await Bun.write(resolve(out,name+".zip"),zip.stdout);
  console.log(runs.length,"official histories,",keys.size,"competitive keys,",rooms.length,"projects");
  console.log(sha(zip.stdout),name+".zip");
}

if (import.meta.main) {
  const [option,from,...extra]=process.argv.slice(2);
  if (option && (option!=="--from" || !from || extra.length))
    throw Error("Usage: bun scripts/archive.js [--from directory-of-66-reproduced-histories]");
  await build(from);
}
