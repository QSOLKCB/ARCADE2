// Original score for two FM voices, bass, sustained chords and a noise kit.
// The audio clock schedules notes. It is never read by the combat clock.
import {envelope} from "../iron/sound.js";

const $ = id => document.getElementById(id);
let audio, music, sfx, noise, enabled = false, active = false, nextBeat = 0;

function levels() {
  if (!audio) return;
  const t = audio.currentTime;
  music.gain.setTargetAtTime(enabled && active ? Number($("music").value)/100 : 0, t, .01);
  sfx.gain.setTargetAtTime(enabled ? Number($("sfx").value)/100 : 0, t, .01);
}
export function playing(on) {
  active = on;
  nextBeat = 0;
  levels();
}
export async function toggleSound() {
  if (!audio) {
    audio = new AudioContext();
    music = audio.createGain();
    sfx = audio.createGain();
    music.gain.value = sfx.gain.value = 0;
    music.connect(audio.destination);
    sfx.connect(audio.destination);
    $("music").oninput = $("sfx").oninput = levels;
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate / 3), audio.sampleRate);
    let seed = 3407;
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
  }
  await audio.resume();
  enabled = !enabled;
  levels();
  if (enabled) envelope(audio, sfx, 415, 830, .14, "triangle");
  return enabled;
}

const hz = note => 440 * 2 ** ((note - 69) / 12);
function shape(node, output, t, duration, peak, attack = .002) {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
  node.connect(gain).connect(output);
  node.start(t);
  node.stop(t + duration);
}
function grit(output, frequency, duration, peak, delay = 0) {
  const tap = audio.createBufferSource(), filter = audio.createBiquadFilter();
  tap.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.connect(output);
  shape(tap, filter, audio.currentTime + delay, duration, peak);
}
function fm(note, t, length, level, ratio, index) {
  const voice = audio.createOscillator(), mod = audio.createOscillator();
  const frequency = hz(note);
  voice.frequency.value = frequency;
  mod.frequency.value = frequency * ratio;
  shape(mod, voice.frequency, t, length * .72, frequency * index);
  shape(voice, music, t, length, level);
}

// Stage keynote, ticks per sixteenth, chord roots, lead and boss response.
// A negative lead interval is a rest. Bass anticipates the next downbeat.
const tracks = [
  [38,8,[0,0,5,3,0,0,8,7],[7,10,12,15,-1,14,10,7],[12,12,19,18,-1,13,12,10]],
  [35,9,[0,3,5,0,0,3,8,7],[12,-1,7,10,14,12,7,-1],[7,12,15,-1,19,18,15,14]],
  [40,8,[0,7,5,5,0,7,3,3],[0,7,12,-1,10,7,5,3],[0,0,7,5,3,5,6,7]],
  [42,7,[0,5,3,7,0,5,8,10],[15,14,12,7,10,12,-1,19],[12,14,15,17,15,-1,10,7]],
  [36,8,[0,1,0,6,0,1,7,6],[0,0,7,6,-1,3,1,-1],[6,6,7,12,13,12,7,6]],
  [39,7,[0,8,5,10,0,8,5,7],[7,12,-1,15,14,10,7,3],[19,15,12,14,10,7,6,0]]
];

