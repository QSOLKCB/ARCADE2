import {createVisual,advance,observe} from "./render.js";
import {createDelivery} from "./events.js";
import {resetAudio,audioStats,audioTick} from "./sound.js";

const drawings = ["visual","camera","animation"];
const consumers = [...drawings,"audio"];

// Owned by one live transport. A restart or verified playback calls reset.
// All arguments are detached. Rendering and inspecting the same frame do
// not advance any consumer. The last nonempty batch supports the explicit
// duplicate probe even when the player pauses between impacts.
export function createObserver() {
  return {
    audio:audioStats,
    reset(s,options) {
      this.delivery = createDelivery(consumers);
      this.visual = createVisual(options);
      this.lastBatch = [];
      resetAudio();
      advance(this.visual,s,options);
    },
    tick(s,options) {
      advance(this.visual,s,options);
      const events = [];
      if (s.events.length) {
        this.lastBatch = s.events;
        for (const name of drawings) {
          this.delivery.accept(name,s.events,event=>observe(this.visual,event,options,name));
        }
        this.delivery.accept("audio",s.events,event=>events.push(event));
      }
      audioTick({events,level:s.level,tick:s.tick,boss:s.arena,x:s.p.x+s.p.w/2,ended:s.ended});
    },
    repeat() {
      let admitted = 0;
      for (const name of consumers) this.delivery.accept(name,this.lastBatch,()=>admitted++);
      return admitted;
    }
  };
}
