// Summarise all samples, retaining failed attempts as separate evidence. A
// missing sample, repeated attempt or failed observation fails qualification.
import assert from "node:assert/strict";
import {entries} from "./startup-trace.js";

function ms(values) {
  if (!values.length) return null;
  values.sort((a,b)=>a-b);
  return [0.5,0.95,0.99,1].map(p=>Number(values[Math.ceil(p*values.length)-1].toFixed(2)));
}
export function summarize(rows,count) {
  const attempts=new Map(),failures=[],transports=new Set();
  const incomplete=new Set();
  for(const row of rows) {
    if (row.infrastructure) {failures.push(row);continue;}
    const {expected,observation,transport,phase,sweep,context,issues,error}=row;
    const url=entries.find(u=>u!=="index.html" && expected.endsWith("/"+u))??"index.html";
    const key=sweep+"/"+url;
    assert(Number.isInteger(sweep)&&sweep>=1&&sweep<=count);
    assert.equal(context,sweep<=Math.ceil(count/2)?"fresh":"retained");
    assert(!attempts.has(key),"Repeated attempt "+key);
    attempts.set(key,row);
    if(phase!=="complete" || error || issues.length) {
      failures.push(row);
      incomplete.add(sweep);
      continue;
    }
    const {marks}=observation;
    assert.equal(observation.url,expected);
    assert.equal(new URL(expected).protocol,transport+":");
    transports.add(transport);
    assert(observation.timeOrigin>0 && observation.navigationStart===0 &&
      observation.interactive>0 && observation.domReady>=observation.interactive &&
      observation.load>=observation.domReady && observation.ready==="complete");
    assert(marks.entry>=0 && marks.state>=marks.entry && marks.render>=marks.state);
    assert.equal(observation.status,"Running");
  }
  assert.equal(attempts.size,count*entries.length);
  assert.equal(transports.size,1);
  const data=entries.map(url=>{
    const ok=Array.from({length:count},(_,i)=>attempts.get((i+1)+"/"+url))
      .filter(r=>r.phase==="complete"&&!r.error&&!r.issues.length);
    return {url,n:ok.length,firstDraw:ms(ok.map(r=>r.observation.marks.render)),
      runningObserved:ms(ok.map(r=>r.observation.observed)),launchPauseReturn:ms(ok.map(r=>r.duration))};
  });
  return {transport:[...transports][0],sweeps:count,passed:count-incomplete.size,
    attempts:attempts.size,percentilesMs:[50,95,99,100],data,failures};
}
if(import.meta.main) {
  const [file,n="100"]=process.argv.slice(2);
  const report=summarize((await Bun.file(file).text()).trim().split("\n").map(r=>JSON.parse(r)),Number(n));
  console.log(JSON.stringify(report,null,2));
  if (report.failures.length) process.exitCode=1;
}
