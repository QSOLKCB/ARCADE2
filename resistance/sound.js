// Original eight-bar score for bass, pulse lead, arpeggio and percussion.
// All audio follows simulation ticks. No audio clock enters the replay.
import {envelope} from "../iron/sound.js";

let context, music, sfx, enabled = false, active = false;
const $ = id => document.getElementById(id);

function levels() {
  if (!context) return;
  const t = context.currentTime;
  music.gain.setTargetAtTime(enabled && active ? Number($("music").value)/100 : 0, t, .008);
  sfx.gain.setTargetAtTime(enabled ? Number($("sfx").value)/100 : 0, t, .008);
}
export function playing(value) {
  active = value;
  levels();
}
export async function toggleSound() {
  if (!context) {
    context = new AudioContext();
    music = context.createGain();
    sfx = context.createGain();
    music.gain.value = sfx.gain.value = 0;
    music.connect(context.destination);
    sfx.connect(context.destination);
    $("music").oninput = $("sfx").oninput = levels;
  }
  await context.resume();
  enabled = !enabled;
  levels();
  if (enabled) envelope(context,sfx,330,660,.15,"triangle");
  return enabled;
}

const roots = [40,36,43,38,40,36,33,35];
const top = [
  [16,19,23,26,23,19,14,16], [19,14,16,12,14,19,23,21],
  [16,23,21,19,16,14,12,14], [21,19,14,12,11,14,16,11]
];
const scale = [0,3,7,12,15,12,7,3];
const pitch = note => 440 * 2 ** ((note-69)/12);

function score(s) {
  if (s.tick % 7 || $("music").value === "0") return;
  const pulse = Math.floor(s.tick/7), n = pulse%16;
  const bar = Math.floor(pulse/16)%8, shift = [0,3,5,-2,2,-4,0][s.level];
  const root = roots[bar] + shift;
  const play = (note,seconds,wave,vol) => envelope(context,music,pitch(note),pitch(note),seconds,wave,0,vol);
  if (s.armoury) {
    if (n%2 === 0) play(root + 24 + scale[n/2], .3,"triangle",.7);
    if (n%4 === 0) play(root,.35,"triangle",1);
    return;
  }
  // Sixteenth-note ostinato. The last four bars add a response voice.
  play(root + (n%4 === 2 ? 12 : 0),.125,"triangle",1.6);
  if (n%2 === 0) play(52 + shift + top[(bar+s.level)%4][n/2],.19,"square",.79);
  if (bar >= 4 || s.level >= 4) play(root + 19 + scale[n%8],.078,"sawtooth",.36);
  if (n%4 === 0 || n === 11) envelope(context,music,146,35,.135,"triangle",0,1.7);
  if (n%8 === 4) envelope(context,music,445,85,.105,"sawtooth");
  if (n%2) envelope(context,music,3450,2120,.032,"square",0,.29);
}

const fx = {
  pulse:[390,85,.07,"square"], prism:[730,145,.1,"sawtooth"], arc:[185,48,.18,"square"],
  rapid:[550,158,.041,"square"], thermal:[121,580,.13,"sawtooth"], burst:[172,31,.23,"triangle"],
  nova:[112,28,.36,"sawtooth"], echo:[185,1200,.29,"square"]
};
export function effects(before,s) {
  if (!enabled || context.state !== "running") return;
  score(s);
  if ($("sfx").value === "0") return;
  const tone = (...notes) => envelope(context,sfx,...notes);
  if (before.shots !== s.shots) tone(...fx[s.gun]);
  if (before.secondaryShots !== s.secondaryShots) tone(...fx[s.secondary]);
  if (before.jumps !== s.jumps) tone(230,810,.16,"triangle");
  if (s.hp < before.hp || s.deaths !== before.deaths) tone(143,36,.28,"sawtooth");
  else if (s.hits > before.hits) tone(120,48,.08,"triangle");
  if (s.keys !== before.keys || s.secrets !== before.secrets || s.gun !== before.gun || s.hp > before.hp) {
    tone(585,782,.12,"triangle"); tone(877,1171,.14,"square",.065);
  }
  if (s.rescues !== before.rescues || (!before.armoury && s.armoury) || s.ended === "won") {
    [330,494,659,740,988].forEach((hz,i) => tone(hz,hz,.23,"square",.083*i));
  }
}
