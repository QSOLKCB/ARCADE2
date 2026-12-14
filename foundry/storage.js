import {admit,canonical,parseProject} from "./schema.js";

// Alternating single-key writes. Never destroy the most recent admitted save
// before the browser has accepted its replacement. No shared index or PB keys.
const prefix="arcade2.foundry.1/";
function key(id,slot) {
  if (!/^[a-z][a-z0-9-]{0,31}$/.test(id)) throw Error("Invalid project key");
  return prefix+id+"/"+slot;
}
export class Library {
  constructor(storage) { this.storage=storage; }
  get db() { return this.storage??globalThis.localStorage; }
  #read(id) {
    const records=[];
    let damaged=0;
    for (const slot of [0,1]) {
      const text=this.db.getItem(key(id,slot));
      if (text===null) continue;
      try {
        const split=text.indexOf("\n");
        const order=Number(text.slice(0,split));
        if (split<1 || !Number.isSafeInteger(order) || order<1) throw Error();
        const project=parseProject(text.slice(split+1));
        if (project.id!==id) throw Error();
        records.push({project,order,slot});
      } catch {damaged++;}
    }
    if (damaged) this.warning="Damaged local save for "+id+". Only intact copies are shown.";
    return records.sort((a,b)=>b.order-a.order)[0];
  }
  #all() {
    this.warning="";
    const ids=new Set(), db=this.db;
    for (let i=0;i<db.length;i++) {
      const name=db.key(i);
      if (!name?.startsWith(prefix)) continue;
      const match=/^([a-z][a-z0-9-]{0,31})\/[01]$/.exec(name.slice(prefix.length));
      if (match) ids.add(match[1]);
    }
    return [...ids].map(id=>this.#read(id)).filter(Boolean).sort((a,b)=>b.order-a.order);
  }
  list() { return this.#all().map(({project:{id,name,lab}})=>({id,name,lab})); }
  last() { return this.#all()[0]?.project??null; }
  load(id) {
    const item=this.#read(id);
    if (!item) throw Error("No intact local project for "+id);
    return item.project;
  }
  save(project) {
    const text=canonical(admit(project));
    const all=this.#all(), old=all.find(r=>r.project.id===project.id);
    const order=Math.max(Date.now(),(all[0]?.order??0)+1);
    if (!Number.isSafeInteger(order)) throw Error("Invalid local save order");
    this.db.setItem(key(project.id,old?.slot===0?1:0),order+"\n"+text);
  }
  remove(id) { for (const n of [0,1]) this.db.removeItem(key(id,n)); }
}
