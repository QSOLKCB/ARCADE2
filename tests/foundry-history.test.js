import {expect,test} from "bun:test";
import assert from "node:assert/strict";
import {History} from "../foundry/history.js";
import {blank} from "../foundry/schema.js";
import {Library} from "../foundry/storage.js";

const blankPuzzle=()=>{
  const p=blank("kinetic","proof","Test room");
  p.levels[0].entities.push(
    {type:"switch",id:"a",x:112,y:208,w:18,h:24},
    {type:"plate",id:"b",x:144,y:227,w:56,h:5,load:2},
    {type:"door",id:"c",x:240,y:0,w:18,h:232,links:["a"]});
  return p;
};
const projection=h=>[h.project,h.revision,h.undoDepth,h.redoDepth];
const refusal=(h,fn)=>{
  const before=projection(h);
  expect(fn).toThrow();
  expect(projection(h)).toEqual(before);
  expect(h.project).toBe(before[0]);
};

test("compound clipboard remaps the selected circuit, preserves external inputs and original identities",()=>{
  const h=new History(blankPuzzle()), initial=h.project;
  h.edit("link",p=>p.levels[0].entities[5].links.push("b"));
  const {entities}=h.project.levels[0];
  const [lever,gate]=h.paste(0,[entities[3],entities[5]],300,0);
  expect(h.project.levels[0].entities.at(-1).links).toEqual([lever,"b"]);
  const copied=h.project;
  refusal(h,()=>h.remove(0,[lever,"c"]));
  h.remove(0,[lever,gate]);
  expect(h.undo()).toBeTrue();
  expect(h.project).toEqual(copied);
  h.undo();
  refusal(h,()=>h.paste(0,[entities[3],entities[5]],800,0));
  h.redo();
  expect(h.project).toEqual(copied);
  h.undo();
  h.undo();
  expect(h.project).toEqual(initial);
  const id=h.place(0,"switch",510,208);
  expect(id).not.toBe(lever);
  expect(h.redo()).toBeFalse();
});
test("deleting an imported object cannot recycle its identity for a new placement",()=>{
  const project=blankPuzzle();
  project.levels[0].entities[4].id="plate-1";
  const h=new History(project);
  h.remove(0,["plate-1"]);
  expect(h.place(0,"plate",144,227)).not.toBe("plate-1");
});
test("room duplication and removal retain references, independent capacities and exact snapshots",()=>{
  const h=new History(blankPuzzle());
  const second=h.addLevel(0);
  expect(h.project.levels[1].entities).toEqual(h.project.levels[0].entities);
  expect(h.project.levels[1].id).not.toBe(h.project.levels[0].id);
  h.remove(second,["c","a"]);
  const saved=h.project;
  h.removeLevel(0);
  refusal(h,()=>h.removeLevel(0));
  h.undo();
  expect(h.project).toEqual(saved);
  for(let i=2;i<8;i++) h.addLevel();
  refusal(h,()=>h.addLevel(0));
  expect(h.project.levels).toHaveLength(8);
});
test("edits cannot leak a draft, reenter history, partially apply or retire redo on refusal or no-op",()=>{
  const project=blankPuzzle(), h=new History(project);
  project.levels.length=0;
  expect(h.project.levels.length).toBe(1);
  let draft;
  h.edit("change",p=>{draft=p;p.params.motorSpeed=74;});
  draft.params.motorSpeed=55;
  expect(h.project.params.motorSpeed).toBe(74);
  h.undo();
  const before=projection(h);
  expect(h.edit("same",()=>{})).toBeFalse();
  expect(projection(h)).toEqual(before);
  refusal(h,()=>h.edit("mixed",p=>{p.name="Renamed";p.params.playerMass=8;}));
  refusal(h,()=>h.edit("nested",()=>h.redo()));
  refusal(h,()=>h.edit("identity",p=>p.id="changed"));
  refusal(h,()=>h.remove(0,["a"]));
  expect(h.redo()).toBeTrue();
});

