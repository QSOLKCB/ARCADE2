import {B,U} from "./actions.js";
import {FIGHTERS,specification,active,canChain} from "./moves.js";
import {LEVELS} from "./levels.js";
import {FOES,clamp,drop,effect,equip,inZone,place,travel,wear} from "./world.js";

export function release(s,a) {
  if (!a.grab && !a.heldBy) return;
  const partner=[s.p,...s.enemies].find(t=>t.id===(a.grab || a.heldBy));
  if (partner) partner.grab=partner.heldBy=partner.grip=0;
  a.grab=a.heldBy=a.grip=0;
}

export function expire(s,reason) {
  if (!s.buffer) return;
  s.stats.expired++;
  s.stats.last=s.stats.expiry=s.buffer.key+" · "+reason;
  s.buffer=null;
}

function relinquish(s,a) {
  if (a.id===s.reservation) {
    s.reservation=0;
    s.gap=12;
  }
}
function interrupt(s,a) {
  if (a===s.p) expire(s,"interrupted");
  if (a.attack) {
    s.stats.interruptions++;
    a.attack=null;
  }
  relinquish(s,a);
  release(s,a);
}
function instance(s,kind,key,face) {
  return {...specification(kind,key),id:s.serial++,key,face,age:0,victims:{}};
}
export function begin(s,a,key) {
  a.attack=instance(s,a.kind,key,key==="rear" ? -a.face : a.face);
  a.guard=false;
  a.run=0;
  if (key==="special") {
    a.meter=0;
    a.inv=a.attack.startup+a.attack.active;
  }
  if (key==="counter") { a.counter=0; a.inv=9; }
  if (key==="juggle") a.vz=56;
  if (a!==s.p) {
    s.reservation=a.id;
    a.turn++;
  }
}

// Advance existing states before accepting a new move. An attack started this
// tick therefore displays age zero, and active contact uses that same age.
export function advanceActor(s,a) {
  for (const k of ["inv","stun","wait","dodge","counter","evade","shield"]) if (a[k]) a[k]--;
  if (a.down && !--a.down) a.inv=a===s.p ? 28 : 8;
  if (a.grip && !--a.grip) release(s,a);
  const m=a.attack;
  if (!m) return;
  m.age++;
  if (m.age===m.startup+m.active && !a.grab) relinquish(s,a);
  if (m.age>=m.total) {
    relinquish(s,a);
    a.attack=null;
    if (a!==s.p) a.wait=a.boss ? 9 : 19;
  }
}

function reject(s,key) {
  s.stats.rejected++;
  s.stats.last=key+" · rejected";
}
function interaction(s) {
  const p=s.p;
  if (p.weapon) return {key:"toss",target:p.weapon};
  const near = (a,reach) => Math.abs(a.x-p.x)<=reach*U && Math.abs(a.y-p.y)<=15*U;
  const item=s.items.find(o=>o.uses && !o.owner && !o.flying && near(o,25));
  if (item) return {key:"equip",target:item.id};
  const opponent=s.enemies.find(a=>near(a,p.kind==="titan" ? 44 : 34) &&
    !a.down && !a.inv && a.grounded && !a.grab && !a.heldBy &&
    (!a.boss || a.stun || a.attack?.age>=a.attack?.startup+a.attack?.active));
  return opponent && {key:"grab",target:opponent.id};
}

function resolve(s,i,button) {
  const p=s.p, key=p.attack?.key;
  if (p.grab) {
    if (button===B.grab || button===B.heavy) return {key:"throw",target:p.grab};
    if (button===B.light && key!=="knee" && !p.kneed) return {key:"knee",target:p.grab};
    return null;
  }
  if (button===B.special) return p.meter===100 && {key:"special"};
  if (button===B.grab) return p.grounded && interaction(s);
  if (button===B.light && key==="launcher") return {key:"juggle"};
  if (!p.grounded) return {key:"air"};
  if (button===B.light) {
    if (p.counter) return {key:"counter"};
    if (p.weapon) {
      const item=s.items.find(o=>o.id===p.weapon);
      return {key:item.kind==="crate" ? "toss" : item.kind,target:item.id};
    }
    if (key==="light") return {key:"second"};
    if (p.run>=16) return {key:"run"};
    return {key:"light"};
  }
  if (button===B.kick) return {key:i.held&B.guard ? "rear" : "kick"};
  return {key:i.y<0 ? "launcher" : "heavy"};
}

