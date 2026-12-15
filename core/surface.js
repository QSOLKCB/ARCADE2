import {B, Input} from "./input.js";

// STREET RECKONING's pending-edge ownership, lifted to support the older
// analogue games too. Input still admits a press on the aggregate rise.
// A second source joining before the sample shares ownership of that edge.
export class SampledInput extends Input {
  constructor(bindings) {
    super(bindings);
    this.edges = new Map();
    this.released = 0;
  }

  clear() {
    super.clear();
    this.edges.clear();
    this.released = 0;
  }

  source(id, x, held) {
    const previous = this.sources.get(id)?.held ?? 0;
    super.source(id, x, held);
    const added = this.pending & held & ~previous;
    if (added) this.edges.set(id, (this.edges.get(id) ?? 0) | added);
  }

  update(id, held) {
    this.source(id, 0, held);
  }

  retire(id, cancel) {
    this.update(id, 0);
    this.sources.delete(id);
    if (!cancel) this.released |= this.edges.get(id) ?? 0;
    this.edges.delete(id);
    this.pending = this.released;
    for (const mask of this.edges.values()) this.pending |= mask;
  }

  // Replacement can happen between two samples, even with a neutral new pad.
  acceptsPad(pad) {
    if (pad.armed && !pad.linked) return true;
    if (this.sources.has("pad")) this.retire("pad", true);
    return false;
  }

  sample() {
    const frame = super.sample();
    this.edges.clear();
    this.released = 0;
    return frame;
  }
}

export class SurfaceInput extends SampledInput {
  // Preserve FLOW and SECTOR's original horizontal touch sum and clamp.
  pointers = new Map();

  clear() {
    super.clear();
    this.pointers.clear();
  }

  pointer(id, action, cancel = false) {
    if (action) {
      this.pointers.set(id, action);
      this.update(id, B[action] ?? 0);
    } else {
      if (!this.pointers.delete(id)) return; // lost capture after normal up
      this.retire(id, cancel);
    }
    let x = 0;
    for (const held of this.pointers.values()) {
      if (held === "left") x -= 127;
      if (held === "right") x += 127;
    }
    this.source("touch", Math.max(-127, Math.min(127, x)), 0);
  }

  attach(el, action, enabled) {
    el.addEventListener("pointerdown", e => {
      if (!enabled() || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      this.pointer(e.pointerId, action);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      el.addEventListener(type, e => this.pointer(e.pointerId, null, type !== "pointerup"));
    }
  }
}

// The two original single-screen pages predate the IRON FRONT shell.
export function bindDisplay(canvas, running, pause) {
  const expand = document.getElementById("expand");
  const refocus = () => { if (running()) canvas.focus({preventScroll:true}); };
  window.addEventListener("pagehide", () => pause("Page hidden"));
  document.getElementById("sound").addEventListener("click", refocus);
  document.getElementById("ghost")?.addEventListener("change", refocus);
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.getElementById("console").requestFullscreen();
      refocus();
    } catch {
      pause("Fullscreen unavailable");
    }
  };
}
