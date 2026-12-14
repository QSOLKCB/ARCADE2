// The A2-002A observer works in 60 Hz ticks and zero-based stage indices.
// Lab adapters supply their own simulation, replay identity and completion rules.
export function formatTicks(ticks) {
  if (!Number.isSafeInteger(ticks) || ticks < 0) throw Error("invalid ticks");
  const ms = Math.floor(ticks * 1000 / 60);
  return String(Math.floor(ms / 60000)).padStart(2, "0") + ":" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0") + "." +
    String(ms % 1000).padStart(3, "0");
}

export function newTiming() {
  return {splits: []};
}

export function observe(timing, s, previousLevel, previousTick) {
  if (s.tick === previousTick) return;
  if (s.level !== previousLevel || s.ended === "won") timing.splits.push(s.tick);
}

export function ghostAt(trace, tick, level) {
  if (!trace || !Number.isSafeInteger(tick) || tick < 0 ||
      tick * 3 + 2 >= trace.length || trace[tick * 3] !== level) return null;
  return {x: trace[tick * 3 + 1], y: trace[tick * 3 + 2]};
}

// Always start at tick zero. Derive the splits and same-stage ghost from
// bounded input alone, including a sample at spawn and at the terminal tick.
export function reconstruct(s, inputs, step) {
  const timing = newTiming();
  const trace = new Int32Array((inputs.length + 1) * 3);
  const sample = () => trace.set([s.level, s.p.x, s.p.y], s.tick * 3);
  sample();
  for (const input of inputs) {
    if (s.ended) throw Error("input after terminal");
    const {level, tick} = s;
    step(s, input);
    observe(timing, s, level, tick);
    sample();
  }
  return {ticks: s.tick, splits: timing.splits, secrets: s.secrets, score: s.score, trace};
}

// Persist replay evidence alone. Every read must pass the lab's verifier.
// Each lab retains its own namespace and serialized size policy.
export function recordStore(recordKey, verifyRun, tooLarge) {
  async function verifyStored(raw, profile, category) {
    if (typeof raw !== "string" || tooLarge(raw)) throw Error("record too large");
    const recording = JSON.parse(raw);
    if (recording?.profile !== profile) throw Error("record profile mismatch");
    return verifyRun(recording, category);
  }

  async function loadBest(storage, profile, category) {
    const raw = storage.getItem(recordKey(profile, category));
    return raw === null ? null : verifyStored(raw, profile, category);
  }

  // The caller serializes same-tab writes. Recheck raw storage after awaiting
  // verification. Cross-tab updates remain best-effort with bounded retries.
  async function saveBest(storage, recording, category) {
    const candidate = await verifyRun(recording, category);
    const key = recordKey(candidate.profile, category);
    const raw = JSON.stringify(candidate.recording);
    const unsaved = reason => ({best: candidate, saved: false, improved: true, reason});
    if (tooLarge(raw)) return unsaved("record too large");
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const previous = storage.getItem(key);
        let best = null;
        if (previous !== null) {
          try {
            best = await verifyStored(previous, candidate.profile, category);
          } catch {
            // A malformed or unverifiable record cannot block a verified run.
          }
        }
        if (storage.getItem(key) !== previous) continue;
        if (best && best.ticks <= candidate.ticks) return {best, saved: true, improved: false};
        storage.setItem(key, raw);
        return {best: candidate, saved: true, improved: true};
      }
      return unsaved("record changed in another tab");
    } catch (e) {
      return unsaved(String(e?.message || e));
    }
  }

  return {loadBest, saveBest};
}