function request(s,i,button,repeat=false) {
  const p=s.p,m=p.attack,command=resolve(s,i,button);
  const chain=m && command && m.follow.includes(command.key);
  // Non-cancels can only queue in the final six ticks for a fresh attack.
  // A command binds to this actor, move, target and expiry at acceptance.
  if (!command || s.buffer || p.down || p.stun || p.heldBy || p.dodge ||
      (m && !chain && (repeat || m.total-m.age>6)) ||
      (repeat && (p.grab || command.key==="toss"))) {
    if (!repeat) reject(s,command?.key || "unavailable");
    return;
  }
  const earliest=chain ? m.cancel[0] : m?.total ?? 0;
  const due=s.time+Math.max(0,earliest-(m?.age||0));
  s.buffer={...command,from:chain ? m.id : 0,due,until:chain ? s.time+m.cancel[1]-m.age : due+1};
  s.stats.accepted++;
  s.stats.last=command.key+" · queued";
}
function execute(s) {
  const c=s.buffer,p=s.p,m=p.attack;
  if (!c || s.time<c.due) return;
  if (s.time>c.until || (c.from && (m?.id!==c.from || !canChain(m,c.key)))) return expire(s,"window closed");
  if (!c.from && m) return;
  if (p.down || p.heldBy || p.stun || p.dodge) return expire(s,"disabled");
  if (c.key==="grab" || c.key==="equip") {
    if (!p.grounded || interaction(s)?.target!==c.target) return expire(s,"out of range");
    if (c.key==="equip") {
      const item=s.items.find(o=>o.id===c.target);
      if (!equip(p,item)) return expire(s,"unavailable");
      effect(s,"pickup",p,p.face,item.kind);
    } else {
      const t=s.enemies.find(e=>e.id===c.target);
      interrupt(s,t);
      p.face=Math.sign(t.x-p.x)||p.face;
      p.grab=t.id; p.grip=80; p.kneed=false; t.heldBy=p.id; t.guard=false;
      effect(s,"grab",t,p.face);
    }
  } else {
    if (c.target && c.target!==p.weapon && c.target!==p.grab) return expire(s,"target lost");
    if (c.key==="air" && p.grounded) return expire(s,"landed");
    if (c.key==="counter" && !p.counter) return expire(s,"counter closed");
    begin(s,p,c.key);
    if (c.key==="knee" || c.key==="throw") {
      if (c.key==="knee") p.kneed=true;
      p.grip=Math.max(p.grip,p.attack.startup+p.attack.active+1);
    }
  }
  s.stats.executed++;
  s.stats.last=c.key+" · executed";
  s.buffer=null;
}

const priority=[B.special,B.grab,B.heavy,B.kick,B.light];
export function commands(s,i,frozen) {
  const p=s.p,f=FIGHTERS[p.kind];
  const locked=p.down || p.stun || p.dodge || p.heldBy;
  if (!frozen) {
    if (i.x && !locked && (!p.attack || p.attack.age>=p.attack.startup+p.attack.active)) p.face=i.x;
    if (i.pressed&B.dodge) {
      if (!locked && !p.evade && !p.attack && !p.grab && p.grounded && !s.buffer) {
        p.dx=i.x || (i.y ? 0 : p.face); p.dy=i.y;
        p.dodge=f.dodge; p.inv=Math.max(p.inv,f.dodge); p.evade=34;
        effect(s,"dodge",p);
      } else reject(s,"dodge");
    }
    if (i.pressed&B.jump) {
      if (!locked && !p.dodge && !p.attack && !p.grab && p.grounded && !s.buffer) {
        p.vz=f.jump; p.grounded=false;
        effect(s,"jump",p);
      } else reject(s,"jump");
    }
    p.guard=!!(i.held&B.guard) && !locked && !p.dodge && p.grounded && !p.attack && !p.grab;
  }
  const edges=priority.filter(b=>i.pressed&b);
  if (edges.length) {
    request(s,i,edges[0]);
    for (const _ of edges.slice(1)) reject(s,"simultaneous");
  } else if (!frozen && !s.buffer && !p.grab && !locked && !p.dodge) {
    const repeat=[B.heavy,B.kick,B.light].find(b=>i.held&b);
    if (repeat && (!p.attack || (repeat===B.light && p.attack.key==="light" &&
        canChain(p.attack,"second")))) request(s,i,repeat,true);
  }
  if (!frozen) execute(s);
}

