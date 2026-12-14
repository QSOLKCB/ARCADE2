import {reconstruct, recordStore} from "../core/speedrun.js";

// Each campaign supplies an explicit schema and its own simulation. No implicit
// migration of score evidence, profiles, objectives or frame formats.
export function campaignRecords({simulation, profiles, schema: SCHEMA, lab: LAB,
  frame, eligible, LEVELS, CATEGORIES, RECORD_VERSION, MAX_RECORD_BYTES, extra = () => ({}),
  playbackOnly = ["practice"], title = "IRON FRONT"}) {
  const {create, step, digest, validInput, LIMIT, RULES} = simulation;
  const fields = ["schema", "lab", "rules", "profile", "category", "inputs", "digest"];

  function recordKey(profile, category) {
    if (!profiles.includes(profile) || !CATEGORIES.includes(category)) throw Error("invalid record category");
    return `arcade2:${LAB}:pb:${RECORD_VERSION}:${RULES}:${profile}:${category}`;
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
      const sample = {};
      for (const key of frame) sample[key] = inputs[i][key];
      if (!validInput(sample)) throw Error("invalid replay input");
      copy.push(sample);
    }
    return copy;
  }

  function identity({rules, profile, category}) {
    if (rules !== RULES || !profiles.includes(profile) ||
        (!playbackOnly.includes(category) && !CATEGORIES.includes(category))) throw Error("invalid replay identity");
    return {schema: SCHEMA, lab: LAB, rules, profile, category};
  }

  async function makeRecording(state, inputs) {
    const header = identity(state);
    const samples = copyInputs(inputs);
    if (samples.length !== state.tick) throw Error("input count differs from live tick");
    return {...header, inputs: samples, digest: await digest(state)};
  }

  async function check(recording) {
    if (!exact(recording, fields) || recording.lab !== LAB || recording.schema !== SCHEMA ||
        typeof recording.digest !== "string" || !/^[0-9a-f]{64}$/.test(recording.digest)) {
      throw Error("invalid " + title + " replay");
    }
    const checked = {...identity(recording), inputs: copyInputs(recording.inputs), digest: recording.digest};
    const state = create(checked.profile, checked.category);
    const evidence = reconstruct(state, checked.inputs, step);
    if (await digest(state) !== checked.digest) throw Error("digest mismatch");
    return {state, recording: checked, evidence};
  }

  // Playback accepts partial recordings and practice runs.
  async function verifyReplay(recording) {
    return (await check(recording)).state;
  }

  // Only a complete run in the declared competitive category can supply a PB.
  async function verifyRun(recording, category) {
    if (!CATEGORIES.includes(category) || recording?.category !== category) throw Error("category mismatch");
    const result = await check(recording);
    if (!eligible(result.state, category) || result.evidence.splits.length !== LEVELS.length) {
      throw Error("category not completed");
    }
    return {recording: result.recording, profile: result.state.profile, category, ...result.evidence, ...extra(result.state)};
  }

  const tooLarge = raw => raw.length > MAX_RECORD_BYTES ||
    new TextEncoder().encode(raw).length > MAX_RECORD_BYTES;
  return {recordKey, makeRecording, verifyReplay, verifyRun, ...recordStore(recordKey, verifyRun, tooLarge)};
}
