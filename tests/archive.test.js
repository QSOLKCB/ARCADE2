import {test,expect} from "bun:test";
import {earlyRecordings,historical} from "../scripts/archive.js";
import {sectorRoute,flowRoute} from "../scripts/archive-routes.js";
import {verifyRun,recordKey} from "../platform/speedrun.js";
import {replay} from "../core/sim.js";

// These six state receipts were checked separately against the merged
// 275dedad engine in a clean archive, before adding the candidate tests.
const fixed=[
  "54ae399810454a8531788f9fe15e8e639a5c37166e48311264e268a5e344d7e2",
  "121ef339d9d600f16d1b9143cb4ee62d317a070e4e25528866d02df9f7cbbf5c",
  "d32eadd7e23a7f294e8ff94166065b7593afd70d8f876b3ef9862954d2e7fcff",
  "276deccddd6dd4a51a09cde4ff4953edf83a272761c8d781aef88ac04d6172fd",
  "ff49d0bf7e26a58ed7e091917f7ab8da75e70c3fa130e892728e7b1d7f43bbfb",
  "fe3e4c14c3ba57aa94000b3b59c673b5e7bf0c4a6ed66c1f8c31d34ce5bd1f8f"
];
test("Open-loop Flow and Sector routes match the six baseline results",async()=>{
  const rows=await earlyRecordings();
  expect(rows.map(([,r])=>r.digest)).toEqual(fixed);
  for(const [,r,c] of rows) {
    const extra={...r,inputs:r.inputs.concat(r.inputs.at(-1))};
    if(!c) {
      expect(replay(r).clear).toBe(true);
      expect(()=>replay(extra)).toThrow();
    } else {
      expect((await verifyRun(r,c)).splits).toEqual(c==="any"?[838,1932,3289]:[966,2112,3619]);
      await expect(verifyRun(extra,c)).rejects.toThrow();
      await expect(verifyRun({...r,rules:"a2-010"},c)).rejects.toThrow();
    }
  }
  expect(()=>flowRoute("classic")).toThrow();
  expect(()=>sectorRoute("flow","practice")).toThrow();
});
test("Archive enumerates original CLI profiles and distinct qualification keys",async()=>{
  const keys=[];
  for(const p of ["classic","flow"]) for(const c of ["any","100"]) keys.push(recordKey(p,c));
  let count=0;
  for(const [dir,,categories,profiles] of historical) {
    const api=await import("../"+dir+"/records.js");
    for (const profile of profiles) for (const c of categories) {
      const p=profile||(dir==="kinetic"?"operator":"flow");
      if(api.CATEGORIES.includes(c)) keys.push(api.recordKey(p,c));
      else expect(()=>api.recordKey(p,c)).toThrow();
      count++;
    }
  }
  expect(count).toBe(66);
  expect(keys.length).toBe(44);
  expect(new Set(keys).size).toBe(44);
});
