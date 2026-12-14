import {play} from "../iron/session.js";
import * as simulation from "./sim.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as records from "./records.js";
import * as sound from "./sound.js";
import {render, portrait} from "./render.js";

const $ = id => document.getElementById(id);
const refocus = () => {
  if ($("status").textContent === "Running") $("world").focus({preventScroll:true});
};
const write = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};
const crew = {
  juno:["Striker", "#ff9269", "Balanced reach and reliable combos."],
  raven:["Acrobat", "#bf9aff", "Fast footwork and double aerial hits."],
  titan:["Enforcer", "#ffd46e", "Long reach, big throws, slow recovery."]
};
for (const id of records.PROFILES) {
  $("profile").add(new Option(id, id));
  const button = document.createElement("button");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  portrait(canvas.getContext("2d"), id);
  button.append(canvas, id);
  button.title = "Changing fighter resets your run.";
  button.dataset.profile = id;
  button.style.setProperty("--accent", crew[id][1]);
  button.onclick = () => {
    if ($("profile").value !== id) {
      $("profile").value = id;
      $("profile").dispatchEvent(new Event("change"));
    } else refocus();
  };
  $("crew").append(button);
}

const tapes = levels.LEVELS.length * 2;
const tips = [
  "Line up your feet with theirs. Hold Light, then finish with Heavy or Kick.",
  "Watch the live rail. Step up the platform when it lights up.",
  "Move out of the crane shadows. Grab a crate and throw it down the lane.",
  "Smash market stalls to find food. Step clear of the steam vents.",
  "Conveyors pull both ways. Dodge across a vent before the flames rise.",
  "Laser gates sweep the halls. Dodge or take the long way round."
];
const weakness = {
  counter:"Block a hit, then tap Light to counter.",
  launcher:"Hold Up and use Heavy to launch.",
  air:"Jump, then attack while airborne.",
  juggle:"Use Up + Heavy followed by Light to juggle.",
  throw:"Grab during recovery, then Heavy to throw.",
  rear:"Turn your back, then Guard + Kick for a rear strike."
};
function briefing(s) {
  if (s.category === "survival") return s.ended ?
    ["Sign off", "Wave " + s.wave + " · " + s.stats.kills + " defeated · " + s.score + " points"] :
    ["Survival", "Keep moving. Use Special at full power to clear the crowd."];
  if (s.ended === "won") return s.secrets === tapes ?
    ["Live wire", "Every tape goes live. The city hears who ordered the blackout. The streets light up."] :
    ["Static", "Our signal is back. " + s.secrets + " of " + tapes + " tapes aired. Part of the story is still missing."];
  if (s.ended) return ["Off air", "Signal lost in " + levels.LEVELS[s.level].name + ". Restart to try again."];
  if (s.p.grab) return ["Clinch", "Light to knee. Heavy or Grab to throw."];
  if (s.enemies.some(e => e.boss)) {
    const stage = levels.LEVELS[s.level];
    return [stage.boss, weakness[stage.weakness] + " Weak spot · 1.5× damage."];
  }
  if (s.p.weapon) {
    const held = s.items.find(i => i.id === s.p.weapon);
    return [held.kind, held.kind === "crate" ? "Light or Grab to throw the crate." :
      "Use Light to strike or Grab to throw the item."];
  }
  return ["Radio 0" + (s.level+1), tips[s.level]];
}

