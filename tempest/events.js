// One ordered stream per simulation instance. Run identity is supplied by
// construction, never by real time, device state or a random identifier.
export const TYPES=Object.freeze([
  "fire","enemy","impact","hit","blocked","fracture","explosion","destroy",
  "land","activate","phase","hurt","death","pickup","clear","dash","swap","boost","jump"
]);
export const EVENT_LIMIT=512;

export function emit(s,type,box,{source=box.id,target="",kind=box.kind||"",amount=0,dx=0,dy=0}={}) {
  if (!TYPES.includes(type)) throw Error("unknown impact event");
  const id=++s.eventCount;
  // Settlement never depends on space in the presentation channel. Preserve
  // the omitted count and sequence number even under synthetic overload.
  if (s.events.length>=EVENT_LIMIT) { s.omitted++; return; }
  s.events.push({id,tick:s.tick,level:s.level,type,x:box.x+box.w/2,y:box.y+box.h/2,
    source,target,kind,amount,dx,dy});
}

// Consumers accept an ordered stream, possibly with repeated or stale batches.
// A high water mark suffices because gaps are final. Reserve before invoking
// the callback, including when the observer re-enters or cannot play a cue.
export function createDelivery(names) {
  const stats=Object.create(null);
  for (const name of names) {
    if (stats[name]) throw Error("duplicate consumer");
    stats[name]={accepted:0,suppressed:0,last:0};
  }
  function accept(name,events,cb) {
    const row=stats[name];
    if (!row) throw Error("unknown consumer");
    for (const e of events) {
      if (!Number.isSafeInteger(e.id) || e.id<1) throw Error("invalid event sequence");
      if (e.id<=row.last) { row.suppressed++; continue; }
      row.accepted++; row.last=e.id;
      cb(e);
    }
  }
  return {accept,stats};
}
