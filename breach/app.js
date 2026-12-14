import {play} from "../iron/session.js";
import * as simulation from "./sim.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as records from "./records.js";
import * as sound from "./sound.js";
import {render} from "./render.js";
import {account} from "./director.js";
import {observeCamera,advanceCamera,playerCenter} from "./camera.js";

const $ = id => document.getElementById(id);
function write(id,text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}
const {U,LEVELS} = levels;
const count = 2*LEVELS.length;
const number = n => n.toFixed(1);
const pair = (x,y) => number(x)+" / "+number(y);
const list = ids => ids.join(", ") || "—";
let camera, center, lastView, comparison;

function metrics(s,dropped,pad) {
  const {p,director:d,visibility:v} = s;
  const e = s.encounters.find(e => e.id === d.active);
  const costs = e && account(s,e);
  const b = camera.bounds;
  const other = comparison?.director;
  return [
    "breach · schema 7 · "+s.rules,
    s.profile+" / "+s.category,
    "Tick "+s.tick+" · deck "+s.localTick,
    "Last SHA-256 "+($("receipt").textContent || "available on export"),
    "",
    "PACING · "+d.state,
    "Since "+d.since+" · remaining "+d.remaining,
    d.reason,
    "Last duration "+d.lastDuration,
    "Recovery "+d.recovery+" ticks",
    "Pressure "+d.pressure+" · damage "+d.recentDamage,
    "HP "+p.hp+" · ammo "+p.ammo+" · cells "+p.cells,
    ...d.transitions,
    "",
    "ENCOUNTERS · "+d.totalCompleted+" clear",
    "Active "+(d.active ?? "—"),
    "Waiting "+list(s.encounters.filter(a => a.status === "dormant").map(a => a.id)),
    "Settled "+list(s.encounters.filter(a => a.settled).map(a => a.id)),
    "Spawn refusals "+d.refusals,
    "Budget "+(costs?.total ?? 0)+" / "+(e?.budget ?? 0),
    "Active "+(costs?.active ?? 0)+" · reserved "+(costs?.reserved ?? 0)+" · pending "+(costs?.pending ?? 0),
    ...(e ? ["Warning "+e.warning+" · spent "+e.spent,
      ...e.reserved.map(a => a.id+" "+a.kind+" due "+a.due),
      ...e.pending.map(a => a.id+" "+a.kind+" queued")] : []),
    "",
    "VISIBILITY · authoritative px",
    "Origin "+pair(v.x/U,v.y/U),
    "Extent "+pair(v.w/U,v.h/U),
    "CAMERA · "+camera.profile,
    "Centre "+pair(camera.cx,camera.cy),
    "Target "+pair(camera.targetX,camera.targetY),
    "X bounds "+pair(b.left,b.right),
    "Y bounds "+pair(b.top,b.bottom),
    "Zoom "+camera.zoom.toFixed(3),
    "Frame time dropped "+dropped.toFixed(3)+" s",
    "Pad "+(pad.armed ? "armed" : pad.connected ? "neutral required" : "none"),
    ...(other ? ["","COMPARISON · "+comparison.profile,
      "Tick "+comparison.tick+" · deck "+(comparison.level+1),
      (comparison.ended || other.state)+" · "+(other.active ?? "—"),
      other.reason,
      "HP "+comparison.p.hp+" · ammo "+comparison.p.ammo,
      "Pressure "+other.pressure+" · clear "+other.totalCompleted,
      ...other.transitions] : [])
  ].join("\n");
}

function present(s) {
  const survival = s.category === "survival";
  const room = s.rooms.find(r => r.id === s.room);
  write("stage",survival ? "Survival" : "0"+(s.level+1)+" / "+LEVELS[s.level].name);
  write("room",room.name);
  write("evidence",survival ? "Wave "+s.director.wave : "Logs "+s.secrets+"/"+count);
  write("field",s.kills+" kills · "+s.score+" points · "+s.director.totalCompleted+" encounters");
  const use = $("quick").querySelectorAll("span")[3].querySelector("kbd").textContent;
  const ending = s.ended === "won" ?
    "Orison evacuated. "+s.secrets+" of "+count+" recordings recovered." :
    (survival ? "Wave "+s.director.wave+" · "+s.score+" points. " : "")+"Restart to try again.";
  write("objective",s.ended ? ending : s.objective);
  write("prompt",!s.ended && s.prompt ? "["+use+"] "+s.prompt : "");
  write("story",s.message || "");
  if (s.assists && records.CATEGORIES.includes(s.category)) write("note","Assist requested · ineligible");
}

