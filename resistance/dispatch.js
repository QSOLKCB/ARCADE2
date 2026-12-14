import {LOCKERS, WEAPONS, unavailable} from "./combat.js";
import {LEVELS, GROUND} from "./levels.js";

const $ = id => document.getElementById(id);
const set = (id,text) => {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
};
const N = LEVELS.length;
const crews = ["Mira","Sol","Lio","Anya","Jade","Finn","Ivo"];
const signals = [
  "Climb the dock ladder to find Mira. Her radio can reach the other cells.",
  "Sol is captive beyond the checkpoint. Ride the lift to the east exit.",
  "Lio rewired the relay. Double back on the high catwalk to reach his cell.",
  "Anya is above the glass works. Clear the air patrol and scale the summit.",
  "Follow the furnace ladders to Jade. Watch for the engine above the deck.",
  "Find Finn on the upper cooling line. Ride the east lift to the signal room.",
  "Ivo has the shutdown codes. Free him and climb to the citadel broadcast tower."
];
function ending(s) {
  if (s.rescues === N) return "Open frequency · All seven operators are home. Every district joins the free network.";
  if (s.rescues) return "Relay restored · " + s.rescues + " of " + N + " returned. The crew transmits the coordinates of the remaining cells.";
  return "Dead air · The blockade falls. The seven missing operators never answer roll call.";
}

const stock = [...LOCKERS, {name:"Deploy →",cost:0,description:"Continue to next stage"}];
let cursor = 0, pending = 0, active = false;
const buttons = stock.map((item, n) => {
  const button = document.createElement("button");
  const price = document.createElement("span"), description = document.createElement("small");
  price.textContent = item.cost ? item.cost + (item.cost === 1 ? " key" : " keys") : "N";
  description.textContent = item.description;
  button.append(item.name,price,description);
  button.dataset.order = n === LOCKERS.length ? -1 : n+1;
  button.onclick = () => { select(n); order(); };
  button.onfocus = () => select(n);
  return button;
});
$("lockers").append(...buttons);

function select(n) {
  buttons[cursor].classList.remove("selected");
  cursor = (n + stock.length) % stock.length;
  buttons[cursor].classList.add("selected");
  const panel = $("armoury"), button = buttons[cursor];
  if (active && panel.contains(document.activeElement)) button.focus({preventScroll:true});
  if (button.offsetTop < panel.scrollTop) panel.scrollTop = button.offsetTop;
  if (button.offsetTop+button.offsetHeight > panel.scrollTop+panel.clientHeight) {
    panel.scrollTop = button.offsetTop + button.offsetHeight - panel.clientHeight;
  }
}
function order() {
  if (active && !pending) pending = Number(buttons[cursor].dataset.order);
}
function paintStock(s) {
  set("balance",s.keys + (s.keys === 1 ? " KEY" : " KEYS") + "  /  " + s.hp + " HP");
  for (const [n,item] of LOCKERS.entries()) {
    const blocked = unavailable(s,n+1), button = buttons[n];
    button.classList.toggle("blocked",!!blocked);
    button.title = blocked || item.description;
    button.setAttribute("aria-disabled", String(!!blocked));
    button.querySelector("small").textContent = blocked && !blocked.startsWith("Need") ? blocked : item.description;
  }
  set("channel","LOADOUT");
  set("brief",WEAPONS[s.gun].name + (s.upgrade ? " · Core" : "") + " / " +
    (s.gun === "pulse" ? "∞" : s.ammo) + "    ·    " + WEAPONS[s.secondary].name +
    " / " + s.charges + "    ·    " + s.rescues + "/" + N + " rescued");
}

