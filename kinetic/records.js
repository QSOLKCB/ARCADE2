import {compactStorage} from "../core/speedrun.js";
import {campaignRecords} from "../iron/replay.js";
import {LEVELS} from "./levels.js";
import * as simulation from "./sim.js";

export {formatTicks, newTiming, observe, ghostAt} from "../core/speedrun.js";
export const CATEGORIES = Object.freeze(["any","100"]);
export const PROFILES = Object.freeze(["operator"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 6_000_000;

export function eligible(s, category) {
  return s.ended === "won" && CATEGORIES.includes(category) && s.category === category &&
    !s.deaths && !s.assists && !s.rewinds && !s.resets && !s.checkpoints &&
    (category === "any" || s.secrets === LEVELS.length);
}

const frame = ["x","held","pressed"];
export const {recordKey, makeRecording, verifyReplay, verifyRun, loadBest, saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:6, lab:"kinetic", title:"KINETIC",
  playbackOnly:["practice","campaign","challenge"], frame, eligible,
  LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES
});

export function browserStorage(storage) {
  return compactStorage(storage, {prefix:"A2K1\n", frame, simulation, MAX_RECORD_BYTES});
}