export function movePlayer(s,i,walls) {
  const p=s.p, f=FIGHTERS[p.kind];
  if (!i.x || p.runDir!==i.x || p.attack || p.guard || p.stun || p.down || p.grab || !p.grounded || p.dodge) p.run=0;
  else p.run++;
  p.runDir=i.x;
  let speed=f.speed+(p.run>=16 ? 13 : 0);
  if (p.down || p.stun || p.heldBy) speed=0;
  else if (p.guard || p.grab) speed=Math.floor(speed/2);
  else if (p.attack && p.grounded) speed=Math.floor(speed*(p.attack.key==="run" ? .85 : .5));
  const x=p.dodge ? p.dx : i.x,y=p.dodge ? p.dy : i.y;
  if (p.dodge) speed=f.speed+46;
  if (x && y) speed=Math.round(speed*181/256);
  const drive=active(p.attack) ? (p.attack.drive||0)*p.attack.face : 0;
  travel(s,p,x*speed+drive,y*Math.round(speed*.81),walls);
}

function tactic(s,e) {
  if (e.boss) {
    const pattern=LEVELS[s.level].patterns[e.phase-1];
    return pattern[e.turn%pattern.length];
  }
  if (e.weapon) return s.items.find(o=>o.id===e.weapon).kind;
  if (e.kind==="elite" && e.turn%2) return "slash";
  return FOES[e.kind].key;
}

export function pursue(s,e,walls) {
  const p=s.p,dx=p.x-e.x,dy=p.y-e.y,side=Math.sign(dx)||e.face;
  e.guard=false;
  let x=0,y=0;
  if (!e.stun && !e.down && !e.heldBy && !e.grab) {
    if (e.attack) {
      const m=e.attack;
      if (["vault","dive"].includes(m.key) && m.age===m.startup-11) e.vz=62;
      if (active(m)) x=m.face*(m.drive||0);
    } else {
      e.face=side;
      const key=tactic(s,e), spec=specification(e.kind,key);
      const reach=spec.reach-5+(spec.drive ? 12 : 0);
      const close=Math.abs(dx)<=reach*U && Math.abs(dy)<=(spec.depth-2)*U;
      const canReserve=!s.gap && !s.reservation && !e.wait && !e.inv && !p.down &&
        !p.heldBy && !p.inv && !(s.lastAttacker===e.id && e.kind==="elite" &&
          s.enemies.some(t=>t.kind==="elite" && t!==e && !t.stun && !t.down && !t.wait &&
            Math.abs(t.x-p.x)<65*U && Math.abs(t.y-p.y)<16*U));
      if (close && canReserve) {
        begin(s,e,key);
        s.lastAttacker=e.id;
      } else {
        const lane=(e.id%2 ? 1 : -1);
        const circling=s.reservation && !e.wait;
        const speed=FOES[e.kind].speed+(e.boss && e.phase===2 ? 7 : 0);
        // While a teammate has the floor, runners cut behind and elites
        // take opposite sides. Guards cover their front between attacks.
        const flank=circling && (e.kind==="runner" || e.kind==="elite");
        const offset=flank ? (e.kind==="elite" ? lane : -p.face)*63 : -side*Math.max(21,reach-13);
        const tx=clamp(p.x+offset*U,20*U,s.gate);
        const ty=clamp(p.y+(circling ? lane*25*U : 0),146*U,245*U);
        x=clamp(tx-e.x,-speed,speed);
        y=clamp(ty-e.y,-speed,speed);
        if (e.kind==="guard" || (e.boss && [1,5].includes(s.level))) {
          e.guard=!e.wait && (s.time+e.id*11)%79<54;
        }
      }
    }
  }
  // Yield to the player and spread along the belt. Already telegraphed
  // attacks keep their line. Grounded fighters can pass via another lane.
  if (!e.attack && !e.down && !e.grab && !e.heldBy && e.grounded) {
    if (p.grounded && !p.dodge && Math.abs(dx)<25*U && Math.abs(dy)<13*U) {
      x=-side*Math.min(32,25*U-Math.abs(dx));
    }
    if (!e.stun) for (const other of s.enemies) {
      if (other===e || other.down || !other.grounded) continue;
      const gapX=e.x-other.x, gapY=e.y-other.y;
      if (Math.abs(gapX)<29*U && Math.abs(gapY)<18*U) {
        const sideStep=Math.sign(gapY)||Math.sign(e.id-other.id);
        y+=sideStep*18;
        x+=(Math.sign(gapX)||sideStep)*13;
      }
    }
  }
  travel(s,e,x,y,walls);
}

