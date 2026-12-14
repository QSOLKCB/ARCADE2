// Cosmetic sprites have no collision or authority. Allocate one bounded bank
// per visual lifetime. On pressure the oldest survivors keep their slots.
// Each recipe emits its identifying shapes before its replaceable fragments.
import {text} from "../iron/render.js";
import {glow} from "../breach/scenery.js";
import {U} from "./levels.js";

const {round,min,max,sin,cos,PI}=Math;
const capacities={classic:64,enhanced:208,spectacle:512};
const scale={classic:.35,enhanced:1,spectacle:2};
const white="#fff8ce",amber="#ff9939",blue="#77f2ff",pink="#ff506d",ink="#0a0b20";
export const tones={pulse:"#70fbff",comet:"#ffc83d",halo:"#e9a2ff",plasma:"#ff3e69"};
const bursts={
  fire:{muzzle:1,spark:4},enemy:{muzzle:1,smoke:3},impact:{spark:5},
  hit:{number:1,spark:6},blocked:{arc:1,spark:5},fracture:{shard:3,spark:3},
  destroy:{shard:9,smoke:5,spark:10},explosion:{ring:1,fire:9,smoke:8,spark:17,shard:7},
  land:{dust:10},jump:{dust:6},dash:{dust:10,arc:1},activate:{arc:1,spark:7},
  boost:{ring:1,arc:3,spark:10},phase:{ring:1,arc:4,smoke:8},
  pickup:{spark:12},clear:{ring:1,spark:18},hurt:{number:1,spark:8,smoke:4},
  death:{ring:1,fire:7,spark:16},swap:{spark:2}
};
const lifetime={spark:13,shard:28,smoke:34,ring:16,dust:17,fire:19,muzzle:4,arc:7,number:24};

export function makePool({profile="enhanced",capacity=512}={}) {
  const limit=max(0,min(512,Math.floor(capacity)));
  return {slots:Array.from({length:limit},()=>({})),capacity:min(limit,capacities[profile]),
    count:0,dropped:0,peak:0};
}

export function evolve(pool,{profile="enhanced"}) {
  pool.capacity=min(pool.slots.length,capacities[profile]);
  let n=0;
  for(let i=0;i<pool.count;i++) {
    const f=pool.slots[i];
    if(++f.age>=f.life) continue;
    if(n>=pool.capacity) { pool.dropped++; continue; }
    if(n!==i) {
      pool.slots[i]=pool.slots[n];
      pool.slots[n]=f;
    }
    n++;
  }
  pool.count=n;
}

export function burst(pool,e,{profile="enhanced",motion=1}) {
  const recipe=bursts[e.type];
  if(!recipe) return;
  // An event-local sequence makes re-rendering and other consumer budgets
  // irrelevant to a burst. No shared random stream is advanced.
  let seed=(e.id*40503)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const col=tones[e.kind]??(e.type==="hurt"||e.type==="enemy"?pink:
    e.type==="blocked"||e.kind==="glass"||e.type==="boost"?blue:amber);
  const density=scale[profile]*(.3+.7*motion);
  for(const kind in recipe) {
    const num=recipe[kind]===1?1:max(1,round(recipe[kind]*density));
    for(let i=0;i<num;i++) {
      if(pool.count>=pool.capacity) { pool.dropped+=num-i; break; }
      const f=pool.slots[pool.count++];
      f.x=e.x/U; f.y=e.y/U;
      f.kind=kind; f.age=0; f.angle=rand()*2*PI;
      f.color=col; f.value=e.amount;
      f.life=max(3,round(lifetime[kind]*(.75+.5*rand())));
      f.size=rand(); f.gravity=0;
      const speed=(.8+rand()*3)*(.15+.85*motion);
      f.vx=cos(f.angle)*speed; f.vy=sin(f.angle)*speed;
      switch(kind) {
        case "spark": f.gravity=.052*motion; break;
        case "shard": f.vy-=1.3*motion; f.gravity=.14*motion; break;
        case "fire": f.vx*=.56; f.vy=f.vy*.56-motion; break;
        case "smoke": f.vx*=.3; f.vy=f.vy*.32-.94*motion; break;
        case "dust": f.vy=-motion*(.1+.7*rand()); f.y+=3; break;
        case "number": f.vx*=.12; f.vy=-motion*.85; f.y-=12; break;
        case "muzzle": {
          const length=Math.hypot(e.dx,e.dy)||1;
          f.angle=Math.atan2(e.dy,e.dx);
          f.vx=f.vy=0;
          if(e.type==="fire") {
            f.x+=e.dx/length*15;
            f.y+=e.dy/length*15;
          }
          break;
        }
        default: f.vx=f.vy=0;
      }
    }
  }
  pool.peak=max(pool.count,pool.peak);
}

