import {test,expect} from "bun:test";
import Q from "../vendor/games/qsol-input.js";
import {directory,nextIndex,padAction} from "../labs/cabinet.js";

const {BUTTON:P,GamepadReader}=Q;
function standard() {
  let pad;
  const reader=new GamepadReader({source:()=>[pad]});
  return (held=[],axes=[0,0,0,0],id="Cabinet")=>{
    pad=id?{buttons:Array.from({length:17},(_,i)=>Number(held.includes(i))),axes,id,
      connected:true,mapping:"standard",index:0}:null;
    return padAction(reader.poll(),P);
  };
}

test("Cabinet links retain the complete local URL set with separate modes and research",async()=>{
  const html=await Bun.file(new URL("../labs/index.html",import.meta.url)).text();
  const expected=["flow","platform","iron","resistance","brawler","kinetic","breach","tempest","lancer","foundry"];
  const links=[...html.matchAll(/<a href="([^"]+)" data-game="(\w+)"/g)];
  expect(links.map(m=>m[2]).sort()).toEqual(expected.sort());
  expect(Object.keys(directory).sort()).toEqual(expected);
  for(const [,href,id] of links) {
    expect(href).toBe(id==="flow"?"../index.html":"../"+id+"/index.html");
    const info=directory[id];
    expect(info.keys && info.modes && info.topic && info.experiment).toBeTruthy();
    expect(Boolean(info.pad)).toBe(id!=="foundry");
  }
});

test("Cabinet wrap preserves column on incomplete last row and has a horizontal path through all ten",()=>{
  for (const columns of [1,2,3,4,5]) {
    const indices=new Set();
    let i=0;
    for(let n=0;n<10;n++) {
      indices.add(i);
      const up=nextIndex(i,"up",10,columns);
      expect(up%columns).toBe(i%columns);
      expect(nextIndex(up,"down",10,columns)).toBe(i);
      i=nextIndex(i,"right",10,columns);
      expect(nextIndex(i,"left",10,columns)).toBe(n);
    }
    expect(indices.size).toBe(10);
    expect(i).toBe(0);
  }
});

test("Cabinet holds, rotation and simultaneous confirm consume exactly one selection until full neutral",()=>{
  const read=standard();
  const repeat=(held,axes)=>Array.from({length:180},()=>read(held,axes)).filter(Boolean);
  expect(repeat([P.DOWN])).toEqual([]); // already held at first connection
  read();
  expect(repeat([P.RIGHT,P.SOUTH])).toEqual(["right"]);
  expect(repeat([P.SOUTH])).toEqual([]);
  expect(repeat([],[-1,0])).toEqual([]);
  read();
  expect(repeat([],[0,.99])).toEqual(["down"]);
  expect(repeat([],[0,-1])).toEqual([]);
  read();
  expect(repeat([P.UP,P.DOWN,P.SOUTH])).toEqual([]);
  expect(repeat([P.SOUTH])).toEqual([]);
  read();
  expect(repeat([P.SOUTH])).toEqual(["launch"]);
});

test("Cabinet analog dead zone, hot plug and replacement all use the admitted reader",()=>{
  const read=standard();
  read();
  expect(read([],[.55,0])).toBe("");
  expect(read([],[.62,0])).toBe("right");
  read([],[.17,0]);
  expect(read([P.NORTH])).toBe("");
  read([],[.16,0]);
  expect(read([P.NORTH])).toBe("research");
  read();
  expect(read([P.WEST],[],"Second")).toBe("");
  read([],[],"Second");
  expect(read([P.WEST],[],"Second")).toBe("guide");
  read([],[],"Second");
  read([],[],"");
  expect(read([P.EAST],[],"Second")).toBe("");
  read([],[],"Second");
  expect(read([P.EAST],[],"Second")).toBe("back");
});
