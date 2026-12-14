import {createBody2D,stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {WeaponTimer} from "../vendor/vanillajs/weapons.js";
import {B} from "./input.js";
export const HZ=60, DT=1/HZ, SCALE=256, LIMIT=18000;
export const PRESETS=Object.freeze({legacy:Object.freeze({speed:320,acceleration:20,drag:12,jump:400,gravity:12,cadence:12,buffer:0}),flow:Object.freeze({speed:448,acceleration:96,drag:110,jump:480,gravity:9,cadence:8,buffer:6})});
export const RANGES=Object.freeze({speed:[100,512],acceleration:[8,180],drag:[8,180],jump:[250,512],gravity:[6,24],cadence:[3,30],buffer:[0,12]});
export function config(profile,tuning={}){
 if(!Object.hasOwn(PRESETS,profile)||!tuning||typeof tuning!=="object"||Array.isArray(tuning))throw Error("invalid profile");
 const c={...PRESETS[profile],...tuning};
 if(Object.keys(c).length!==Object.keys(RANGES).length)throw Error("unknown tuning");
 for(const [k,[lo,hi]] of Object.entries(RANGES))if(!Number.isInteger(c[k])||c[k]<lo||c[k]>hi)throw Error("invalid "+k);
 return c;
}
const targets=[{x:330,z:0},{x:510,z:1},{x:690,z:-1},{x:850,z:0},{x:1070,z:1},{x:1300,z:-1},{x:1510,z:0}];
export function create(profile="flow",tuning={}){
 const c=config(profile,tuning);
 return {profile,c,tick:0,body:createBody2D({x:80*SCALE,grounded:true}),z:0,facing:1,crouched:false,hp:5,dash:0,cooldown:0,buffer:0,bufferAt:-1,lastJumpDelay:-1,lastShotTick:-1,shots:0,hits:0,jumps:0,clear:false,ended:false,weapon:new WeaponTimer({magazineSize:LIMIT,reserve:0,interval:c.cadence/HZ}),bullets:[],enemies:targets.map((e,i)=>({...e,id:i,hp:3,phase:i*19})),incoming:[],inv:0,flash:0};
}
export function validInput(i){return i&&Number.isInteger(i.x)&&Math.abs(i.x)<=127&&Number.isInteger(i.held)&&i.held>=0&&i.held<=63&&Number.isInteger(i.pressed)&&i.pressed>=0&&i.pressed<=63;}
const approach=(a,b,s)=>a<b?Math.min(a+s,b):Math.max(a-s,b);
export function step(s,i){
 if(!validInput(i))throw Error("invalid input");
 if(s.ended)return;
 const c=s.c, t=++s.tick;
 const held=b=>Boolean(i.held&b),edge=b=>Boolean(i.pressed&b);
 if(s.inv)s.inv--;if(s.cooldown)s.cooldown--;if(s.flash)s.flash--;
 if(i.x)s.facing=Math.sign(i.x);
 s.crouched=held(B.crouch);
 if(edge(B.dash)&&!s.cooldown){s.dash=9;s.cooldown=48;}
 if(edge(B.jump)){s.buffer=c.buffer+1;s.bufferAt=t;}
 const jump=s.buffer>0&&s.body.grounded&&!held(B.crouch);
 if(jump){s.jumps++;s.lastJumpDelay=t-s.bufferAt;s.buffer=0;}
 else if(s.buffer)s.buffer--;
 let speed=Math.max(1,Math.round(c.speed*(i.x?Math.abs(i.x)/127:1)*(held(B.crouch)?0.5:1)));
 const impulse=s.dash?512*s.facing:0;if(s.dash)s.dash--;
 // Flow permits variable jump height; legacy uses the committed launch arc.
 const body=s.profile==="flow"&&!held(B.jump)&&!jump&&s.body.vy>100?createBody2D({...s.body,vy:100}):s.body;
 s.body=stepBody2D(body,{x:Math.sign(i.x),jump,impulseX:impulse},{profile:"platform",bounds:{minX:24*SCALE,maxX:1760*SCALE,minY:0,maxY:150*SCALE},motor:{speed,acceleration:c.acceleration,drag:c.drag,jumpSpeed:c.jump,gravity:c.gravity,fallSpeed:512}});
 const lane=(Number(held(B.down))-Number(held(B.up)))*256;
 if(lane)s.z=approach(s.z,lane,18);
 const fire=s.profile==="flow"?held(B.fire)||edge(B.fire):edge(B.fire);
 if(s.weapon.step(DT,{fire}).some(e=>e.type==="shot")){
   s.shots++;s.lastShotTick=t;s.flash=4;
   s.bullets.push({x:s.body.x/SCALE+s.facing*14,y:s.body.y/SCALE,z:s.z,dx:s.facing*12,ttl:100});
 }
 for(const b of s.bullets){
   const old=b.x;b.x+=b.dx;b.ttl--;
   const e=s.enemies.find(e=>e.hp>0&&Math.abs(b.z-e.z*256)<125&&b.y<42&&e.x>=Math.min(old,b.x)-9&&e.x<=Math.max(old,b.x)+9);
   if(e){e.hp--;s.hits++;b.ttl=0;}
 }
 s.bullets=s.bullets.filter(b=>b.ttl>0&&b.x>=0&&b.x<=1800);
 const px=s.body.x/SCALE,py=s.body.y/SCALE;
 for(const e of s.enemies){
   if(e.hp>0&&Math.abs(px-e.x)<310&&(t+e.phase)%135===0)
     s.incoming.push({x:e.x,z:e.z*256,dx:px<e.x?-3:3,ttl:110});
 }
 for(const b of s.incoming){
   const old=b.x;b.x+=b.dx;b.ttl--;
   if(px>=Math.min(old,b.x)-10&&px<=Math.max(old,b.x)+10&&Math.abs(s.z-b.z)<120&&py<24){
     b.ttl=0;if(!s.inv&&!s.dash){s.hp--;s.inv=60;}
   }
 }
 s.incoming=s.incoming.filter(b=>b.ttl>0&&b.x>=0&&b.x<=1800);
 s.clear=s.enemies.every(e=>e.hp===0)&&px>=1710;
 s.ended=s.clear||s.hp<=0||t>=LIMIT;
}
export function snapshot(s){
 const {weapon,...rest}=s;return {...rest,weapon:weapon.snapshot()};
}
export function replay(r){
 if(!r||r.schema!==1||typeof r.profile!=="string"||!Array.isArray(r.inputs)||r.inputs.length>LIMIT)throw Error("invalid replay");
 const s=create(r.profile,r.tuning);
 for(const i of r.inputs){if(s.ended)throw Error("input after terminal");step(s,i);}
 return s;
}
export async function digest(s){
 const bytes=new TextEncoder().encode(JSON.stringify(snapshot(s)));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
