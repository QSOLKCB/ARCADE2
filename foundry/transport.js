import {FixedClock} from "../vendor/vanillajs/time.js";
import {Input} from "../core/input.js";
import {Controls} from "../kinetic/input.js";
import {requireCompiled} from "./schema.js";
import {start,advance,view} from "./adapters.js";
import {record,requireVerified} from "./replay.js";

function controls(lab) {
  if (lab==="sector") return new Input({
    KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",KeyW:"up",ArrowUp:"up",
    KeyS:"down",ArrowDown:"down",Space:"jump",KeyJ:"fire"
  });
  const input=new Controls();
  input.bindings={KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",
    Space:"jump",KeyQ:"drop",KeyE:"use",ShiftLeft:"run",ShiftRight:"run"};
  return input;
}

export class Transport {
  #state;
  #input;
  #last=null;
  #clock=new FixedClock({step:1/60});
  #frames=[];
  constructor(compiled,index=0,replay=null) {
    requireCompiled(compiled);
    if (replay) requireVerified(compiled,index,replay);
    Object.defineProperties(this,{compiled:{value:compiled},index:{value:index},replay:{value:replay}});
    this.#input=controls(compiled.project.lab);
    this.restart();
  }
  get tick(){return this.#state.tick;}
  get inputs(){return this.#frames.slice();}
  get ended(){return this.#state.ended;}
  get paused(){return this.#clock.paused;}
  get complete(){return !!this.ended || this.tick===this.replay?.inputs.length;}
  view(){return view(this.#state);}
  finish(){return record(this.compiled,this.index,this.#frames);}
  pause(){
    this.#input.clear();
    this.#clock.setPaused(true);
    this.#last=null;
  }
  resume(){
    if (!this.complete) {
      this.#last=null;
      this.#clock.setPaused(false);
    }
  }
  restart(){
    this.pause();
    this.#clock.reset();
    this.#state=start(this.compiled,this.index);
    this.#frames=[];
    this.resume();
  }
  key(event) {
    const {code,type,repeat,ctrlKey,metaKey,altKey}=event;
    if (!Object.hasOwn(this.#input.bindings,code)) return false;
    // Always retire the key, even if focus moved from the canvas. Native
    // buttons still need their Space keyup to deliver the activation click.
    if (type==="keydown") event.preventDefault?.();
    if (!this.replay)
      this.#input.key(code,type==="keydown",repeat,!this.paused && !ctrlKey && !metaKey && !altKey);
    return true;
  }
  frame(now) {
    if (this.paused) return;
    const seconds=Math.max(0,now-(this.#last??now))/1000;
    this.#last=now;
    return this.#clock.advance(seconds,()=>{
      let frame;
      if (this.replay) frame=this.replay.inputs[this.tick];
      else if (this.compiled.project.lab==="kinetic") frame=this.#input.frame();
      else {
        frame=this.#input.sample();
        frame.x=Math.sign(frame.x);
      }
      advance(this.#state,frame);
      this.#frames.push(Object.freeze(frame));
      if (this.complete) this.pause();
    });
  }
}
