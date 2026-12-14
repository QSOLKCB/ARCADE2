import {DIFFICULTIES,U} from "./levels.js";
import {contact,rect} from "./flight.js";

// Independent Practice chamber, centre at (96,135). Hold precision. Only
// idle and cardinal commands are admitted. The two locks have equal delay.
// Count distinct safe terminal positions, not histories or safe endpoints
// of paths that passed through damage. No part of this search advances play.
const commands=[[0,0],[1,0],[0,1],[-1,0],[0,-1]];
export function experiment(difficulty="arcade",reaction=15) {
  const cfg=DIFFICULTIES[difficulty];
  if (!cfg || !Number.isInteger(reaction) || reaction<0 || reaction>89) throw Error("chamber settings");
  const warning=cfg.warning+22,horizon=warning+24;
  const player=rect("pilot","pilot",93,132,6,6);
  const column=rect("column","field",77,16,38,238);
  const beam=rect("sweep","beam",0,131.5,480,7);
  beam.vy=-U;
  const key=(x,y)=>y*480+x;
  // Before release any shortest rectilinear route in the box is legal.
  // Enumerate its complete Manhattan ball after the reaction delay.
  const radius=Math.max(0,warning-reaction);
  let reachable=new Map();
  for (let dx=-radius;dx<=radius;dx++) {
    const span=radius-Math.abs(dx);
    for (let dy=-span;dy<=span;dy++)
      reachable.set(key(96+dx,135+dy),{x:96+dx,y:135+dy});
  }
  const counts=[reachable.size];
  for (let t=1;t<=24;t++) {
    beam.y+=beam.vy;
    const next=new Map();
    for (const from of reachable.values()) {
      for (const [dx,dy] of commands) {
        if (reaction>=warning+t && (dx || dy)) continue;
        const x=from.x+dx,y=from.y+dy;
        if (x<16 || x>398 || y<26 || y>246 || next.has(key(x,y))) continue;
        player.x=(x-3)*U; player.y=(y-3)*U;
        player.vx=dx*U; player.vy=dy*U;
        if (contact(player,column)!==Infinity || contact(player,beam)!==Infinity) continue;
        next.set(key(x,y),{x,y,from});
      }
    }
    reachable=next;
    counts.push(next.size);
  }
  const path=[];
  // Prefer a short, readable path holding out of both lanes.
  let end=reachable.get(key(119,142))??reachable.values().next().value;
  if (end) {
    while (end.from) { path.unshift({x:end.x,y:end.y}); end=end.from; }
    const approach=[{x:96,y:135}];
    while (approach.length<=warning) {
      const {x,y}=approach.at(-1);
      const go=approach.length>reaction;
      approach.push({x:x+(go?Math.sign(end.x-x):0),y:y+(go && x===end.x?Math.sign(end.y-y):0)});
    }
    path.unshift(...approach);
  }
  return {difficulty,warning,horizon,reaction,count:reachable.size,counts,path};
}

export function drawExperiment(ctx,result) {
  const scale=2;
  ctx.save();
  ctx.fillStyle="#050b20"; ctx.fillRect(0,0,480,270);
  ctx.translate(240,130); ctx.scale(scale,scale); ctx.translate(-96,-135);
  ctx.fillStyle="#562340"; ctx.fillRect(77,0,38,270);
  ctx.fillStyle="#ad395c"; ctx.fillRect(0,131.5,480,7);
  ctx.fillStyle="#662347"; ctx.fillRect(0,107.5,480,24);
  ctx.strokeStyle="#ff9281"; ctx.strokeRect(0,107.5,480,31);
  ctx.fillStyle="#fff396";
  for (const p of result.path) ctx.fillRect(p.x-1,p.y-1,2,2);
  ctx.fillStyle="#ffffff"; ctx.fillRect(93,132,6,6);
  const last=result.path.at(-1);
  if (last) { ctx.fillStyle="#5bffe1"; ctx.fillRect(last.x-3,last.y-3,6,6); }
  ctx.restore();
  ctx.fillStyle="#ecffff"; ctx.font="14px monospace";
  ctx.fillText("Precision · cardinal or idle · 2× detail",12,22);
  ctx.fillText("Delay "+result.reaction+"t   Lock "+result.warning+"t   Sweep 24t ↑",12,251);
}
