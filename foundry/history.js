import {LABS,admit,blank,canonical,sources} from "./schema.js";
import {freeze} from "./data.js";

export const DEPTH=64;
export const freshId=()=>"p-"+crypto.randomUUID().replaceAll("-","").slice(0,30);
const copy=project=>freeze(structuredClone(admit(project)));
function room(project,index) {
  if (!Number.isInteger(index) || !project.levels[index]) throw Error("Select a room");
  return project.levels[index];
}

// Exact restoration of retained states. The cursor points between entries.
// Generation numbers never rewind when a redo branch is abandoned.
export class History {
  #current;
  #entries=[];
  #cursor=0;
  #revision=0;
  #serial=0;
  #imported;
  #busy=false;
  issues=[];
  constructor(project) {
    this.#current=copy(project);
    this.#imported=new Set(project.levels.flatMap(level=>[level.id,...level.entities.map(e=>e.id)]));
  }
  get project(){return this.#current;}
  get revision(){return this.#revision;}
  get undoDepth(){return this.#cursor;}
  get redoDepth(){return this.#entries.length-this.#cursor;}
  #check(){if (this.#busy) throw Error("Nested edit");}
  edit(label,change) {
    this.#check();
    this.#busy=true;
    const before=this.project, serial=this.#serial;
    try {
      const draft=structuredClone(before);
      const result=change(draft);
      if (typeof result?.then==="function") throw Error("Use synchronous edits");
      const after=copy(draft);
      if (after.id!==before.id || after.lab!==before.lab) throw Error("Open a new project to change target or ID");
      this.issues=[];
      if (canonical(after)===canonical(before)) return false;
      this.#entries.splice(this.#cursor,this.redoDepth,{label:String(label).slice(0,80),before,after});
      if (this.#entries.length>DEPTH) this.#entries.shift();
      this.#cursor=this.#entries.length;
      this.#current=after;
      this.#revision++;
      return true;
    } catch (error) {
      this.#serial=serial;
      this.issues=error.diagnostics??[{severity:"error",message:error.message}];
      throw error;
    } finally {this.#busy=false;}
  }
  undo() {
    this.#check();
    if (!this.undoDepth) return false;
    this.#current=this.#entries[--this.#cursor].before;
    this.issues=[];
    this.#revision++;
    return true;
  }
  redo() {
    this.#check();
    if (!this.redoDepth) return false;
    this.#current=this.#entries[this.#cursor++].after;
    this.issues=[];
    this.#revision++;
    return true;
  }
  #id(prefix,items) {
    let id;
    do { id=prefix+"-"+(++this.#serial); } while (this.#imported.has(id) || items.some(e=>e.id===id));
    return id;
  }
  place(index,type,x,y) {
    let id;
    this.edit("Place "+type,p=>{
      const {entities}=room(p,index);
      if (!Object.hasOwn(LABS[p.lab].types,type)) throw Error("Unknown entity");
      const {w,h,extra}=LABS[p.lab].types[type];
      id=this.#id(type,entities);
      const e={type,id,x,y,w,h,...structuredClone(extra)};
      if (type==="door") {
        const control=entities.find(c=>sources.includes(c.type));
        if (!control) throw Error("Place a switch, socket or plate before adding a door");
        e.links=[control.id];
      }
      entities.push(e);
    });
    return id;
  }
  paste(index,items,dx=16,dy=0) {
    const ids=new Map();
    this.edit("Paste selection",p=>{
      const {entities}=room(p,index);
      if (!items.length || items.length>128) throw Error("Select 1–128 objects");
      for (const e of items) {
        if (ids.has(e.id)) throw Error("Duplicate clipboard identity");
        ids.set(e.id,this.#id(e.type,entities));
      }
      for (const item of items) {
        const e=structuredClone(item);
        e.id=ids.get(e.id);
        e.x+=dx; e.y+=dy;
        if (e.links) e.links=e.links.map(id=>ids.get(id)??id);
        entities.push(e);
      }
    });
    return [...ids.values()];
  }
  remove(index,ids) {
    return this.edit("Remove selection",p=>{
      const level=room(p,index), selected=new Set(ids);
      const kept=level.entities.filter(e=>!selected.has(e.id));
      if (level.entities.length-kept.length!==selected.size) throw Error("Unknown selection");
      level.entities=kept;
    });
  }
  addLevel(index=null) {
    this.edit(index===null?"Add room":"Duplicate room",p=>{
      const level=index===null?blank(p.lab,p.id,p.name).levels[0]:structuredClone(room(p,index));
      level.id=this.#id("room",p.levels);
      level.name=index===null?"Room "+(p.levels.length+1):level.name.slice(0,43)+" copy";
      p.levels.push(level);
    });
    return this.project.levels.length-1;
  }
  removeLevel(index) {
    return this.edit("Remove room",p=>{room(p,index);p.levels.splice(index,1);});
  }
}