const cols = () => buttons[0].offsetTop === buttons[2].offsetTop ? 3 : 2;
const shop = {
  reason:unavailable,
  focus() { buttons[cursor].focus({preventScroll:true}); },
  enable(value) {
    active = value;
    for (const b of buttons) b.disabled = !active;
  },
  clear() { pending = 0; },
  close() {
    this.clear();
    this.enable(false);
    $("armoury").hidden = true;
  },
  open(s, allow) {
    this.clear();
    this.enable(allow);
    $("introCard").hidden = true;
    $("armoury").hidden = false;
    set("next","Next / " + LEVELS[s.level+1].name);
    set("transaction","One primary per stop. Keep a key for the next cell.");
    paintStock(s);
    select(0);
    if (active) this.focus();
  },
  settled(s, command, reason) {
    select(command-1);
    paintStock(s);
    set("transaction",LOCKERS[command-1].name + " · " + (reason || "Purchased"));
  },
  key(code, repeat) {
    if (!active) return false;
    const direction = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols(),ArrowDown:cols()}[code];
    if (direction) {
      if (!repeat) select(cursor + direction);
    } else if (["Enter","NumpadEnter","Space","KeyN"].includes(code)) {
      if (!repeat) {
        if (code === "KeyN") select(LOCKERS.length);
        order();
      }
    } else return false;
    return true;
  },
  pad(pad,P) {
    if (pad.pressed(P.LEFT)) select(cursor-1);
    else if (pad.pressed(P.RIGHT)) select(cursor+1);
    else if (pad.pressed(P.UP)) select(cursor-cols());
    else if (pad.pressed(P.DOWN)) select(cursor+cols());
    if (pad.pressed(P.EAST)) { select(LOCKERS.length); order(); }
    else if (pad.pressed(P.SOUTH)) order();
  },
  sample() {
    const frame = {x:0,ax:0,ay:0,held:0,pressed:0,order:pending};
    pending = 0;
    return frame;
  }
};

export const extra = {
  shop,
  names:{ccw:"Turn left",cw:"Turn right",up:"Climb up",down:"Climb down",use:"Rescue",secondary:"Secondary"},
  groups:{Move:["left","right"],Climb:["up","down"],Aim:["aimLeft","aimUp","aimDown","aimRight"],
    Rotate:["ccw","cw"],Fire:["fire"],Secondary:["secondary"],Rescue:["use"],Jump:["jump"],Duck:["crouch"],Pause:["pause"]},
  tips:{
    practice:"Respawn at beacons. Personal bests are disabled.",
    any:"Finish all seven stages in one life.",
    rescue:"Free one operator per stage and finish in one life.",
    100:"Rescue all seven, collect seven diamonds and finish in one life."
  },
  missed:s => "Objectives missed · " + s.rescues + "/" + N + " rescued · " + s.secrets + "/" + N + " diamonds",
  onReset(s) {
    $("introCard").hidden = true;
    for (const el of document.querySelectorAll('[data-action="ccw"],[data-action="cw"]')) {
      el.disabled = s.profile !== "rotary";
      el.classList.toggle("inactive",el.disabled);
    }
  },
  present(s) {
    if (s.armoury) return;
    const stage = LEVELS[s.level], name = crews[s.level];
    $("introCard").hidden = s.localTick < 1 || s.localTick > 120 || !!s.ended;
    set("introCard","0" + (s.level+1) + " / " + stage.name);
    if (s.ended === "won") {
      set("channel","AFTERMATH");
      set("brief",ending(s));
    } else if (s.ended) {
      set("channel","SIGNAL LOST");
      set("brief",s.rescues + " rescued · " + s.secrets + " diamonds · Restart to try again.");
    } else {
      set("channel",s.prisoner.freed ? "CREW ONLINE" : "FIELD RADIO");
      set("brief",s.prisoner.freed ? name + " is free. " + s.rescues + "/" + N + " rescued. " +
        (stage.exitY < GROUND ? "Take the eastern ladder or lift to the exit." : "Reach the east exit.") :
        s.inReach ? (s.keys ? "Use Rescue to free " + name + " for one key." : "Find a key to release " + name + ".") : signals[s.level]);
    }
  }
};
