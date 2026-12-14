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

export const {recordKey, makeRecording, verifyReplay, verifyRun, loadBest, saveBest} = campaignRecords({
  simulation, profiles:PROFILES, schema:4, lab:"iron-front-resistance",
  frame:["x","ax","ay","held","pressed","order"], extra:s => ({rescues:s.rescues}),
  eligible, LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES
});

// The six reference runs exceed Chrome's localStorage allowance as full JSON.
// Compact consecutive equal samples only at the browser storage boundary.
// Export, import and the shared PB verifier continue to see exact schema 4.
const prefix = "A2R1\n";
export function browserStorage(storage) {
  return {
    setItem(key, raw) {
      const {inputs, ...header} = JSON.parse(raw);
      const runs = [];
      for (const {x,ax,ay,held,pressed,order} of inputs) {
        const row = runs.at(-1);
        if (row && row[1]===x && row[2]===ax && row[3]===ay &&
            row[4]===held && row[5]===pressed && row[6]===order) row[0]++;
        else runs.push([1,x,ax,ay,held,pressed,order]);
      }
      storage.setItem(key, prefix + JSON.stringify({...header,inputs:runs}));
    },
    getItem(key) {
      const raw = storage.getItem(key);
      if (!raw?.startsWith(prefix) || raw.length > MAX_RECORD_BYTES) return raw;
      try {
        const {inputs:runs, digest, ...header} = JSON.parse(raw.slice(prefix.length));
        if (!Array.isArray(runs) || runs.length > simulation.LIMIT) return raw;
        const inputs = [];
        for (const row of runs) {
          if (!Array.isArray(row) || row.length !== 7) return raw;
          const [n,x,ax,ay,held,pressed,order] = row;
          const frame = {x,ax,ay,held,pressed,order};
          if (!Number.isInteger(n) || n < 1 || inputs.length+n > simulation.LIMIT ||
              !simulation.validInput(frame)) return raw;
          for (let j=0;j<n;j++) inputs.push(frame);
        }
        return JSON.stringify({...header,inputs,digest});
      } catch {
        // Leave a corrupt entry invalid and replaceable by the verified PB store.
        return raw;
      }
    }
  };
}
