import {expect, test} from "bun:test";
import {createHash} from "node:crypto";
import {B} from "../core/input.js";
import {recordKey as sectorKey} from "../platform/speedrun.js";
import {create, step, snapshot, LIMIT, RULES} from "../iron/sim.js";
import {
  eligible, ghostAt, loadBest, makeRecording, MAX_RECORD_BYTES, newTiming, observe,
  recordKey, saveBest, verifyReplay, verifyRun
} from "../iron/records.js";
import {route} from "../scripts/iron-route.js";

const idle = {x: 0, ax: 0, ay: 0, held: 0, pressed: 0};
const first = {...idle, x: 127, ax: -1, ay: -1, held: B.fire, pressed: B.fire};

function memory() {
  const data = new Map();
  return {getItem: key => data.get(key) ?? null, setItem: (key, raw) => data.set(key, raw)};
}

async function capture(category, inputs) {
  const s = create("flow", category), timing = newTiming();
  for (const input of inputs) {
    const {level, tick} = s;
    step(s, input);
    observe(timing, s, level, tick);
  }
  return {s, timing, recording: await makeRecording(s, inputs)};
}

test("partial practice recordings own their inputs and reproduce an independent SHA-256 receipt", async () => {
  const s = create(), inputs = [{...first}];
  step(s, inputs[0]);
  const pending = makeRecording(s, inputs);
  inputs[0].ax = 0;
  inputs.push(idle);
  const r = await pending;
  const hash = createHash("sha256").update(JSON.stringify(snapshot(s))).digest("hex");
  expect(r).toEqual({schema: 3, lab: "iron-front", rules: RULES, profile: "flow",
    category: "practice", inputs: [first], digest: hash});
  expect(snapshot(await verifyReplay(JSON.parse(JSON.stringify(r))))).toEqual(snapshot(s));
  await expect(makeRecording(s, [])).rejects.toThrow("input count");
  await expect(verifyRun(r, "practice")).rejects.toThrow();
  await expect(saveBest(memory(), r, "any")).rejects.toThrow();
  expect(eligible(s, "practice")).toBe(false);
});