function padMenu(pad,P,start) {
  const d = pad.direction(.5);
  const delta = Number(d.down)-Number(d.up);
  const horizontal = Number(d.right)-Number(d.left);
  if (delta || horizontal) {
    const menu = $(delta ? "runmode" : "profile");
    menu.selectedIndex = (menu.selectedIndex+menu.length+(delta || horizontal)) % menu.length;
    menu.dispatchEvent(new Event("change"));
  } else if (pad.pressed(P.SOUTH)) start();
}

const extra = {
  metrics,present,padMenu,
  groups:{
    Move:["up","left","down","right"], Aim:["aimLeft","aimUp","aimDown","aimRight"],
    Fire:["fire"], Use:["use"], Swap:["swap"], Dash:["dash"], "Next deck":["next"], Pause:["pause"]
  },
  tips:{
    campaign:"Clear six decks with two spare lives. Hold Fire to auto-aim or use the arrows to aim independently.",
    practice:"Try any deck with automatic repairs. Next deck cycles through the mission list.",
    survival:"Hold the arena against successive waves. No personal bests.",
    any:"Clear all six decks in one life. Logs are optional. A Practice command voids your record.",
    100:"Recover all twelve logs and escape in one life. A Practice command voids your record."
  },
  missed:s => s.assists ? "Assist requested · ineligible" : "Missing recordings · "+s.secrets+"/"+count,
  onReset(s) {
    document.body.dataset.mode = s.category;
    $("competitive").hidden = !records.CATEGORIES.includes(s.category);
    document.querySelector(".splits").hidden = s.category === "survival" || s.category === "practice";
    $("telemetry").hidden = !document.querySelector(".splits").hidden;
    lastView = null;
    camera = advanceCamera(observeCamera(s),null,$("camera").value);
    center = playerCenter(s.p,camera);
    comparison = $("compare").checked ?
      simulation.create(s.profile === "authored" ? "adaptive" : "authored", s.category) : null;
  }
};

// Keep the session clock, device lifecycle, PB verifier and playback path
// shared with earlier campaigns. Neither observer can write into the run.
function step(s,frame) {
  simulation.step(s,frame);
  camera = advanceCamera(observeCamera(s),camera,$("camera").value);
  if (comparison && !comparison.ended) simulation.step(comparison,{...frame});
}

function paint(ctx,s,ghost) {
  lastView = [ctx,s,ghost];
  center = playerCenter(s.p,camera);
  render(ctx,s,ghost,{camera,map:$("map").checked,shake:$("shake").checked,flashes:$("flashes").checked});
}

function refocus() {
  if ($("status").textContent === "Running") $("world").focus({preventScroll:true});
}
for (const id of ["map","camera","shake","flashes"]) $(id).addEventListener("change", () => {
  if (lastView) {
    if (id === "camera" && !["Running","Verified replay"].includes($("status").textContent)) {
      camera = advanceCamera(observeCamera(lastView[1]),null,$("camera").value);
    }
    paint(...lastView);
  }
  refocus();
});
$("lab").addEventListener("toggle",refocus);
$("manual").addEventListener("toggle", () => {
  if ($("manual").open && ["Running","Verified replay"].includes($("status").textContent)) $("start").click();
});

const audio = {
  toggleSound:sound.toggleSound,playing:sound.playing,
  effects({level},s) {
    const source = s.enemies.find(e => e.flash) ?? s.enemies[0] ?? s.p;
    const pan = Math.max(-1,Math.min(1,(source.x-s.p.x)/(160*U)));
    sound.effects({level},{level:s.level,tick:s.tick,ended:s.ended,events:[...s.events],state:s.director.state,pan});
  }
};
play({simulation:{...simulation,step},input,levels,presentation:{render:paint,playerCenter:()=>center},
  sound:audio,records,lab:"breach",extra});
