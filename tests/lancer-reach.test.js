import {expect,test} from "bun:test";
import {experiment} from "../lancer/reach.js";
import {move} from "../lancer/flight.js";
import {create} from "../lancer/sim.js";
import {projectile} from "../lancer/patterns.js";
import {settle} from "../lancer/combat.js";

// Independent forward enumeration from a single point at t=0. No production
// collision, reachability helper, width constants or direction tables here.
// With integral precision steps and infinite strips, both endpoints must
// stay on the same strict side of each closed strip along a linear segment.
function frontier(lock,delay) {
  let cells=new Set([135*500+96]);
  const counts=[];
  for (let t=1;t<=lock+24;t++) {
    if (t>delay) {
      const next=new Set(),beam=135-(t-lock);
      for (const value of cells) {
        const x=value%500,y=Math.floor(value/500);
        for (const d of [0,1,-1,500,-500]) {
          const i=value+d,u=i%500,v=Math.floor(i/500);
          if (u<16 || u>398 || v<26 || v>246) continue;
          if (t>lock) {
            if (Math.max(x,u)>=74 && Math.min(x,u)<=118) continue;
            const a=y-beam-1,b=v-beam;
            if (Math.max(a,b)>=-6.5 && Math.min(a,b)<=6.5) continue;
          }
          next.add(i);
        }
      }
      cells=next;
    }
    if (t>=lock) counts.push(cells.size);
  }
  return {counts,cells};
}

for (const [difficulty,warning] of [["arcade",65],["expert",56],["master",48]]) {
  test(difficulty+" precision chamber agrees with independent cell enumeration and replayed witnesses",()=>{
    for (const delay of [0,15,warning-30,warning-29]) {
      const {counts,cells}=frontier(warning,delay);
      const trial=experiment(difficulty,delay);
      expect(trial.counts).toEqual(counts);
      expect(trial.count).toBe(cells.size);
      if (delay>warning-30) {
        expect(trial.path).toHaveLength(0);
        expect(cells.size).toBe(0);
        continue;
      }
      expect(trial.path).toHaveLength(warning+25);
      const last=trial.path.at(-1);
      expect(cells.has(last.x+500*last.y)).toBe(true);
      const s=create("lancer-"+difficulty+"-meridian","practice");
      for (let t=1;t<=trial.horizon;t++) {
        const a=trial.path[t-1],b=trial.path[t];
        const x=b.x-a.x,y=b.y-a.y;
        if (Math.abs(x)+Math.abs(y)>(t<=delay?0:1)) throw Error("inadmissible witness");
        if (t===warning+1) {
          projectile(s,"lock","A","field",true,96*16,135*16,38,238,0,0,1,24);
          projectile(s,"lock","B","beam",true,240*16,135*16,480,7,0,-16,1,24);
        }
        s.tick=t;
        move(s,{x,y,held:32},0);
        settle(s);
        if (s.p.x!==(b.x-3)*16 || s.p.y!==(b.y-3)*16 || s.stats.damage)
          throw Error("witness failed on tick "+t);
      }
      expect(s.bolts).toHaveLength(0);
      expect(s.p.inv).toBe(0);
    }
  });
}

test("the no-escape statement depends on the alphabet",()=>{
  // Diagonal focus moves 11/16 on each axis. Eleven diagonals and sixteen
  // rights clear both strips even after a 21-tick delay on Master.
  const s=create("wraith-master-meridian","practice");
  expect(experiment("master",21).count).toBe(0);
  for (let t=1;t<=48;t++) {
    move(s,{x:t>21?1:0,y:t>21 && t<=32?1:0,held:32},0);
  }
  projectile(s,"lock","A","field",true,96*16,135*16,38,238,0,0,1,24);
  projectile(s,"lock","B","beam",true,240*16,135*16,480,7,0,-16,1,24);
  for (let t=0;t<24;t++) { move(s,{x:0,y:0,held:32},0); settle(s); }
  expect(s.stats.damage).toBe(0);
});