// Independent oracle: two stacks of scalar tuples, no History, schema,
// snapshot, admission, encoding or generation helpers used for expectations.
// The unit of change is the joint displacement, width and wire assignment.
test("1,024 reproducible histories against a two-stack oracle, including over-depth branches",()=>{
  let transitions=0, refused=0;
  for(let seed=1;seed<=1024;seed++) {
    let n=seed;
    const random=()=>n=(Math.imul(n,1664525)+1013904223)>>>0;
    const h=new History(blankPuzzle());
    const past=[],future=[];
    let now=[112,56,"a"],revision=0;
    const limit=seed%32===0?320:32;
    for(let i=0;i<limit;i++) {
      const choice=random()%17;
      if (choice<3) {
        if (past.length) {future.push(now);now=past.pop();revision++;}
        h.undo();
      } else if (choice<6) {
        if (future.length) {past.push(now);now=future.pop();revision++;}
        h.redo();
      } else {
        const next=[70+random()%60,16+random()%72,["a","b"][random()>>>31]];
        if (choice===6) next[2]="c";
        if (choice===7) next[1]=0;
        if (choice===8) next[0]=-1;
        const ok=next[0]>=0 && next[1]>0 && next[2]!=="c";
        const apply=()=>h.edit("compound",p=>{
          const [, , , lever,plate,door]=p.levels[0].entities;
          lever.x=next[0];plate.w=next[1];door.links=[next[2]];
        });
        if (!ok) {assert.throws(apply);refused++;}
        else {
          apply();
          if (now.some((v,k)=>v!==next[k])) {
            past.push(now);if(past.length>64) past.shift();
            future.length=0;now=next;revision++;
          }
        }
      }
      const [, , ,a,b,c]=h.project.levels[0].entities;
      assert.deepEqual([a.x,b.w,...c.links,h.undoDepth,h.redoDepth,h.revision],
        [...now,past.length,future.length,revision],"seed "+seed+" step "+i);
      transitions++;
    }
  }
  expect(transitions).toBe(41984);
  expect(refused).toBeGreaterThan(4000);
  console.log("Foundry oracle",transitions,"transitions",refused,"refusals");
},60000);
test("bounded history retains exactly the most recent 64 compound transactions",()=>{
  const h=new History(blankPuzzle());
  for (let i=1;i<=180;i++) h.edit("move",p=>{
    p.levels[0].entities[3].x=100+i;
    p.levels[0].entities[5].links=i%2?["a","b"]:["b"];
  });
  for (let i=179;i>=116;i--) {
    expect(h.undo()).toBeTrue();
    const e=h.project.levels[0].entities;
    expect([e[3].x,e[5].links]).toEqual([100+i,i%2?["a","b"]:["b"]]);
  }
  expect(h.undo()).toBeFalse();
  for(let i=0;i<64;i++) expect(h.redo()).toBeTrue();
  expect(h.redo()).toBeFalse();
});

test("a refused save, damaged latest slot and isolated removal all preserve previously saved content",()=>{
  const map=new Map([["arcade2:sector-zero:pb:example","unchanged"]]);
  const storage={get length(){return map.size;},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),setItem:(k,v)=>map.set(k,v)};
  const lib=new Library(storage), original=blankPuzzle(), edited={...original,name:"Changed"};
  lib.save(original);
  const write=storage.setItem;
  storage.setItem=()=>{throw Error("quota");};
  expect(()=>lib.save(edited)).toThrow("quota");
  expect(lib.last()).toEqual(original);
  storage.setItem=write;
  lib.save(edited);
  expect(lib.load(original.id)).toEqual(edited);
  map.set([...map.keys()].at(-1),"{broken");
  expect(lib.last()).toEqual(original);
  expect(lib.warning).toContain("Damaged");
  lib.save(edited);
  expect(lib.list()).toEqual([{id:"proof",lab:"kinetic",name:"Changed"}]);
  lib.remove(original.id);
  expect(lib.last()).toBeNull();
  expect([...map.values()]).toEqual(["unchanged"]);
  const blocked=new Library({get length(){throw Error("unavailable");}});
  expect(()=>blocked.last()).toThrow("unavailable");
  expect(()=>blocked.save(edited)).toThrow("unavailable");
});
