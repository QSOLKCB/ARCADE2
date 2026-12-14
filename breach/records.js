import {compactStorage} from "../core/speedrun.js";
import {campaignRecords} from "../iron/replay.js";
import {LEVELS} from "./levels.js";
import * as simulation from "./sim.js";

export {formatTicks,newTiming,observe,ghostAt} from "../core/speedrun.js";
export const CATEGORIES = Object.freeze(["any","100"]);
export const PROFILES = Object.freeze(["authored","adaptive"]);
export const RECORD_VERSION = 1, MAX_RECORD_BYTES = 6_000_000;

export function eligible(s,category) {
  return CATEGORIES.includes(category) && s.category === category && s.ended === "won" &&
    !s.assists && !s.deaths && (category === "any" || s.secrets === 2*LEVELS.length);
}

const frame = ["x","y","ax","ay","held","pressed"];
export const {recordKey,makeRecording,verifyReplay,verifyRun,loadBest,saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:7, lab:"breach", title:"BREACH",
  playbackOnly:["practice","campaign","survival"], frame, eligible,
  LEVELS,CATEGORIES,RECORD_VERSION,MAX_RECORD_BYTES
});

export function browserStorage(storage) {
  return compactStorage(storage,{prefix:"A2D1\n",frame,simulation,MAX_RECORD_BYTES});
}
