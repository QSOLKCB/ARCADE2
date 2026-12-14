// Timing is measured on the action clock. Age zero is the acceptance tick.
// Distances here are pixels. knock is the first impulse in subunits per tick.
export const FIGHTERS = {
  juno:  {hp:140, speed:36, power:100, startup:0,  recovery:0,  reach:0,  jump:79, dodge:14},
  raven: {hp:118, speed:45, power:78,  startup:-1, recovery:-3, reach:-3, jump:92, dodge:18},
  titan: {hp:169, speed:29, power:125, startup:2,  recovery:4,  reach:9,  jump:70, dodge:11}
};

function move(startup,active,recovery,damage,reach,depth,knock,stun,traits={}) {
  return {startup,active,recovery,damage,reach,depth,knock,stun,interruptible:true,
    follow:[],cadence:0,height:24,...traits};
}
export const MOVES = {
  light:    move(3,3,10,10,43,15,10,15,{follow:["second","heavy","kick","launcher"]}),
  second:   move(3,4,12,13,49,16,12,18,{follow:["heavy","kick","launcher"]}),
  heavy:    move(8,5,19,29,55,17,74,20,{heavy:true,down:29,breaker:true}),
  kick:     move(5,5,15,19,62,19,59,15,{heavy:true}),
  run:      move(4,6,16,17,53,17,20,19,{drive:42,follow:["light","heavy","kick"]}),
  rear:     move(3,5,12,17,55,20,54,17,{breaker:true}),
  air:      move(2,12,9,23,61,19,58,19,{height:80,heavy:true}),
  knee:     move(3,3,12,16,36,14,0,14,{follow:["throw"],breaker:true}),
  throw:    move(4,2,17,34,38,15,122,21,{heavy:true,down:37,breaker:true}),
  launcher: move(6,4,17,18,50,16,10,22,{lift:75,breaker:true,follow:["juggle"]}),
  juggle:   move(3,7,13,28,64,21,79,25,{down:32,height:78,heavy:true}),
  counter:  move(2,6,11,25,59,21,38,22,{breaker:true,follow:["heavy","kick"]}),
  special:  move(3,13,23,17,96,46,15,20,{radial:true,cadence:6,breaker:true,heavy:true,height:75,interruptible:false}),
  pipe:     move(6,5,17,25,83,18,53,18,{heavy:true,breaker:true}),
  club:     move(8,6,21,36,70,23,78,24,{heavy:true,down:30,breaker:true}),
  bottle:   move(3,4,10,22,55,16,26,31,{breaker:true,follow:["heavy","kick"]}),
  toss:     move(4,1,13,24,19,16,73,21,{heavy:true,down:25,breaker:true}),
  jab:      move(17,4,21,7,42,13,21,10),
  rush:     move(15,7,25,9,45,13,32,13,{drive:39}),
  slam:     move(30,7,34,18,63,20,73,19,{heavy:true,down:25,interruptible:false}),
  clinch:   move(22,4,33,16,32,13,99,20,{breaker:true,heavy:true,down:32,height:8}),
  sweep:    move(21,6,24,11,62,20,36,14,{height:10,down:21}),
  vault:    move(20,9,24,11,52,15,54,14,{height:68,drive:34}),
  slash:    move(17,5,26,13,65,16,42,16),
  flurry:   move(16,12,29,7,52,17,14,10,{cadence:5,drive:14}),
  quake:    move(36,7,41,19,107,39,83,22,{heavy:true,radial:true,down:29,height:11,interruptible:false}),
  spin:     move(24,9,31,15,77,28,65,17,{heavy:true,radial:true}),
  charge:   move(24,12,35,16,51,15,74,18,{heavy:true,down:26,drive:61,interruptible:false}),
  dive:     move(26,9,29,14,61,18,51,18,{drive:44,height:75,heavy:true}),
  hazard:   move(32,12,60,13,0,0,52,17,{breaker:true,heavy:true,down:21}),
  collision:move(0,1,10,16,24,16,58,17,{down:23,heavy:true,breaker:true})
};

export function specification(kind,key) {
  const m = {...MOVES[key]}, f = FIGHTERS[kind];
  if (f) {
    m.startup = Math.max(1,m.startup+f.startup);
    m.recovery += f.recovery;
    m.reach = Math.max(0,m.reach+f.reach);
    m.damage = Math.round(m.damage*f.power/100);
    if (kind==="titan" && key==="throw") m.damage += 15;
    if (kind==="titan" && key==="special") m.depth += 15;
    if (kind==="raven" && key==="air") Object.assign(m,{damage:14,cadence:6,knock:21});
  } else if (["pipe","club","bottle"].includes(key)) {
    m.startup += 15;
    m.damage = Math.ceil(m.damage/2);
    m.recovery += 12;
  }
  m.total = m.startup + m.active + m.recovery;
  m.cancel = m.follow.length ? [m.startup + m.active, m.total-1] : null;
  return m;
}

export const active = m => m && m.age >= m.startup && m.age < m.startup+m.active;
export function canChain(m,key,age=m.age) {
  return m.follow.includes(key) && age>=m.cancel[0] && age<=m.cancel[1];
}
