import * as simulation from "./sim.js";
import {LEVELS} from "./levels.js";
import {campaignRecords} from "./replay.js";
export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";

export const CATEGORIES = Object.freeze(["any", "100"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 5_000_000;

export function eligible(s, category) {
  return s.ended === "won" && s.category === category && CATEGORIES.includes(category) &&
    (category === "any" || s.secrets === LEVELS.length);
}

export const {recordKey, makeRecording, verifyReplay, verifyRun, loadBest, saveBest} = campaignRecords({
  simulation, profiles:["flow"], schema:3, lab:"iron-front", frame:["x","ax","ay","held","pressed"],
  eligible, LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES
});
