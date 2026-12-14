import {compactStorage} from "../core/speedrun.js";
import * as simulation from "./sim.js";
import {LEVELS} from "./levels.js";
import {campaignRecords} from "../iron/replay.js";
export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";

export const CATEGORIES = Object.freeze(["any","rescue","100"]);
export const PROFILES = Object.freeze(["direct","rotary"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 5_000_000;

export function eligible(s, category) {
  if (s.ended !== "won" || s.category !== category || !CATEGORIES.includes(category)) return false;
  return category === "any" || (s.rescues === LEVELS.length &&
    (category === "rescue" || s.secrets === LEVELS.length));
}

const frame = ["x","ax","ay","held","pressed","order"];
export const {recordKey, makeRecording, verifyReplay, verifyRun, loadBest, saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:4, lab:"iron-front-resistance",
  frame, extra:s => ({rescues:s.rescues}),
  eligible, LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES
});

export function browserStorage(storage) {
  return compactStorage(storage, {prefix:"A2R1\n", frame, simulation, MAX_RECORD_BYTES});
}