function reaches(a,t,m) {
  const d=(t.x-a.x)*m.face;
  if ((m.radial ? Math.abs(d)>m.reach*U : d < -5*U || d>m.reach*U) ||
      Math.abs(t.y-a.y)>m.depth*U || Math.abs(t.z-a.z)>m.height*U) return false;
  if (m.key==="juggle" && t.z===0) return false;
  return true;
}

// Detect first, then settle the full list. A retaliating strike already in
// contact survives interruption. One target cannot be billed twice for the
// same instance and pulse. Damage is clipped against remaining HP.
export function settle(s) {
  const {p}=s, actors=[p,...s.enemies], hits=[];
  function contact(m,t,source,face=m.face) {
    if (t.inv || t.down || !t.hp) return false;
    const last=m.victims[t.id];
    if (last!==undefined && (!m.cadence || s.time-last<m.cadence)) return false;
    m.victims[t.id]=s.time;
    const blocked=t.guard && !m.breaker && t.face===-face &&
      !(t.boss && m.key===LEVELS[s.level].weakness);
    hits.push({m,t,source,face,blocked});
    return true;
  }
  for (const a of actors) {
    const m=a.attack;
    if (a.crash) {
      const c=a.crash;
      c.age++;
      for (const t of s.enemies) if (a!==t && reaches(a,t,c)) contact(c,t,p.id);
      if (c.age>=17 || !a.down) a.crash=null;
    }
    if (a.grab && m?.key==="clinch" && m.age===m.startup+17) {
      release(s,a);
      contact(m,p,a.id);
      relinquish(s,a);
    }
    if (!active(m)) continue;
    if (m.age===m.startup) effect(s,"swing",a,m.face,m.key,m.heavy);
    if (m.key==="toss") {
      const item=drop(s,a);
      if (item) {
        const crate=item.kind==="crate";
        const projectile={...m,key:item.kind,victims:{}};
        Object.assign(projectile,{damage:crate ? 40 : m.damage+item.uses*2,reach:20,
          height:36,down:crate ? 34 : 22,breaker:true,heavy:true,knock:crate ? 98 : 70});
        Object.assign(item,{flying:true,attack:projectile,z:22*U,life:35});
      }
      continue;
    }
    if (m.key==="clinch") {
      if (!a.grab && !p.inv && !p.down && !p.heldBy && reaches(a,p,m)) {
        interrupt(s,p);
        p.heldBy=a.id;
        p.guard=false;
        a.grab=p.id;
        effect(s,"grab",p,a.face);
      }
      continue;
    }
    const heldStrike=m.key==="knee" || m.key==="throw";
    let struck=false;
    const weapon=["pipe","club","bottle"].includes(m.key);
    if (weapon && !a.weapon) continue;
    const targets=a===p ? s.enemies : [p];
    for (const t of targets) {
      if (heldStrike && a.grab!==t.id) continue;
      if (!reaches(a,t,m)) continue;
      if (contact(m,t,a.id,m.radial ? Math.sign(t.x-a.x)||a.face : m.face)) struck=true;
    }
    if (a===p && !heldStrike) for (const o of s.items) {
      if (o.hp && reaches(a,o,m) && contact(m,o,p.id)) struck=true;
    }
    if (struck && weapon && !m.worn) { m.worn=true; wear(s,a); }
  }

  for (const o of s.items) if (o.flying) {
    const m=o.attack;
    o.x+=m.face*(o.kind==="crate" ? 7 : 10)*U;
    o.z=Math.max(0,Math.min(24*U,(o.life-1)*3*U));
    const targets=[...s.enemies,...s.items.filter(t=>t.hp)];
    targets.sort((a,b)=>Math.abs(o.x-a.x)-Math.abs(o.x-b.x));
    if (targets.some(t=>Math.abs(t.x-o.x)<=16*U && Math.abs(t.y-o.y)<=m.depth*U &&
        t.z<=m.height*U && contact(m,t,p.id)) || !--o.life || o.x<0 || o.x>s.exit) {
      o.spent=true;
      effect(s,"break",o,m.face,o.kind,true);
    }
  }
  for (const z of s.zones) {
    if (z.dir) continue;
    const phase=(s.local+z.offset)%z.period;
    z.warning=phase>=z.period-32;
    z.active=phase<12;
    if (!z.active) { z.pulse=null; continue; }
    z.pulse??=instance(s,"","hazard",1);
    for (const a of actors) {
      if (a.z<14*U && inZone(a,z)) contact(z.pulse,a,0,Math.sign(a.x-z.x)||1);
    }
  }

  for (const hit of hits) {
    const {m,t,face,blocked,source}=hit;
    const event={id:m.id,target:t.id,source,move:m.key,blocked,damage:0};
    s.contacts.push(event);
    if (blocked) {
      s.stats.blocks++;
      if (t===p) { p.counter=24; p.meter=Math.min(100,p.meter+9); }
      effect(s,"block",t,face,m.key);
      s.hitstop=Math.max(s.hitstop,2);
      continue;
    }
    if (!t.hp) continue;
    const weak=t.boss && m.key===LEVELS[s.level].weakness;
    const raw=weak ? Math.ceil(m.damage*1.5) : m.damage;
    const damage=Math.min(t.hp,t.shield ? Math.ceil(raw/2) : raw);
    event.damage=damage;
    t.hp-=damage;
    s.hitstop=Math.max(s.hitstop,m.heavy ? 5 : 3);
    effect(s,"hit",t,face,m.key,m.heavy);
    if (t.owner!==undefined) {
      if (!t.hp) {
        effect(s,"break",t,face,t.kind,true);
        if (t.drop) place(s,t.drop,t.x,t.y);
        t.spent=true;
        s.score+=50;
      }
      continue;
    }
    if (source===p.id) {
      const stats=s.stats;
      stats.hits++; stats.damage+=damage;
      stats.combo++;
      stats.bestCombo=Math.max(stats.bestCombo,stats.combo);
      s.comboUntil=s.time+58;
      if (m.key!=="special") p.meter=Math.min(100,p.meter+7);
      s.score+=damage*4+Math.min(stats.combo,15)*5;
    }
    if (t===p) {
      s.stats.received+=damage;
      s.stats.combo=0;
      p.meter=Math.min(100,p.meter+damage);
      p.guard=false;
      p.inv=m.cadence ? m.cadence : 26;
      p.counter=0;
    }
    if (t.boss && t.phase===1 && t.hp>0 && 2*t.hp<=t.maxHp) {
      t.phase=2;
      t.turn=0;
      effect(s,"phase",t);
    }
    const finalSpin=m.key==="special" && m.age>=m.startup+12;
    const down=finalSpin ? 35 : m.down;
    const windup=t.attack && t.attack.age<t.attack.startup+t.attack.active;
    const armour=windup && (!t.attack.interruptible || (t.boss && t.phase===2));
    if (!t.hp || (!armour || m.breaker || weak) && m.key!=="knee") {
      interrupt(s,t);
      t.stun=m.stun+(weak ? 9 : 0);
      t.push=face*(finalSpin ? 94 : m.knock);
      if (m.lift) { t.vz=m.lift; t.grounded=false; }
      if (down) {
        t.down=down; t.vz=48; t.grounded=false;
        s.stats.knockdowns++;
        if (m.key==="throw") t.crash=instance(s,"","collision",face);
      }
    }
    if (t.weapon && (!t.hp || down || t.kind==="carrier")) drop(s,t);
    if (!t.hp) {
      effect(s,"ko",t,face,t.kind,true);
      if (t!==p) {
        s.stats.kills++;
        s.score+=t.boss ? 2000 : 200;
      }
    }
  }
  s.items=s.items.filter(o=>!o.spent);
  const before=s.enemies.length;
  s.enemies=s.enemies.filter(a=>a.hp);
  if (before && !s.enemies.length) effect(s,"clear",p);
}
