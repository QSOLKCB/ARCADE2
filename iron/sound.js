// Pitch envelopes extend the Web Audio effect used by Flow and SECTOR ZERO.
// Audio time never feeds back into the simulation.
let audio, enabled = false;
function tone(from, to, length, wave = "triangle", delay = 0) {
  if (!enabled || audio.state !== "running") return;
  envelope(audio, audio.destination, from, to, length, wave, delay);
}

export function envelope(audio, output, from, to, length, wave, delay = 0, volume = 1) {
  const t = audio.currentTime + delay;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime((wave === "triangle" ? .075 : .024) * volume, t + .003);
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  osc.connect(gain).connect(output);
  osc.start(t);
  osc.stop(t + length);
}
export async function toggleSound() {
  audio ??= new AudioContext();
  await audio.resume();
  enabled = !enabled;
  tone(330, 660, .13);
  return enabled;
}
export function effects(before, s) {
  if (!enabled) return;
  if (before.shots !== s.shots) {
    if (s.gun === "prism") tone(730, 145, .1, "sawtooth");
    else if (s.gun === "arc") tone(190, 45, .18, "square");
    else tone(390, 85, .07, "square");
  }
  if (before.jumps !== s.jumps) tone(240, 740, .15);
  if (before.hp > s.hp || before.deaths !== s.deaths) tone(140, 34, .27, "sawtooth");
  else if (before.hits !== s.hits) tone(110, 55, .09);
  if (before.secrets !== s.secrets || before.gun !== s.gun || s.hp > before.hp) {
    tone(660, 880, .09);
    tone(990, 1320, .12, "triangle", .07);
  }
  if (s.level !== before.level || s.ended === "won") {
    [330, 494, 660, 784, 988].forEach((hz, i) => tone(hz, hz, .24, "square", .085*i));
  }
}
