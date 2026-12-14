// SECTOR ZERO keeps the A2-002A schema, category semantics and storage keys.
import {create, step, digest, LIMIT, RULES, PROFILES} from "./sim.js";
import {LEVELS} from "./levels.js";
import {reconstruct, recordStore} from "../core/speedrun.js";
export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";

export const CATEGORIES = Object.freeze(["any", "100"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 3_000_000;

export function recordKey(profile, category) {
  if (!Object.hasOwn(PROFILES, profile) || !CATEGORIES.includes(category)) throw Error("invalid record category");
  return "arcade2:sector-zero:pb:" + RECORD_VERSION + ":" + RULES + ":" + profile + ":" + category;
}

export function eligible(s, category) {
  if (!CATEGORIES.includes(category)) throw Error("invalid category");
  return !s.room && Object.hasOwn(PROFILES,s.profile) && s.ended === "won" &&
    (category === "any" || s.secrets === LEVELS.length);
}

export async function verifyRun(recording, category) {
  if (!recording || recording.schema !== 2 || recording.rules !== RULES ||
      !Object.hasOwn(PROFILES, recording.profile) || !Array.isArray(recording.inputs) ||
      recording.inputs.length > LIMIT || typeof recording.digest !== "string" ||
      !/^[0-9a-f]{64}$/.test(recording.digest) || !CATEGORIES.includes(category)) {
    throw Error("invalid speedrun replay");
  }
  const state = create(recording.profile);
  const evidence = reconstruct(state, recording.inputs, step);
  if (!eligible(state, category) || evidence.splits.length !== LEVELS.length) throw Error("category not completed");
  if (await digest(state) !== recording.digest) throw Error("digest mismatch");
  return {recording, profile: state.profile, category, ...evidence};
}

export const {loadBest, saveBest} = recordStore(recordKey, verifyRun, raw => raw.length > MAX_RECORD_BYTES);
