import {createDelivery} from "../tempest/events.js";
import {createVisual,advance,observe} from "./render.js";
import {audioStats,audioTick,resetAudio} from "./sound.js";

// One observer per live or playback transport. Only detached views cross
// this boundary. Several ticks can elapse between two canvas submissions.
export function createObserver() {
  return {
    audio:audioStats,
    reset(s,options) {
      this.delivery = createDelivery(["visual","audio"]);
      this.visual = createVisual(options);
      resetAudio();
      advance(this.visual,s,options);
    },
    tick(s,options) {
      advance(this.visual,s,options);
      const events = [];
      this.delivery.accept("visual",s.events,e=>observe(this.visual,e,options));
      this.delivery.accept("audio",s.events,e=>events.push(e));
      audioTick({events,level:s.level,tick:s.tick,boss:!!s.boss,x:s.p.x+s.p.w/2,ended:s.ended});
    }
  };
}
