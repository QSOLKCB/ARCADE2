import {create, step, digest, validInput, LIMIT, RULES} from "./sim.js";
import {LEVELS} from "./levels.js";
import {reconstruct, recordStore} from "../core/speedrun.js";
export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";

export const CATEGORIES = Object.freeze(["any", "100"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 5_000_000;
const LAB = "iron-front", SCHEMA = 3;
const fields = ["schema", "lab", "rules", "profile", "category", "inputs", "digest"];
const frame = ["x", "ax", "ay", "held", "pressed"];

export function recordKey(profile, category) {
  if (profile !== "flow" || !CATEGORIES.includes(category)) throw Error("invalid record category");
  return `arcade2:${LAB}:pb:${RECORD_VERSION}:${RULES}:${profile}:${category}`;
}

export function eligible(s, category) {
  return s.ended === "won" && s.category === category && CATEGORIES.includes(category) &&
    (category === "any" || s.secrets === LEVELS.length);
}

function exact(value, keys) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}

// Copy each sample before the first await. Neither recording nor PB admission
// should retain mutable device data while WebCrypto is checking the receipt.
function copyInputs(inputs) {
  if (!Array.isArray(inputs) || inputs.length > LIMIT) throw Error("invalid input count");
  const copy = [];
  for (let i = 0; i < inputs.length; i++) {
    if (!Object.hasOwn(inputs, i) || !exact(inputs[i], frame)) throw Error("invalid replay frame");
    const {x, ax, ay, held, pressed} = inputs[i];
    const sample = {x, ax, ay, held, pressed};
    if (!validInput(sample)) throw Error("invalid replay input");
    copy.push(sample);
  }
  return copy;
}

function identity({rules, profile, category}) {
  if (rules !== RULES || profile !== "flow" ||
      (category !== "practice" && !CATEGORIES.includes(category))) throw Error("invalid replay identity");
  return {schema: SCHEMA, lab: LAB, rules, profile, category};
}

export async function makeRecording(state, inputs) {
  const header = identity(state);
  const samples = copyInputs(inputs);
  if (samples.length !== state.tick) throw Error("input count differs from live tick");
  return {...header, inputs: samples, digest: await digest(state)};
}

async function check(recording) {
  if (!exact(recording, fields) || recording.lab !== LAB || recording.schema !== SCHEMA ||
      typeof recording.digest !== "string" || !/^[0-9a-f]{64}$/.test(recording.digest)) {
    throw Error("invalid IRON FRONT replay");
  }
  const checked = {...identity(recording), inputs: copyInputs(recording.inputs), digest: recording.digest};
  const state = create(checked.profile, checked.category);
  const evidence = reconstruct(state, checked.inputs, step);
  if (await digest(state) !== checked.digest) throw Error("digest mismatch");
  return {state, recording: checked, evidence};
}

// Playback accepts partial recordings and practice runs.
export async function verifyReplay(recording) {
  return (await check(recording)).state;
}

// Only a complete run in the declared competitive category can supply a PB.
export async function verifyRun(recording, category) {
  if (!CATEGORIES.includes(category) || recording?.category !== category) throw Error("category mismatch");
  const result = await check(recording);
  if (!eligible(result.state, category) || result.evidence.splits.length !== LEVELS.length) {
    throw Error("category not completed");
  }
  return {recording: result.recording, profile: result.state.profile, category, ...result.evidence};
}

const tooLarge = raw => raw.length > MAX_RECORD_BYTES ||
  new TextEncoder().encode(raw).length > MAX_RECORD_BYTES;
export const {loadBest, saveBest} = recordStore(recordKey, verifyRun, tooLarge);
