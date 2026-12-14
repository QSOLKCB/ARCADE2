import {test, expect} from "bun:test";
import {Input} from "../core/input.js";
import {create, digest, PRESETS, replay, snapshot, step} from "../core/sim.js";

// Fixed keyboard schedule with no simulation reads. Cross the two outer
// lanes twice, stopping near the middle after each pass. Keep moving east.
function street(profile, ticks) {
  const keys = new Input();
  keys.key("KeyD", true);
  keys.key("KeyJ", true);
  return Array.from({length: ticks}, (_, t) => {
    // Legacy needs a fresh press for each shot. Flow keeps the first hold.
    if (profile === "legacy" && t > 0 && t % 6 === 0) keys.key("KeyJ", t % 12 === 0);
    if ([40, 160, 240, 360].includes(t)) keys.key("KeyS", true);
    if ([100, 174, 300, 374].includes(t)) keys.key("KeyS", false);
    if (t === 100 || t === 300) keys.key("KeyW", true);
    if (t === 160 || t === 360) keys.key("KeyW", false);
    return keys.sample();
  });
}

// Schema 1 receipts from the merged A2-002A tree at 85699bf.
for (const [profile, ticks, receipt] of [
  ["flow", 934, "930a5617919fcd0a868780aad2c34aade25d5e396274652cda418f58238b266b"],
  ["legacy", 1312, "34f00cf4f25d3dc4152f47997dc287db51a0a3cb6fbb304cd65739d59d6613d6"]
]) {
  test("A2-001 " + profile + " clears seven drones and the exit from keyboard input alone", async () => {
    const inputs = street(profile, ticks);
    const s = create(profile);
    for (const sample of inputs) step(s, sample);
    expect(s.tick).toBe(ticks);
    expect(s.hits).toBe(21);
    expect(s.clear).toBe(true);
    expect(await digest(s)).toBe(receipt);
    const file = JSON.stringify({schema: 1, profile, tuning: PRESETS[profile], inputs, digest: receipt});
    const recording = JSON.parse(file), restored = replay(recording);
    expect(snapshot(restored)).toEqual(snapshot(s));
    expect(await digest(restored)).toBe(recording.digest);
    recording.inputs.push({x: 0, held: 0, pressed: 0});
    expect(() => replay(recording)).toThrow("input after terminal");
  });
}
