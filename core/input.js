export const B = Object.freeze({jump:1,fire:2,dash:4,crouch:8,up:16,down:32});
export const DEFAULT_KEYS=Object.freeze({ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",Space:"jump",KeyJ:"fire",KeyZ:"fire",ShiftLeft:"dash",KeyL:"dash",KeyC:"crouch"});
const bits=Object.entries(B);
export class Input {
  constructor(bindings=DEFAULT_KEYS){this.bindings={...bindings};this.keys=new Set();this.blocked=new Set();this.sources=new Map();this.held=0;this.pending=0;}
  key(code,down,repeat=false,enabled=true){
    if(!down){this.keys.delete(code);this.blocked.delete(code);}
    else if(!repeat){this.keys.add(code);if(!enabled)this.blocked.add(code);}
    this.refreshKeys(); 
  }
  refreshKeys(){
    const actions=new Set([...this.keys].filter(k=>!this.blocked.has(k)).map(k=>this.bindings[k]));
    this.source("keys",127*(Number(actions.has("right"))-Number(actions.has("left"))),bits.reduce((m,[a,b])=>m|(actions.has(a)?b:0),0));
  }
  source(id,x,held){
    this.sources.set(id,{x,held});let all=0;
    for(const s of this.sources.values())all|=s.held;
    this.pending|=all&~this.held;this.held=all;
  }
  clear(){for(const k of this.keys)this.blocked.add(k);this.sources.clear();this.held=0;this.pending=0;}
  sample(){
    let x=0;for(const s of this.sources.values())x+=s.x;
    const result={x:Math.max(-127,Math.min(127,x)),held:this.held,pressed:this.pending};
    this.pending=0;return result;
  }
}
