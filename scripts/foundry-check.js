// Independent of the editor, browser storage and renderer. Rebuild all rooms
// from the project file, then reconstruct each optional recording from spawn.
import {compile,parseProject,validate,MAX_BYTES} from "../foundry/schema.js";
import {parseReplay,verify,MAX_REPLAY_BYTES} from "../foundry/replay.js";
import {stat} from "node:fs/promises";
async function read(path,limit) {
  const info=await stat(path);
  if (!info.isFile() || info.size>limit) throw Error("Expected a bounded local file");
  return new TextDecoder("utf-8",{fatal:true}).decode(await Bun.file(path).arrayBuffer());
}
const [file,...recordings]=process.argv.slice(2);
if (!file) throw Error("Usage: bun run check:foundry project.json [replay.json ...]");
const project=parseProject(await read(file,MAX_BYTES));
const compiled=await compile(project);
const results=[];
for (const path of recordings) {
  const input=parseReplay(await read(path,MAX_REPLAY_BYTES));
  const {level,tick,hash,result,ended}=await verify(compiled,input);
  results.push({level,tick,hash,result,ended});
}
console.log(JSON.stringify({
  id:project.id,compiler:compiled.compiler,rules:compiled.rules,projectHash:compiled.projectHash,
  compiledHash:compiled.hash,diagnostics:validate(project),recordings:results
},null,2));
