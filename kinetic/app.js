import {play} from "../iron/session.js";
import * as simulation from "./sim.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as records from "./records.js";
import * as sound from "./sound.js";
import {render} from "./render.js";

const $ = id => document.getElementById(id);
const write = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};
const count = levels.LEVELS.length;

function metrics(s, dropped, pad) {
  const {p, momentum:m, balance:b} = s;
  const bodies = [p,...s.crates];
  const kinetic = bodies.reduce((sum,a) => sum + a.mass*(a.vx*a.vx + a.vy*a.vy)/2, 0);
  const machines = s.machines.map(a => {
    const signal = a.on ? "on" : "off";
    const detail = a.blocked ? " · blocked" :
      a.kind === "plate" ? " · load " + a.weight + "/" + a.load :
      a.kind === "gate" ? " · " + a.remaining + " ticks" :
      a.range ? " · Δ " + a.dx + ", " + a.dy :
      a.kind === "belt" ? " · " + a.speed : "";
    return a.id + " " + signal + detail;
  });
  return [
    "Tick " + s.tick + " · stage " + s.localTick,
    "kinetic / schema 6 / " + s.rules,
    s.profile + " / " + s.category,
    "",
    "MOTION · " + levels.U + " units/px",
    "Position     " + p.x + ", " + p.y,
    "Velocity     " + p.vx + ", " + p.vy + " /tick",
    "Motor + g    " + p.ax + ", " + p.ay,
    "Field Δv     " + p.forceX + ", " + p.forceY,
    "Impulse mΔv  " + p.mass*p.impulseX + ", " + p.mass*p.impulseY,
    "Mass " + p.mass + " · drag " + p.friction,
    "Grounded " + p.grounded + " · " + (p.support ?? "air"),
    "Contact " + (p.contacts.join(", ") || "—"),
    "Coyote " + p.coyote + " · buffer " + p.buffer,
    "Corrections " + s.corrections,
    ...s.crates.map(c => c.id + " on " + (c.support ?? "air") + " · v " + c.vx + ", " + c.vy),
    "Last push · horizontal momentum",
    m ? m.before + " → " + m.after + " · residual " + m.residual : "—",
    "Σ mv²/2 " + kinetic,
    "Operator + crates · game units",
    "",
    "CELL CUSTODY · " + s.transfers + " transfers",
    "World " + b.world + " · hand " + b.hand + " · sockets " + b.sockets + " = " + b.total,
    ...s.cells.map(c => c.id + " → " + c.owner),
    "",
    "CONSTRAINTS & SIGNALS",
    ...machines,
    "Recent changes",
    ...s.transitions,
    "",
    "Resets " + s.resets + " · rewinds " + s.rewinds,
    "Checkpoints " + s.checkpoints + " · deaths " + s.deaths,
    "Assists " + s.assists + " · history " + s.historyDepth,
    "Pad " + (pad.armed ? "armed" : pad.connected ? "neutral required" : "none"),
    "Frame time dropped " + dropped.toFixed(3) + " s"
  ].join("\n");
}

// The shared session rewrites its keyboard legend after each remap.
function shortcut(label) {
  const index = Object.keys(extra.groups).indexOf(label);
  return label + " [" + $("quick").children[index].querySelector("kbd").textContent + "]";
}

function report(s) {
  const challenge = s.category === "challenge";
  const rooms = levels.rooms(s.category);
  const stage = rooms[s.level].name;
  write("stage", "0" + (s.level+1) + " · " + stage);
  write("plans", "Blueprints " + s.secrets + "/" + rooms.length + (s.blueprint.taken ? " ✓" : ""));
  if (s.ended) {
    const complete = s.secrets === rooms.length;
    const ending = challenge ?
      (complete ? "Both bonus blueprints recovered. The workshop is back online." : "Workshop restored. Look for a blueprint in each room.") :
      (complete ? "All blueprints recovered. The core turns again." : "The core turns again. Find the lost blueprints on the upper routes.");
    if (challenge && $("status").textContent === "Campaign clear") {
      write("banner","Challenge clear");
      write("status","Challenge clear");
    }
    write("objective", s.ended === "won" ? ending : "Restart the run to try again.");
    write("prompt", "");
    return;
  }
  const disqualified = records.CATEGORIES.includes(s.category) && s.assists;
  write("objective", s.objective);
  const actions = [];
  if (s.prompt) actions.push(shortcut("Use") + " · " + s.prompt);
  if (s.balance.hand) actions.push(s.canDrop ? shortcut("Drop") + " · cell" : "Carrying cell");
  write("prompt", actions.join(" / ") || (disqualified ? "Assist requested · no record" : ""));
  if (disqualified) write("note","Assist requested · restart for a record");
  if (s.category === "practice") write("history", s.historyDepth + " snapshots · " + s.rewinds + " rewinds");
}

const extra = {
  metrics, present:report,
  groups:{
    Move:["left","right"], Run:["run"], Jump:["jump"], Use:["use"], Drop:["drop"],
    "Reset stage":["reset"], Rewind:["rewind"], "Next stage":["next"], Pause:["pause"]
  },
  tips:{
    campaign:"Restore power across six stages. Explore for blueprints and reset a stage if you get stuck.",
    practice:"Try any stage. Use Next stage to cycle through the workshop. Records are disabled.",
    challenge:"Solve two bonus rooms. Find a blueprint in each for an extra challenge. Records are disabled.",
    any:"Finish on one life. Blueprints are optional. Assist commands void your record.",
    100:"Find one blueprint per stage and finish on one life. Assist commands void your record."
  },
  missed:s => s.assists ? "Assist requested · ineligible" : "Objectives missed · " + s.secrets + "/" + count,
  onReset({category}) {
    document.body.dataset.mode = category;
    const race = records.CATEGORIES.includes(category);
    document.body.toggleAttribute("data-race", race);
    $("competitive").hidden = !race;
    document.querySelector(".splits").hidden = category === "practice" || category === "challenge";
    $("workshop").hidden = category !== "challenge";
    $("campaignGoal").hidden = category === "challenge";
    $("bonusGoal").hidden = category !== "challenge";
  },
  padMenu(pad, P, start) {
    const d = pad.direction(.5);
    if (d.up !== d.down) {
      const modes = $("runmode");
      modes.selectedIndex = (modes.selectedIndex + modes.length + (d.down ? 1 : -1)) % modes.length;
      modes.dispatchEvent(new Event("change"));
    } else if (pad.pressed(P.SOUTH)) start();
  }
};

// Redraw the most recent detached view when the map changes during a pause.
let lastView;
function paint(ctx,s,ghost) {
  lastView = [ctx,s,ghost];
  render(ctx,s,ghost,{map:$("map").checked});
}
function refocus() {
  if ($("status").textContent === "Running") $("world").focus({preventScroll:true});
}
$("map").addEventListener("change", () => {
  if (lastView) paint(...lastView);
  refocus();
});
$("lab").addEventListener("toggle", refocus);
$("manual").addEventListener("toggle", () => {
  if ($("manual").open && $("status").textContent === "Running") $("start").click();
});

// Sound only observes the level and a copy of this tick's event names.
const audio = {
  toggleSound:sound.toggleSound, playing:sound.playing,
  effects({level},s) {
    sound.effects({level}, {level:s.level,tick:s.tick,ended:s.ended,events:[...s.events]});
  }
};
play({simulation, input, levels, presentation:{render:paint}, sound:audio, records, lab:"kinetic", extra});
