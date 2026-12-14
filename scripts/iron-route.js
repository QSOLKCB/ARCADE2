import {B} from "../core/input.js";

// Recorded logical key transitions, counted from tick 1. No position queries,
// reconstructed checkpoints or live state are used to choose inputs.
const runs = {
  any: {
    ticks: 5212, aim: [[1234,1372],[2885,3036],[4823,5212]],
    jumps: [3292,3500,3632,3714,4090,4235,4380,4469,4546]
  },
  100: {
    ticks: 5401, aim: [[1329,1467],[2981,3132],[5012,5401]], drop: 2544,
    jumps: [
      204,271,334,844,1099,
      1614,1809,2003,2360,2417,2473,2653,2778,
      3255,3388,3526,3584,3646,3810,4279,4424,4569,4658,4735
    ]
  }
};

export function route(category="any") {
  if (!["any","100"].includes(category)) throw Error("expected any or 100");
  const run = runs[category];
  const inputs = [];
  let prior = 0;
  for (let t=1; t<=run.ticks; t++) {
    let held = B.fire;
    if (run.jumps.some(start => t >= start && t < start+34)) held |= B.jump;
    if (t === run.drop) held |= B.jump | B.crouch;
    const diagonal = run.aim.some(([start,end]) => t >= start && t <= end);
    inputs.push({x:127, ax:diagonal ? 1 : 0, ay:diagonal ? -1 : 0, held, pressed:held & ~prior});
    prior = held;
  }
  return inputs;
}

// bun scripts/iron-route.js 100 > /tmp/iron-100.json
if (import.meta.main) {
  const {create,step} = await import("../iron/sim.js");
  const {makeRecording,verifyRun} = await import("../iron/records.js");
  const category = process.argv[2] ?? "any";
  const inputs = route(category);
  const s = create("flow",category);
  for (const i of inputs) step(s,i);
  const recording = await makeRecording(s,inputs);
  const result = await verifyRun(recording,category);
  console.error(category, result.splits, result.score, recording.digest);
  console.log(JSON.stringify(recording));
}
