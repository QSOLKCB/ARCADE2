import {test,expect} from "bun:test";
import {examples} from "../foundry/examples.js";
import {freeze} from "../foundry/data.js";
import {LABS,compile} from "../foundry/schema.js";
import {view,advance,start} from "../foundry/adapters.js";
import {placement,transform,drawIcon} from "../foundry/canvas.js";
import {scene,visible} from "../foundry/scene.js";
import {route} from "../scripts/foundry-routes.js";

// An independent drawing sink checks numeric arguments and records commands.
// Browser checks separately exercise actual rasterisation and DOM events.
function sink() {
  let count=0,stack=0;
  const point=(...args)=>{
    if(args.some(a=>!Number.isFinite(a))) throw Error("Non-finite draw coordinate");
    count++;
  };
  const ctx={
    fillRect:point,scale:point,translate:point,rect:point,clip(){},beginPath(){},
    save(){stack++;},restore(){if(--stack<0)throw Error("Unbalanced state");},
    createLinearGradient(){return {addColorStop(){}};}
  };
  return {getContext:()=>ctx,result:()=>({count,stack})};
}

test("Foundry renders frozen editor, palette and playtest snapshots for both adapters",async()=>{
  for(const project of examples) {
    const c=await compile(project);
    const art=sink(),ctx=art.getContext();
    for(const type of Object.keys(LABS[project.lab].types))drawIcon(art,type,project);
    for(const [index,level] of project.levels.entries()) {
      const state=start(c,index);
      scene(ctx,project,level,level.entities);
      const inputs=route(project.id,index);
      for(const [n,i] of inputs.entries()){
        advance(state,i);
        if(n%103===0||n===inputs.length-1) {
          const frame=freeze(view(state));
          scene(ctx,project,level,frame.entities,frame.tick);
        }
      }
      expect(state.ended).toBe("won");
    }
    expect(art.result().stack).toBe(0);
    expect(art.result().count).toBeGreaterThan(0);
  }
});

test("Foundry placement keeps feet on machinery and respects snap bypass",()=>{
  const room=examples[1].levels[0];
  const a={type:"cell",w:14,h:14};
  expect(placement(room,a,{x:90,y:225},8)).toEqual({...a,x:80,y:218});
  expect(placement(room,a,{x:90,y:225},0)).toEqual({...a,x:83,y:218});
  const b={type:"plate",w:56,h:5};
  expect(placement(room,b,{x:230,y:227},8).y).toBe(227);
  expect(placement(room,b,{x:230,y:227},0).y).toBe(225);
  expect(placement(room,b,{x:230,y:100},8).y).toBe(96);
});

test("Foundry previews keep a rigid drag, independent resize axes and immutable wiring",()=>{
  const room=examples[1].levels[0];
  const parts=room.entities.filter(a=>["switch","plate","door"].includes(a.type));
  const {entities}=structuredClone(room);
  const moved=transform(room,parts,null,{x:15,y:-12.5},8);
  expect(moved).toEqual(parts.map(({id,x,y})=>({id,x:x+16,y:y-16})));
  const gate=parts.find(a=>a.type==="door");
  expect(transform(room,[gate],"h",{x:9,y:9},8)).toEqual([{id:gate.id,w:gate.w,h:gate.h+8}]);
  expect(transform(room,[gate],"wh",{x:2.25,y:-4.25},0)).toEqual([{id:gate.id,w:gate.w+2,h:gate.h-4}]);
  expect(room.entities).toEqual(entities);
});

test("Foundry hides transferred cells and paints the player above terrain",()=>{
  const data=freeze([{type:"player"},{type:"cell",owner:"hand"},{type:"cell",owner:"socket"},
    {type:"cell",owner:"world"},{type:"solid"}]);
  expect(visible(data)).toEqual([data[4],data[3],data[0]]);
});