function pose(p) {
  if (!p.hp) return "KO";
  if (p.heldBy) return "held by #" + p.heldBy;
  if (p.down) return "knocked down";
  if (p.stun) return "hitstun";
  if (p.dodge) return "dodge";
  if (p.attack) {
    const a = p.attack;
    return a.age < a.startup ? "startup" : a.age < a.startup + a.active ? "active" : "recovery";
  }
  if (p.grab) return "clinch";
  if (p.guard) return "guard";
  if (!p.grounded) return "airborne";
  return p.run >= 16 ? "running" : p.vx || p.vy ? "moving" : "ready";
}
function metrics(s, dropped, pad) {
  const {p, stats:t} = s, a = p.attack;
  const enemy = s.enemies.find(e => e.id === s.reservation);
  return [
    "Tick " + s.tick + " · Action clock " + s.time,
    "State    " + pose(p) + " · Hitstop " + s.hitstop,
    "Attack   " + (a ? "#" + a.id + " " + a.key + " · age " + a.age : "—"),
    a ? "Startup " + a.startup + " / Active " + a.active + " / Recovery " + a.recovery : "Startup — / Active — / Recovery —",
    "Buffer   " + (s.buffer ? s.buffer.key + " · " + s.buffer.due + "–" + s.buffer.until : "—"),
    "Accepted " + t.accepted + " · Rejected " + t.rejected,
    "Executed " + t.executed + " · Expired " + t.expired,
    "Last     " + (t.last || "—"),
    "Expiry   " + (t.expiry || "—"),
    "Combo    " + t.combo + " · Best " + t.bestCombo,
    "Damage   " + t.damage + " dealt · " + t.received + " received",
    "Hits     " + t.hits + " · Blocks " + t.blocks,
    "Interruptions " + t.interruptions + " · Knockdowns " + t.knockdowns,
    "Reservation " + (enemy ? "1/1 · #" + enemy.id + " " + enemy.name : "0/1"),
    "Pad      " + (pad.armed ? "armed" : pad.connected ? "neutral required" : "none"),
    "Dropped  " + dropped.toFixed(3) + " s",
    "Replay   street-reckoning / schema 5",
    s.rules + " / " + s.profile + " / " + s.category
  ].join("\n");
}

function cycle(id, delta) {
  const select = $(id);
  select.selectedIndex = (select.selectedIndex + delta + select.length) % select.length;
  select.dispatchEvent(new Event("change")); // Reset requires neutral before the next menu or gameplay action.
}

const extra = {
  metrics,
  padMenu(pad, P, start) {
    const d = pad.direction(.5);
    if (d.left !== d.right) cycle("profile", d.right ? 1 : -1);
    else if (d.up !== d.down) cycle("runmode", d.down ? 1 : -1);
    else if (pad.pressed(P.SOUTH)) start();
  },
  groups:{
    Move:["up","left","down","right"], Light:["light"], Heavy:["heavy"], Kick:["kick"],
    Jump:["jump"], Guard:["guard"], Dodge:["dodge"], "Grab / use":["grab"], Special:["special"], Pause:["pause"]
  },
  tips:{
    campaign:"Six districts. Two spare lives. Find the tapes for the full story.",
    practice:"Respawn at each encounter. Personal bests are disabled.",
    survival:"Face escalating waves in one arena. Stay on your feet as long as you can.",
    any:"Beat all six bosses and exit on one life. Tapes are optional.",
    100:"Collect both tapes in each district and finish on one life."
  },
  missed:s => "Objectives missed · " + s.secrets + " of " + tapes + " tapes",
  onReset({profile, category}) {
    for (const el of $("crew").children) el.setAttribute("aria-pressed", String(profile === el.dataset.profile));
    const [role, accent, detail] = crew[profile];
    const strong = document.createElement("b");
    strong.textContent = role;
    $("style").style.setProperty("--accent", accent);
    $("style").replaceChildren(strong, " · " + detail);
    $("competitive").hidden = !records.CATEGORIES.includes(category);
    $("survival").hidden = category !== "survival";
    document.querySelector(".splits").hidden = category === "survival";
  },
  present(s) {
    const [channel, text] = briefing(s);
    write("channel", channel);
    write("brief", text);
    if (s.category === "survival") {
      write("wave", "Wave " + s.wave + " · " + s.stats.kills + " defeated · " + s.score + " points");
    }
  }
};

if (matchMedia("(prefers-reduced-motion: reduce)").matches) $("shake").checked = $("flashes").checked = false;
const presentation = {
  render(ctx, s, ghost) {
    render(ctx, s, ghost, {shake:$("shake").checked, flashes:$("flashes").checked});
  }
};
$("lab").addEventListener("toggle", refocus);
for (const id of ["shake", "flashes"]) $(id).addEventListener("change", refocus);
$("moves").addEventListener("toggle", () => {
  if ($("moves").open && $("status").textContent === "Running") $("start").click();
});
play({simulation, input, levels, presentation, sound, records, lab:"street-reckoning", extra});