function score(s) {
  const boss = s.enemies.some(e => e.boss);
  const [base, step, chords, verse, refrain] = tracks[s.level];
  const ticks = boss ? 6 : step;
  if (s.tick % ticks || $("music").value === "0") return;
  // Keep short catch-up frames in time. Never queue a backlog on fast playback.
  const now = audio.currentTime, beat = ticks / 60;
  if (nextBeat - now > .16) return;
  const t = Math.max(now, nextBeat);
  nextBeat = t + beat;
  const pulse = s.tick / ticks, bar = Math.floor(pulse / 16) % 8, n = pulse % 16;
  const root = base + chords[boss ? (bar * 3) % 8 : bar];
  const delay = t - now, swing = n % 2 ? .012 : 0;
  const drum = (a,b,d,w,v) => envelope(audio, music, a,b,d,w,delay + swing,v);
  if ([0,3,6,8,11,14].includes(n) || boss && n % 2 === 0) {
    const offset = n === 3 || n === 11 ? 12 : n === 14 ? 7 : 0;
    fm(root + offset, t + swing, beat * 1.85, .16, 2, 1.4);
  }
  if (!n) {
    for (const interval of [12,15,19,26]) {
      const pad = audio.createOscillator();
      pad.frequency.value = hz(root + interval);
      shape(pad, music, t, 16 * beat, .029, .24);
    }
  }
  const interval = (boss ? refrain : verse)[(Math.floor(n/2) + (bar % 2) * 3) % 8];
  if (interval >= 0 && (n % 2 === 0 || (boss && n === 15))) {
    fm(root + interval + 12, t + swing, beat * (boss ? 2 : 3.3), .068, boss ? 3 : 2, boss ? 3.5 : 1.1);
  }
  if ((boss ? [0,3,6,8,10,14] : [0,6,10]).includes(n)) drum(158,38,.18,"triangle",2.7);
  if (n % 8 === 4 || bar % 4 === 3 && n > 12) {
    drum(290,135,.11,"triangle",1.1);
    grit(music,2200,.14,.19,delay + swing);
  }
  if (n % 2 || boss) grit(music,7900, n === 7 ? .085 : .037,.085,delay + swing);
  if (bar >= 4 && n % 4 === 3) drum(1250,483,.065,"square",.25);
}

function effect({kind, heavy, move}) {
  const tone = (...args) => envelope(audio, sfx, ...args);
  switch (kind) {
    case "swing":
      if (move === "pipe" || move === "bottle") {
        const pitch = move === "pipe" ? 824 : 1586;
        tone(680,137,.115,"sawtooth",0,2);
        tone(pitch,pitch*.92,.19,"triangle",.026,1.35);
        tone(pitch*1.71,pitch*1.6,.12,"square",.035,1.4);
      } else if (move === "club" || move === "toss") {
        grit(sfx,1150,.175,.36);
        tone(143,51,.18,"triangle",.02,move === "club" ? 2.2 : 1);
      } else if (["kick","air","rear","sweep","knee"].includes(move)) {
        grit(sfx,1900,.14,.22);
        tone(223,46,.115,"triangle",0,1.65);
      } else if (move === "special") {
        tone(110,870,.29,"sawtooth",0,2);
        tone(660,80,.27,"triangle",.12,2);
      } else {
        grit(sfx,720,.07,.23);
        tone(340,88,.074,"triangle");
      }
      break;
    case "hit":
      grit(sfx,heavy ? 560 : 1450, heavy ? .195 : .095, .4);
      tone(heavy ? 134 : 225,36,heavy ? .24 : .11,"triangle",0,heavy ? 3 : 2);
      if (heavy) tone(90,32,.21,"sawtooth",.028,1.7);
      break;
    case "block": tone(410,249,.12,"square"); tone(915,700,.09,"triangle"); break;
    case "break": grit(sfx,3120,.26,.38); tone(503,72,.17,"sawtooth"); break;
    case "pickup": tone(659,880,.12,"triangle"); tone(988,1319,.13,"square",.08); break;
    case "dodge": grit(sfx,2430,.135,.25); break;
    case "jump": tone(158,510,.135,"triangle"); break;
    case "grab": tone(253,75,.15,"sawtooth"); break;
    case "ko": tone(205,29,.25,"square"); break;
    case "phase": tone(110,147,.27,"sawtooth",0,2); tone(165,131,.27,"triangle",.1,2); break;
    case "clear": [392,440,587,784].forEach((p,i) => tone(p,p,.19,"square",i*.11)); break;
  }
}

export function effects(before, s) {
  if (!enabled || audio.state !== "running") return;
  score(s);
  if ($("sfx").value === "0") return;
  const heard = new Set();
  for (const event of s.fx) {
    if (event.age || heard.has(event.kind)) continue;
    effect(event);
    heard.add(event.kind);
  }
  if ((before.level !== s.level || s.ended === "won") && !heard.has("clear")) effect({kind:"clear"});
}
