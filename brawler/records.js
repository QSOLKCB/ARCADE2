import {compactStorage} from "../core/speedrun.js";
import {campaignRecords} from "../iron/replay.js";
import {PROFILES} from "./actions.js";
import {LEVELS} from "./levels.js";
import * as simulation from "./sim.js";

export {PROFILES};
export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";
export const CATEGORIES = Object.freeze(["any","100"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 6_000_000;

// A fighter occupies the shared verifier's profile slot. Every competitive
// route already requires all bosses. Only the tapes distinguish Objectives.
export function eligible(s, category) {
  return s.ended === "won" && s.deaths === 0 && s.category === category &&
    CATEGORIES.includes(category) && (category === "any" || s.secrets === LEVELS.length * 2);
}

const frame = ["x","y","held","pressed"];
export const {recordKey, makeRecording, verifyReplay, verifyRun, loadBest, saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:5, lab:"street-reckoning", title:"STREET RECKONING",
  playbackOnly:["practice","campaign","survival"], frame, eligible,
  LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES
});

export function browserStorage(storage) {
  return compactStorage(storage, {prefix:"A2B1\n", frame, simulation, MAX_RECORD_BYTES});
}
