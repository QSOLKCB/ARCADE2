import {test,expect} from "bun:test";
import {blank,compile,canonical} from "../foundry/schema.js";
import {record,verify,witness,compare,parseReplay,MAX_REPLAY_BYTES} from "../foundry/replay.js";
import {Transport} from "../foundry/transport.js";
import {History} from "../foundry/history.js";
import {examples} from "../foundry/examples.js";
import {route} from "../scripts/foundry-routes.js";
import {verifyRun} from "../platform/speedrun.js";
import {verifyRun as verifyKinetic} from "../kinetic/records.js";

const idle={x:0,held:0,pressed:0};
const key=(t,code,down=true,flags={})=>t.key({code,type:down?"keydown":"keyup",...flags});

for (const example of examples) {
  test(example.lab+" playtest on a frozen revision, frame partitions, full reconstruction and PB refusal",async()=>{
    const doc=new History(example), c=await compile(doc.project);
    const inputs=route(example.id);
    const expected=await record(c,0,inputs);
    const t=new Transport(c,0,expected);
    doc.edit("move spawn",p=>p.levels[0].entities.find(e=>e.type==="spawn").x++);
    const changed=await compile(doc.project);
    const receipt=await verify(c,parseReplay(canonical(expected)));
    expect(receipt.ended).toBe("won");
    expect(Object.isFrozen(receipt.inputs[0])).toBeTrue();
    await expect(verify(changed,expected)).rejects.toThrow();
    expect(()=>new Transport(changed,0,receipt)).toThrow();
    expect(()=>new Transport(c,0,structuredClone(expected))).toThrow();
    expect(()=>new Transport(c,1,receipt)).toThrow();
    expect(()=>new Transport(structuredClone(c))).toThrow();
    await expect(verifyRun(receipt,"any")).rejects.toThrow();
    await expect(verifyKinetic(receipt,"any")).rejects.toThrow();
    for (const n of [1,5,13]) {
      t.restart();
      t.frame(0);
      key(t,"KeyA");
      for(let at=n;at<=expected.tick+n;at+=n) {
        t.frame(at*1000/60);
        const copy=t.view();
        copy.entities[0].x=-1;
      }
      expect(t.ended).toBe("won");
      expect(t.paused).toBeTrue();
      expect(await t.finish()).toEqual(expected);
    }
  });
  test(example.lab+" quick edges, pause, restart, no editor shortcuts or held-key leaks",async()=>{
    const t=new Transport(await compile(example));
    t.frame(0);
    key(t,"Space");key(t,"Space",false);
    key(t,"KeyD",true,{ctrlKey:true});
    t.frame(20);
    expect(t.inputs[0]).toEqual({...idle,pressed:1});
    key(t,"KeyD",false);key(t,"KeyD");
    t.frame(40);
    expect(t.inputs.at(-1).x).toBe(1);
    t.pause();
    key(t,"Space");
    t.frame(4500);
    expect(t.tick).toBe(2);
    t.resume();t.frame(4800);
    key(t,"Space",true,{repeat:true});
    key(t,"KeyD",true,{repeat:true});
    t.frame(4820);
    expect(t.inputs.at(-1)).toEqual(idle);
    key(t,"KeyD",false);
    key(t,"KeyD");
    t.frame(4840);
    expect(t.inputs.at(-1).x).toBe(1);
    t.restart();t.frame(5000);t.frame(5020);
    expect(t.inputs).toEqual([idle]);
  });
}

test("input integrity binds rejected taps too, forbids unknown fields and trailing commands",async()=>{
  const c=await compile(examples[0]);
  const a=await record(c,0,[idle]), b=await record(c,0,[{...idle,pressed:16}]);
  expect(a.result).toBe(b.result);
  expect(a.hash).not.toBe(b.hash);
  for (const change of [{schema:2},{rules:"a2-002-v2"},{compiler:"legacy"},{hash:b.hash},{tick:3},
      {ended:"won"},{level:"apex"},{inputs:b.inputs},{extra:true},{result:""},{index:-1},
      {inputs:[{...idle,pressed:8}]},{inputs:[{...idle,code:"KeyR"}]}])
    await expect(verify(c,{...a,...change})).rejects.toThrow();
  await expect(record(c,0,[...route(examples[0].id),idle])).rejects.toThrow();
  await expect(record(c,0,Array(54001).fill(idle))).rejects.toThrow();
  expect(()=>parseReplay(" ".repeat(MAX_REPLAY_BYTES+1))).toThrow();
  const inputs=[{...idle}];
  const pending=record(c,0,inputs);
  inputs[0].x=1;
  expect(await pending).toEqual(a);
});
test("A/B uses the same commands under two movement profiles and no stale witness",async()=>{
  const original=blank("sector","pier","Pier");
  const a=await compile(original);
  original.params.speed=256;
  const b=await compile(original);
  const inputs=Array.from({length:440},()=>({...idle,x:1}));
  const [before,after]=await compare(a,b,0,inputs);
  expect(before.ended).toBe("won");
  expect(after.ended).toBeNull();
  expect(before.x).toBeGreaterThan(after.x);
  expect((await witness(a,0,inputs.slice(0,before.tick))).reachable).toBeTrue();
  expect((await witness(b,0,inputs)).reachable).toBeNull();
  await expect(compare(a,await compile(examples[1]),0,inputs)).rejects.toThrow();
});
