import {test,expect} from "bun:test";
import {createHash} from "node:crypto";
import {canonical,parseProject,validate,blank,compile,MAX_BYTES} from "../foundry/schema.js";
import {examples} from "../foundry/examples.js";
import {History} from "../foundry/history.js";
const project=()=>blank("sector","pier","Pier 5");
const clone=structuredClone;
const plain=()=>JSON.stringify(project());
const invalid=p=>expect(validate(p).some(d=>d.severity==="error")).toBeTrue();

test("strict text admission refuses lossy numbers, duplicate decoded members, scripts, oversized and deep data",()=>{
  for(const source of [
    plain().replace('"schema":1','"schema":2,"sch\\u0065ma":1'),
    plain().replace('"speed":512','"speed":512.00000000000000001'),
    plain().replace('"speed":512','"speed":512e0'),
    plain().replace('"x":0','"x":-0'),
    plain().replace('Pier 5','<script>alert(1)</script>'),
    plain().replace('"params":','"__proto__":{},"params":'),
    plain().replace('"params":','"assets":["https://example.invalid/tile"],"params":'),
    "[ ".repeat(20000),plain()+" ".repeat(MAX_BYTES),
    "null","[]","{}",plain().slice(0,-1)
  ]) expect(()=>parseProject(source)).toThrow();
  expect(parseProject(" ".repeat(MAX_BYTES-plain().length)+plain())).toEqual(project());
  expect(()=>parseProject(" ".repeat(MAX_BYTES-plain().length+1)+plain())).toThrow();
});
test("unknown fields, invalid tuning, level identities, dimensions, objectives and overlaps fail compilation",async()=>{
  for (const mutate of [
    p=>p.rules="flow",p=>p.compiler="?",p=>p.schema=9,p=>p.lab="toString",
    p=>p.params.buffer=13,p=>p.params.acceleration=null,p=>p.params.speed=513,
    p=>p.params.buffer=NaN,p=>p.params.buffer=-0,p=>p.params.jumpSpeed=500.1,
    p=>p.palette.sky="url(x)",p=>p.palette.accent="#nullff",p=>p.id="a/b",
    p=>p.levels.push(clone(p.levels[0])),p=>p.levels.length=0,
    (_,r)=>r.height=0,(_,r)=>r.width=3073,(_,r)=>r.entities.pop(),
    (_,r)=>r.entities.push({...r.entities[1],id:"player2"}),
    (_,r)=>r.entities.push(...Array(127).fill(r.entities[0])),
    (_,r)=>r.entities[2].id="floor",(_,r)=>r.entities[0].x=1,
    (_,r)=>r.entities[1].y++,(_,r)=>r.entities[1].h=16,(_,r)=>r.entities[2].x=36,
    (_,r)=>r.entities[0].type="patch",(_,r)=>r.entities[0].run="eval",
    (_,r)=>r.entities[0].type="constructor",(_,r)=>delete r.entities[1],
    (_,r)=>r.entities.push({type:"lift",id:"f",x:856,y:30,w:100,h:6,range:8})
  ]) {
    const p=project();
    mutate(p,p.levels[0]);
    invalid(p);
    await expect(compile(p)).rejects.toThrow();
  }
});
test("room-local typed links prohibit dangling references, cycles, duplicate wires, and cell custody aliases",()=>{
  const h=new History(blank("kinetic","circuit","Room"));
  const a=h.place(0,"switch",160,208);
  const b=h.place(0,"door",224,112);
  h.addLevel(0);
  for(const links of [[],[a,a],[b],["missing"],["exit"],["floor"],[null]]) {
    const p=clone(h.project);
    p.levels[0].entities.at(-1).links=links;
    invalid(p);
  }
  for(const id of ["world","hand","only-in-second-room"]) {
    const p=clone(h.project);
    p.levels[0].entities.at(-2).id=id;
    p.levels[0].entities.at(-1).links=[id==="only-in-second-room"?a:id];
    invalid(p);
  }
  expect(validate(h.project)).toEqual([]);
});
test("a separating wall reports an obstruction without implying general solvability",async()=>{
  const p=project();
  p.levels[0].entities.push({id:"cut",type:"solid",x:280,y:0,w:4,h:384});
  const issues=validate(p);
  expect(issues.length).toBe(1);
  expect(issues[0]).toMatchObject({level:"room",id:"cut",severity:"warning"});
  expect(issues[0].message).toContain("Unreachable");
  expect((await compile(p)).levels[0].solids.length).toBe(2);
});

// Independent recursive encoder and hashing provider for admitted data.
const encode=x=>Array.isArray(x)?"["+x.map(encode).join(",")+"]":
  x && typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+encode(x[k])).join(",")+"}":JSON.stringify(x);
const sha=x=>createHash("sha256").update(encode(x),"utf8").digest("hex");
test("canonical import preserves all authored arrays, names, colours and identities, ignores key order and whitespace",async()=>{
  for(const p of examples) {
    const a=await compile(p),{compiler,projectHash,rules,levels}=a;
    expect(canonical(p)).toBe(encode(p));
    expect(projectHash).toBe(sha(p));
    expect(a.hash).toBe(sha({compiler,projectHash,rules,levels}));
    const reversed=JSON.stringify(p,(_,v)=>v && typeof v==="object"&&!Array.isArray(v)?
      Object.fromEntries(Object.entries(v).reverse()):v,2);
    const b=await compile(parseProject(reversed));
    expect(a).toEqual(b);
    expect(parseProject(canonical(b.project))).toEqual(p);
    for(const change of [q=>q.levels.reverse(),q=>q.levels[0].entities.reverse(),
      q=>q.name="Other",q=>q.palette.accent="#000000",q=>q.id="variant"]) {
      const q=clone(p);
      change(q);
      const modified=await compile(q);
      expect(a.projectHash).not.toBe(modified.projectHash);
      expect(a.hash).not.toBe(modified.hash);
    }
  }
});
test("validation and capture precede asynchronous hashing and compiled results are deeply immutable",async()=>{
  const p=project(), before=clone(p), pending=compile(p);
  p.levels.length=0;
  p.params.speed=257;
  const a=await pending;
  expect(a.project).toEqual(before);
  expect(()=>a.levels[0].spawn[0]++).toThrow();
  expect(()=>a.project.levels[0].entities.splice(0,1)).toThrow();
  expect(a.hash).toBe((await compile(before)).hash);
  before.params.speed=257;
  const b=await compile(before);
  expect(b.levels[0].motor.speed).toBe(257);
  expect(b.hash).not.toBe(a.hash);
});
