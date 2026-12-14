import {test,expect} from "bun:test";
import assert from "node:assert/strict";
import {layout,rect,U} from "../breach/levels.js";
import {advanceCamera,updateCamera,playerCenter,observeCamera,MAX_ACCEL,MAX_SPEED,ZOOM_STEP} from "../breach/camera.js";

function fixture(x=600,y=360) {
  const deck = layout(0);
  const room = deck.rooms.find(r=>x*U>=r.x && x*U<r.x+r.w && y*U>=r.y && y*U<r.y+r.h);
  return {...deck,level:0,room:room.id,p:{...rect("player",x-8,y-8,16,16),vx:0,vy:0,ax:0,ay:0},
    director:{active:null},enemies:[],encounters:[]};
}

test("Fixed room hold, Follow centre and Director lead are distinct detached projections", () => {
  const s = fixture(550,330);
  s.p.ax = 1;
  s.p.vy = 3*U;
  const copy = structuredClone(s);
  const fixed = updateCamera(s,null,"fixed"), follow = updateCamera(s,null,"follow");
  const director = updateCamera(s);
  expect([fixed.cx,fixed.cy]).toEqual([600,360]);
  expect(playerCenter(s.p,follow)).toEqual({x:240,y:135});
  expect([director.cx,director.cy]).toEqual([582,342]);
  expect(s).toEqual(copy);
  const observer = observeCamera(s);
  observer.room.x = 0;
  expect(s).toEqual(copy);
  s.p.x += 11*U;
  s.p.y += 8*U;
  expect(updateCamera(s,director)).toEqual(director);
  s.p.x += 4*U;
  const next = updateCamera(s,director);
  expect(next.targetX).toBe(585);
  expect(next.cx).toBeGreaterThan(director.cx);
  expect(()=>updateCamera(s,null,"other")).toThrow();
});

test("director frames a crowd and then a boss, with bounded transitions and explicit cuts", () => {
  const s = fixture(), initial = updateCamera(s);
  s.director.active = "A";
  s.encounters.push({id:"A",boss:false});
  s.enemies = [40,120].map(x=>({...rect(String(x),590+x,350,20,20),kind:"guard",encounter:"A"}));
  const group = updateCamera(s);
  expect(group.zoom).toBeLessThan(initial.zoom);
  expect(group.cx).toBeCloseTo(600+80*.24);
  s.encounters[0].boss = true;
  s.enemies[0].kind = "warden";
  const boss = updateCamera(s);
  expect(boss.zoom).toBeLessThan(group.zoom);
  expect(boss.cx).toBe(616);
  const transition = updateCamera(s,initial);
  expect(transition.zoom).toBeCloseTo(initial.zoom-ZOOM_STEP);
  expect(Math.abs(transition.vx)).toBeLessThanOrEqual(MAX_ACCEL);
  s.level++;
  expect(updateCamera(s,initial)).toEqual({...boss,level:1});
  expect(initial).toEqual(updateCamera(fixture()));
});

test("all four arena walls remain visible on a retreat to a Survival corner", () => {
  const s = fixture(780,460);
  s.rooms = s.rooms.filter(r=>r.id===s.room);
  for (const profile of ["fixed","follow","director"]) {
    const c = updateCamera(s,null,profile);
    expect(c.x).toBeLessThanOrEqual(400);
    expect(c.y).toBeLessThanOrEqual(240);
    expect(c.x+480/c.zoom).toBeGreaterThanOrEqual(800);
    expect(c.y+270/c.zoom).toBeGreaterThanOrEqual(480);
    if (profile==="fixed") expect([c.cx,c.cy]).toEqual([600,360]);
  }
});

test("camera continuity, bounds and operator visibility across door seams, dashes and reversals", () => {
  // Constructed motion paths, independent of level geometry and movement code.
  // Sweep every room in both axes, including burst movement and lens changes.
  const deck = layout(0), epsilon = 1e-8;
  let count = 0;
  for (const axis of ["x","y"]) for (const mode of ["fixed","follow","director","switch"]) {
    let previous = null, speed = 1;
    const s = fixture();
    const high = (axis === "x" ? 1200 : 720)-20;
    let position = 20;
    for (let i=0;i<1200;i++) {
      const profile = mode === "switch" ? ["fixed","follow","director"][Math.floor(i/80)%3] : mode;
      const [x,y] = axis === "x" ? [position,360] : [600,position];
      const r = deck.rooms.find(a=>x*U>=a.x && x*U<a.x+a.w && y*U>=a.y && y*U<a.y+a.h);
      s.room = r.id;
      s.p.x = (x-8)*U; s.p.y = (y-8)*U;
      const delta = (i%90<8 ? 6 : 3)*speed;
      s.p["v"+axis] = delta*U;
      s.p["a"+axis] = (i%110<45 ? -1 : 1)*speed;
      s.director.active = i%180<65 ? "warden" : null;
      s.encounters = [{id:"warden",boss:true}];
      const c = advanceCamera(observeCamera(s),previous,profile);
      assert(c.x>=-epsilon && c.y>=-epsilon);
      assert(c.x+480/c.zoom<=1200+epsilon && c.y+270/c.zoom<=720+epsilon);
      const point = playerCenter(s.p,c);
      assert(point.x>=9 && point.x<=471 && point.y>=9 && point.y<=261,
        JSON.stringify({profile,i,x,y,point,c}));
      if (previous) {
        for (const key of ["x","y"]) {
          const v = "v"+key;
          assert(Math.abs(c[v])<=MAX_SPEED+epsilon);
          assert(Math.abs(c[v]-previous[v])<=MAX_ACCEL+epsilon);
          assert(Math.abs(c["c"+key]-previous["c"+key])<=MAX_SPEED+epsilon);
        }
        assert(Math.abs(c.zoom-previous.zoom)<=ZOOM_STEP+epsilon);
      }
      previous = c;
      position = Math.max(20,Math.min(high,position+delta));
      if (position===high || position===20) speed *= -1;
      count++;
    }
  }
  expect(count).toBe(9600);
});