export function arc({line},x,y,X,Y,t,color) {
  let u=x,v=y;
  const count=7;
  for(let j=1;j<=count;j++) {
    const a=j/count, noise=j===count?0:sin(t*.88+j*j)*3;
    const p=x+(X-x)*a+noise,q=y+(Y-y)*a-noise;
    line(u,v,p,q,color);
    u=p; v=q;
  }
}

function ring({rect},x,y,r,color) {
  for(let j=0;j<44;j++) {
    const a=2*j*PI/44;
    rect(x+r*cos(a),y+r*sin(a),2,2,color);
  }
}

// Age has already advanced once per presentation tick. Reading twice leaves
// positions, velocities, pool pressure and emission counters unchanged.
export function paintEffects(b,pool,cam,{flashes=false,motion=1,profile="enhanced"}={}) {
  const {ctx,rect,line,disc}=b;
  ctx.save();
  for(let i=0;i<pool.count;i++) {
    const f=pool.slots[i], age=f.age, a=age/f.life, k=1-a;
    const x=round(f.x+age*f.vx),y=round(f.y+age*(f.vy+.5*f.gravity*age));
    if(x<cam-62||x>cam+542||y>320||y< -54) continue;
    const radius=round(2+6*f.size);
    ctx.globalAlpha=min(1,k*2);
    switch(f.kind) {
      case "number":
        if(!f.value) break;
        text(b,x-4,y,String(f.value),ink);
        text(b,x-5,y-1,String(f.value),f.color===pink?pink:white);
        break;
      case "muzzle": {
        const dx=cos(f.angle),dy=sin(f.angle);
        if(flashes) glow(b,x,y,26,f.color,"82");
        for(let j=-1;j<=1;j++) {
          const u=x+(dx*12-dy*j*7)*k,v=y+(dy*12+dx*j*7)*k;
          line(x-1,y-1,u-1,v-1,f.color,3);
          line(x,y,u,v,white);
        }
        break;
      }
      case "ring": {
        const r=round(7+motion*45*(1-k*k));
        ring(b,x,y,r,f.color);
        if(profile==="spectacle"&&motion) ring(b,x,y,r*.74,white);
        if(flashes && a<.36) glow(b,x,y,57,f.color,"a8");
        break;
      }
      case "dust": case "smoke": {
        const r=round(radius*(.45+.85*a));
        disc(x,y,r,f.kind==="dust"?"#deb89d64":"#231e36a0");
        rect(x-r*.6,y-r,r,1,"#ffbf948a");
        break;
      }
      case "fire": {
        const r=round(k*(radius+4));
        disc(x,y,r+2,"#f4432e99");
        disc(x,y,r,amber);
        disc(x,y+1,round(r*.61),white);
        break;
      }
      case "spark":
        line(x,y,x-f.vx*2*k,y-(f.vy+f.gravity*age)*2*k,f.color);
        rect(x,y,1,1,white);
        break;
      case "shard": {
        const angle=f.angle+age*.32*motion;
        const u=x+cos(angle)*radius*.65,v=y+sin(angle)*radius*.65;
        line(x-1,y-1,u-1,v-1,ink,3);
        line(x,y,u,v,f.color);
        break;
      }
      case "arc": {
        const d=9+radius*2;
        arc(b,x,y,x+cos(f.angle)*d,y+sin(f.angle)*d,age,blue);
        break;
      }
    }
  }
  ctx.restore();
}
