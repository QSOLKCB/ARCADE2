// Convert the two measurement logs into portable Markdown. Recompute the
// distributions over every sample and reject incomplete or mismatched runs.
import assert from "node:assert/strict";
import {distribution} from "./performance-stats.js";

const [cpuFile,browserFile,archiveFile]=process.argv.slice(2);
if (!cpuFile || !browserFile) throw Error("Usage: bun scripts/performance-report.js cpu.ndjson browser.log [portable.zip]");
const lines=async path=>(await Bun.file(path).text()).trimEnd().split("\n");
const cpu=(await lines(cpuFile)).map(JSON.parse);
const [header,...records]=await lines(browserFile);
const chrome=records.map(JSON.parse);
assert.match(header,/^Chrome [\d.]+ http:\/\/127\.0\.0\.1:/);
const host=cpu.shift(),memory=cpu.pop();
if (archiveFile) {
  const zip=Bun.file(archiveFile);
  assert(await zip.exists() && zip.size>0,"Missing or empty portable archive");
}
assert.equal(host.work,"host");
assert.equal(memory.work,"process");
assert.equal(cpu.length,30);
assert.equal(chrome.length,24);
for (const r of cpu) assert.deepEqual(r.ms,distribution(r.samples));
for (const r of chrome) for (const [key,series] of Object.entries(r.samples))
  assert.deepEqual(r.ms[key],distribution(series));

const labs=["core","platform","iron","resistance","brawler","kinetic","breach","tempest","lancer"];
const names=["Flow","Sector","Iron","Resistance","Street","Kinetic","Breach","Tempest","Lancer"];
const name=lab=>lab==="foundry"?"Foundry":names[labs.indexOf(lab)];
function pair(rows,filter) {
  const picked=rows.filter(filter);
  assert.deepEqual(picked.map(r=>r.round),[1,2]);
  const [a,b]=picked;
  assert.equal(a.receipt,b.receipt);
  assert.equal(a.ticks,b.ticks);
  assert.equal(a.profile,b.profile);
  assert.deepEqual(a.peak,b.peak);
  return picked;
}
function table(title,labels,rows) {
  console.log("\n### "+title+"\n");
  console.log("| "+labels.join(" | ")+" |");
  console.log("|"+labels.map(()=>"---").join("|")+"|");
  for (const row of rows) console.log("| "+row.join(" | ")+" |");
}
const stats=(s,factor=1,decimals=1)=>[s.p50,s.p95,s.p99,s.max].map(t=>(t*factor).toFixed(decimals)).join(" / ");
const both=(a,b,digits=1)=>[a,b].map(t=>t.toFixed(digits)).join(" / ");
const simulations=[],survival=[],live=[],draw=[],entries=[],compile=[],verify=[];
for (const lab of labs) {
  const categories=[lab==="core"?"clear":"100"];
  if (["brawler","breach","tempest","lancer"].includes(lab)) categories.push("survival");
  for (const category of categories) {
    const [a,b]=pair(cpu,r=>r.lab===lab&&r.category===category);
    assert.equal(a.samples.length,a.ticks);
    assert.equal(b.samples.length,b.ticks);
    const label=name(lab)+(category==="survival"?" Survival":"");
    simulations.push([label,a.profile,a.ticks,a.peak.active+" / "+a.peak.projectiles,
      stats(a.ms,1000),stats(b.ms,1000),both(a.replayMs,b.replayMs)]);
    if (category==="survival") survival.push([name(lab),a.ended,a.wave,a.kills,a.receipt]);
  }
}

for (const lab of [...labs,"foundry"]) {
  const [a,b]=pair(chrome,r=>r.work==="live"&&r.lab===lab);
  for (const r of [a,b]) {
    assert.equal(r.ms.interval.n,120);
    assert.equal(r.ms.callback.n,121);
    assert.equal(r.ms.tail.n,121);
    live.push([name(lab)+" "+r.round,r.steps,r.droppedSeconds,stats(r.ms.interval),stats(r.ms.callback),stats(r.ms.tail)]);
  }
}
for (const lab of ["tempest","lancer"]) {
  const rows=pair(chrome,r=>r.work==="draw"&&r.lab===lab);
  const cpuRun=cpu.find(r=>r.lab===lab&&r.category==="100");
  for (const r of rows) {
    assert.equal(r.receipt,cpuRun.receipt);
    assert.equal(r.ms.submission.n,cpuRun.ticks);
    assert.equal(r.ms.throughReadback.n,cpuRun.ticks);
    draw.push([name(lab)+" "+r.round,cpuRun.ticks,stats(r.ms.submission),stats(r.ms.throughReadback),
      r.peak+" / "+r.capacity,r.dropped,r.audio.peak+" / "+r.audio.limit,r.audio.refused]);
    assert.deepEqual(r.entries.map(e=>e.level),[0,1,2,3,4,5]);
  }
  const [a,b]=rows;
  for (const [level,{tick,repeat}] of a.entries.entries()) {
    assert.equal(tick,b.entries[level].tick);
    entries.push([name(lab),level+1,tick,both(a.samples.submission[tick-1],repeat),
      both(b.samples.submission[tick-1],b.entries[level].repeat)]);
  }
}
for (const id of ["afterlight","relay"]) {
  const [a,b]=pair(cpu,r=>r.id===id);
  assert.equal(a.ms.n,100);
  assert.equal(b.ms.n,100);
  assert.equal(a.rooms.length,3);
  assert.equal(b.rooms.length,3);
  compile.push([id,stats(a.ms,1,3),stats(b.ms,1,3)]);
  for (const [i,room] of a.rooms.entries()) {
    assert.equal(room.hash,b.rooms[i].hash);
    verify.push([id,room.id,room.ticks,both(room.replayMs,b.rooms[i].replayMs,2)]);
  }
}

console.log("## Measured observations\n");
console.log(host.cpu+", "+host.logical+" logical CPUs, "+host.physicalMemoryBytes+" bytes of host RAM. "+
  host.platform+" "+host.kernel+" "+host.arch+", Bun "+host.bun+", "+header.split(" ").slice(0,2).join(" ")+".");
console.log("Bun reported peak process RSS of "+memory.peakRSSKiB+" KiB.");
if (archiveFile) console.log("Portable ZIP size was "+Bun.file(archiveFile).size+" bytes.");
console.log("\nEach group of four gives median / p95 / p99 / maximum. Paired replay costs give round one / round two.");
table("Authoritative ticks",["Workload","Profile","Ticks per run","Objects / shots peak","Round 1 µs","Round 2 µs","Verify ms"],simulations);
table("Survival terminal receipts",["Workload","End","Wave","Kills","SHA-256"],survival);
table("Live browser frames",["Entry and round","Clock steps","Dropped seconds","Interval ms","Callback ms","Post-clock ms"],live);
table("Full Objectives draws",["Entry and round","Frames","Submission ms","Through readback ms","Particles peak / cap","Drops","Voices peak / cap","Refused"],draw);
table("First submission and immediate repeat",["Entry","Stage","Tick","Round 1 ms","Round 2 ms"],entries);
table("Compilation",["Project","Round 1 ms","Round 2 ms"],compile);
table("Custom replay verification",["Project","Room","Ticks","Verify ms"],verify);
