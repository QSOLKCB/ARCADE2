import {expect, test} from "bun:test";
import {B, U, create, snapshot, step} from "../kinetic/sim.js";
import {impact} from "../kinetic/physics.js";

// The oracle uses named slots holding token IDs. The game has the opposite
// representation (each token holds one owner). Each token has its own origin.
const x = {redBay:48, blueBay:124, west:200, east:276, drop:352};
const sockets = ["west","east"];
const ids = ["red","blue"];

function fixture(slots, at) {
  const s = create();
  const box = (id, kind, left, width, height) => ({
    id, kind, x:left*U, y:(232-height)*U, w:width*U, h:height*U
  });
  s.solids = [{...box("bench","wall",0,420,32),y:232*U}];
  s.crates = [];
  s.machines = sockets.map(id => ({
    ...box(id,"socket",x[id],14,22), links:[], on:slots.has(id)
  }));
  s.cells = [];
  for (const [slot,id] of slots) {
    const owner = slot.endsWith("Bay") ? "world" : slot;
    s.cells.push({...box(id,"cell",x[slot] ?? x[at],14,14), owner, charge:1});
  }
  Object.assign(s.p,{x:x[at]*U, y:232*U-s.p.h, grounded:true, support:"bench"});
  return s;
}

function transact(slots, at) {
  const expected = new Map(slots);
  if (at==="drop") {
    if (!slots.has("hand")) return expected;
    expected.set("drop", slots.get("hand"));
    expected.delete("hand");
  } else if (slots.has(at) && !slots.has("hand")) {
    expected.set("hand", slots.get(at));
    expected.delete(at);
  } else if (sockets.includes(at) && !slots.has(at) && slots.has("hand")) {
    expected.set(at, slots.get("hand"));
    expected.delete("hand");
  }
  return expected;
}

function checkLedger(s, slots, count) {
  const occupied = sockets.map(id=>slots.has(id));
  const hand = Number(slots.has("hand"));
  const plugged = occupied.filter(Boolean).length;
  const expected = [...slots].map(([slot,id])=>[
    id, slot==="hand" || sockets.includes(slot) ? slot : "world", 1
  ]).sort();
  expect(s.cells.map(c=>[c.id,c.owner,c.charge]).sort()).toEqual(expected);
  expect(s.machines.map(m=>m.on)).toEqual(occupied);
  expect(snapshot(s).balance).toEqual({world:2-hand-plugged,hand,sockets:plugged,total:2});
  expect(s.transfers).toBe(count);
}

test("two unit cells, 13 legal arrangements × 5 requests, with repeated observations",()=>{
  let trials = 0, transfers = 0;
  for (const red of ["redBay","hand",...sockets]) {
    for (const blue of ["blueBay","hand",...sockets]) {
      if (red===blue) continue;
      for (const at of Object.keys(x)) {
        const slots = new Map([[red,ids[0]],[blue,ids[1]]]);
        const s = fixture(slots,at);
        const expected = transact(slots,at);
        const count = Number(slots.get("hand")!==expected.get("hand"));
        const key = at==="drop" ? B.drop : B.use;
        for (const pressed of [key,0,key,0]) {
          step(s,{x:0,held:key,pressed});
          checkLedger(s,expected,count);
        }
        trials++;
        transfers+=count;
      }
    }
  }
  expect([trials,transfers,trials-transfers]).toEqual([65,28,37]);
});

test("a fresh press can undo socket custody, while the transfer count and tick advance",()=>{
  const slots = new Map([["hand","red"],["east","blue"]]);
  const s = fixture(slots,"west");
  const use = {x:0, held:B.use, pressed:B.use};
  step(s,use);
  checkLedger(s,transact(slots,"west"),1);
  step(s,{x:0,held:0,pressed:0});
  step(s,use);
  checkLedger(s,slots,2);
  expect(s.tick).toBe(3);
});

// Independent integer oracle. Sum unit momenta and twice kinetic energy as
// BigInts. The remainder after division is the missing signed momentum.
test("20,736 inelastic pairs obey the quantization residual and energy bounds",()=>{
  let exact = 0, rounded = 0;
  const velocities = [-512,-511,-128,-1,0,1,128,511,512];
  for (let a=1;a<=16;a++) for (let b=1;b<=16;b++) {
    for (const u of velocities) for (const v of velocities) {
      const result = impact(a,u,b,v);
      const m = BigInt(a+b);
      const p = BigInt(a)*BigInt(u) + BigInt(b)*BigInt(v);
      const e = BigInt(a)*BigInt(u)**2n + BigInt(b)*BigInt(v)**2n;
      const remainder = p % m;
      const w = BigInt(result.velocity);
      if (BigInt(result.before)!==p || BigInt(result.after)!==m*w ||
          BigInt(result.residual)!==-remainder || p-remainder!==m*w ||
          e < m*w*w || (remainder===0n && m*(e-m*w*w)!==BigInt(a*b)*BigInt(u-v)**2n)) {
        throw Error("inelastic pair "+JSON.stringify({a,u,b,v,result}));
      }
      if (!remainder) exact++;
      else rounded++;
    }
  }
  expect([exact,rounded]).toEqual([4712,16024]);
  expect(impact(1,0,2,1).residual).toBe(-2);
  expect(impact(1,0,2,-1).residual).toBe(2);
});