test("a full-length practice recording fits the file limit and replays through respawns", async () => {
  const {s, recording} = await capture("practice", Array(LIMIT).fill(idle));
  const raw = JSON.stringify(recording);
  expect(new TextEncoder().encode(raw).length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  const replayed = await verifyReplay(JSON.parse(raw));
  expect(replayed.tick).toBe(LIMIT);
  expect(replayed.ended).toBe("limit");
  expect(replayed.deaths).toBeGreaterThan(0);
  expect(snapshot(replayed)).toEqual(snapshot(s));
});

test("replay rejects foreign, ambiguous and tampered identities or invalid frames", async () => {
  const {recording: r} = await capture("any", [first]);
  for (const patch of [
    {schema: 1}, {schema: 2}, {lab: "sector-zero"}, {rules: "a2-002-v2"},
    {profile: ["flow"]}, {profile: "classic"}, {profile: undefined},
    {category: ["any"]}, {category: "unknown"}, {category: "100"},
    {digest: "0".repeat(64)}, {digest: r.digest + "!"}, {splits: [1]}, {trace: []},
    {inputs: []}, {inputs: [idle]}, {inputs: new Array(1)}, {inputs: new Array(LIMIT + 1)}
  ]) await expect(verifyReplay({...r, ...patch})).rejects.toThrow();
  for (const input of [
    null, {...first, extra: 1}, {...first, x: 128}, {...first, x: 1.5}, {...first, x: "1"},
    {...first, ax: -2}, {...first, ay: NaN}, {...first, ay: undefined},
    {...first, held: 2 ** 32 + B.fire}, {...first, pressed: B.dash}, {...first, held: -1}
  ]) await expect(verifyReplay({...r, inputs: [input]})).rejects.toThrow("invalid replay");
  await expect(verifyRun(r, "any")).rejects.toThrow("category not completed");
});

test("PB keys isolate lab, rules, profile and category, preserving the SECTOR ZERO namespace", async () => {
  const key = recordKey("flow", "any");
  expect(key).toBe(`arcade2:iron-front:pb:1:${RULES}:flow:any`);
  expect(sectorKey("flow", "any")).toBe("arcade2:sector-zero:pb:1:a2-002-v2:flow:any");
  expect(key).not.toBe(recordKey("flow", "100"));
  expect(() => recordKey(["flow"], "any")).toThrow();
  expect(() => recordKey("flow", "practice")).toThrow();
  const storage = memory();
  storage.setItem(sectorKey("flow", "any"), "untouched");
  expect(await loadBest(storage, "flow", "any")).toBeNull();
  storage.setItem(key, " ".repeat(MAX_RECORD_BYTES + 1));
  await expect(loadBest(storage, "flow", "any")).rejects.toThrow("too large");
  storage.setItem(key, JSON.stringify({profile: "classic"}));
  await expect(loadBest(storage, "flow", "any")).rejects.toThrow("profile mismatch");
  storage.setItem(key, JSON.stringify({schema: 2, profile: "flow", category: "any"}));
  await expect(loadBest(storage, "flow", "any")).rejects.toThrow("invalid IRON FRONT replay");
  expect(storage.getItem(sectorKey("flow", "any"))).toBe("untouched");
});

for (const category of ["any", "100"]) {
  test(category + "% verified run reconstructs cumulative splits and a stage-local ghost", async () => {
    const {s, timing, recording} = await capture(category, route(category));
    const run = await verifyRun(recording, category);
    expect(s.ended).toBe("won");
    expect(run.ticks).toBe(recording.inputs.length);
    expect(run.splits).toEqual(timing.splits);
    expect(run.splits.length).toBe(3);
    expect(run.splits.at(-1)).toBe(run.ticks);
    expect(run.trace.length).toBe((run.ticks + 1) * 3);
    expect(ghostAt(run.trace, run.splits[0], 0)).toBeNull();
    expect(ghostAt(run.trace, run.splits[0], 1)).not.toBeNull();
    expect(ghostAt(run.trace, run.ticks, 2)).toEqual({x: s.p.x, y: s.p.y});
    expect(ghostAt(run.trace, run.ticks + 1, 2)).toBeNull();
    await expect(verifyReplay({...recording, inputs: [...recording.inputs, idle]}))
      .rejects.toThrow("input after terminal");
    await expect(verifyRun(recording, category === "any" ? "100" : "any")).rejects.toThrow("category mismatch");
  });
}

test("an honest completion without all three secrets plays back but cannot claim 100%", async () => {
  const {recording, s} = await capture("100", route("any"));
  expect(s.ended).toBe("won");
  expect(s.secrets).toBeLessThan(3);
  expect((await verifyReplay(recording)).ended).toBe("won");
  await expect(verifyRun(recording, "100")).rejects.toThrow("category not completed");
});

test("verified PB writes retain their checked inputs, refuse ties and surface storage failure", async () => {
  const {recording: r} = await capture("any", route("any"));
  const storage = memory(), key = recordKey("flow", "any");
  storage.setItem(key, "corrupt");
  const pending = saveBest(storage, r, "any");
  r.inputs[0].x = 300;
  r.digest = "";
  expect((await pending).improved).toBe(true);
  const best = await loadBest(storage, "flow", "any");
  expect(JSON.parse(storage.getItem(key))).toEqual(best.recording);
  expect((await saveBest(storage, best.recording, "any")).improved).toBe(false);
  expect(await loadBest(storage, "flow", "100")).toBeNull();
  storage.setItem(recordKey("flow", "100"), storage.getItem(key));
  await expect(loadBest(storage, "flow", "100")).rejects.toThrow("category mismatch");
  const denied = {getItem: () => null, setItem() { throw Error("quota denied"); }};
  const result = await saveBest(denied, best.recording, "any");
  expect(result.saved).toBe(false);
  expect(result.reason).toBe("quota denied");
  let reads = 0, writes = 0;
  const racing = {getItem: () => String(++reads), setItem: () => writes++};
  const conflict = await saveBest(racing, best.recording, "any");
  expect(conflict.saved).toBe(false);
  expect(conflict.reason).toBe("record changed in another tab");
  expect(writes).toBe(0);
});
