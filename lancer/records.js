import {compactStorage} from "../core/speedrun.js";
import {campaignRecords} from "../iron/replay.js";
import {LEVELS,PROFILES} from "./levels.js";
import * as simulation from "./sim.js";

export {PROFILES};
export {formatTicks,newTiming,observe,ghostAt} from "../core/speedrun.js";
export const CATEGORIES = Object.freeze(["any","100"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 6_000_000;

export function eligible(s,category) {
  return CATEGORIES.includes(category) && s.category === category && s.ended === "won" &&
    !s.assists && !s.deaths && (category==="any" || s.secrets===2*LEVELS.length);
}

// All ship, difficulty and route combinations use explicit allowlisted
// profile names in both playback and storage. No display option enters.
const frame = ["x","y","held","pressed"];
export const {recordKey,makeRecording,verifyReplay,verifyRun,loadBest,saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:9, lab:"lancer", title:"VOID LANCER",
  playbackOnly:["practice","campaign","survival","rush"], frame, eligible,
  LEVELS,CATEGORIES,RECORD_VERSION,MAX_RECORD_BYTES
});

export function browserStorage(storage) {
  return compactStorage(storage,{prefix:"A2L1\n",frame,simulation,MAX_RECORD_BYTES});
}
