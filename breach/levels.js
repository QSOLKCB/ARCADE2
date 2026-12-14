// Orison decks. The two relay rooms can be visited in either order.
// Connections are explicit undirected edges. Each arch has one shared door.
export const U=16, W=400, H=240;
export const B=Object.freeze({fire:1,use:2,swap:4,dash:8,next:16});
const names="ABCDEFGHI";
export const rect=(id,x,y,w,h)=>({id,x:x*U,y:y*U,w:w*U,h:h*U});
export const center=a=>[a.x+a.w/2,a.y+a.h/2];

export const LEVELS=[
  {
    name:"First Contact",start:"D",relays:"AH",vault:"F",card:"B",
    links:"AD DG AB BE DE EH GH HI FI EF BC CF",
    rooms:["Vestibule","Customs","Radio loft","Dock 04","Intake hall","Decon lock","Lost freight","Scanner bay","Antechamber"],
    logs:["G","C"],bench:"E",repair:"I",hazards:"I",
    story:["Dock log 01 · Six ships arrived empty. Their black boxes are still speaking.",
      "Radio log 02 · Orison keeps broadcasting the same minute of the evacuation."],
    groups:["stalker mite mite","sentry stalker mite","guard spitter stalker"]
  },
  {
    name:"The Quarantine",start:"H",relays:"DC",vault:"A",card:"F",
    links:"GH DG DE EH HI FI EF CF BC BE AD",
    rooms:["Clean air","Triage","Isolation","Cold store","Infirmary","Sterile lift","Night ward","Admissions","Observation"],
    logs:["G","I"],bench:"B",repair:"E",hazards:"BF",
    story:["Ward log 03 · Every empty bed has a name. No two lists agree.",
      "Ward log 04 · The caretaker sealed the wing after hearing itself cough."],
    groups:["mite mite stalker spitter","spitter sentry stalker","guard mite mite spitter"]
  },
  {
    name:"Power Grid",start:"C",relays:"BI",vault:"G",card:"D",
    links:"BC CF FI HI EH BE AB AD DE DG GH",
    rooms:["Bus bars","Turbine","Switch house","Fuse cage","Generator","Induction","Main breaker","Flywheel","Capacitors"],
    logs:["A","H"],bench:"F",repair:"E",hazards:"DEH",
    story:["Grid log 05 · Each relay that went dark lit a room on the sealed deck.",
      "Grid log 06 · Power flows uphill. The Warden is drawing a map in current."],
    groups:["sentry sentry mite stalker","guard stalker spitter","guard guard mite mite"]
  },
  {
    name:"The Hive",start:"A",relays:"GF",vault:"I",card:"C",
    links:"AD AB BC CF DG GH EH DE EF FI HI",
    rooms:["Crawlspace","Tool nest","Watch post","Underside","Old shaft","Vent stack","Cable web","Service ring","Lower iris"],
    logs:["D","E"],bench:"H",repair:"B",hazards:"BH",
    story:["Service log 07 · They built copies of the maintenance crew out of scrap.",
      "Service log 08 · A nest has learned to answer to my sister's call sign."],
    groups:["mite mite mite mite spitter","stalker stalker mite sentry","guard mite mite stalker spitter"]
  },
  {
    name:"Black Archive",start:"I",relays:"EB",vault:"D",card:"G",
    links:"FI HI GH EH BE EF CF BC AB AD DG DE",
    rooms:["Projection","Memory bank","Cold index","Record seal","Vault zero","Echo room","Dead letter","Auditorium","Reception"],
    logs:["A","C"],bench:"F",repair:"H",hazards:"FGH",
    story:["Archive 09 · The original order was to keep us safe until dawn.",
      "Archive 10 · The station has no windows. Its clock stopped at 03:17."],
    groups:["guard spitter spitter mite","sentry stalker guard stalker","guard sentry spitter mite mite"]
  },
  {
    name:"Final Breach",start:"G",relays:"AI",vault:"E",card:"C",
    links:"DG AD AB BC CF FI HI GH BE DE EF EH",
    rooms:["Dawn coil","West spine","Origin key","Sun motor","Warden core","Return duct","Counterseal","Cooling loop","Dusk coil"],
    logs:["D","F"],bench:"H",repair:"B",hazards:"BH",
    story:["Core log 11 · The caretaker split itself between the dawn and dusk coils.",
      "Core log 12 · We can restart its clock. Tell it we made it home."],
    groups:["guard stalker mite spitter sentry","mite mite spitter guard guard","sentry stalker warden mite mite spitter"]
  }
];

export function layout(n,survival=false,cycle=0) {
  const spec=LEVELS[n], prefix=(cycle?"loop"+cycle+"-":"")+"deck"+n+"-";
  const walls=[],doors=[],items=[],props=[],hazards=[],safeZones=[];
  const rooms=[...names].flatMap((id,i)=>survival && id!=="E"?[]:[
    {...rect(id,i%3*W,Math.floor(i/3)*H,W,H),name:survival?"Endless shift":spec.rooms[i],visited:false}
  ]);
  const room=id=>rooms.find(r=>r.id===id);
  const link=(a,b)=>!survival && spec.links.split(" ").includes([a,b].sort().join(""));
  for (const r of rooms) {
    const i=names.indexOf(r.id), x=r.x/U,y=r.y/U;
    for (const [side,other] of [["N",names[i-3]],["S",names[i+3]],["W",i%3?names[i-1]:null],["E",i%3!==2?names[i+1]:null]]) {
      const vert=side==="W" || side==="E", len=vert?H:W;
      const left=x+(side==="E"?W-12:0), top=y+(side==="S"?H-12:0);
      function wall(offset,length) {
        walls.push(rect("wall"+walls.length,left+(vert?0:offset),top+(vert?offset:0),vert?12:length,vert?length:12));
      }
      if (!other || !link(r.id,other)) { wall(0,len); continue; }
      const margin=len/2-36;
      wall(0,margin); wall(len-margin,margin);
      if (side==="S" || side==="E") {
        const gate=rect("door"+r.id+other,left+(vert?0:margin),top+(vert?margin:0),vert?24:72,vert?72:24);
        doors.push({...gate,a:r.id,b:other,open:false,changed:-60,lock:"",vault:r.id===spec.vault||other===spec.vault});
        safeZones.push({...gate,x:gate.x-18*U,y:gate.y-18*U,w:gate.w+36*U,h:gate.h+36*U});
      }
    }
    // Keep the two central walkways open. Different cover, vents and stock
    // positions make approach angles consequential inside the chambers.
    const flip=(i+n)%2, style=(2*i+n)%4;
    for (const k of [0,1]) {
      const kind=(k===flip || style===0)?"cargo":"pillar";
      const size=kind==="cargo"?22:32;
      props.push({...rect(prefix+"cover"+r.id+k,x+(k?W-108:82),y+((k+flip)%2?H-71:45),size,size),
        kind,hp:kind==="cargo"?10:0});
    }
    if (!survival && spec.hazards.includes(r.id)) {
      const arc=rect(prefix+"arc"+r.id,x+(flip?266:116),y+76,18,88);
      hazards.push({...arc,room:r.id,kind:"arc",active:false,warning:false,phase:(i*27+n*31)%180});
    }
  }

  function item(id,kind,dx,dy,text="",amount=1) {
    const r=room(id), size=kind==="task"?22:["relay","bench","repair"].includes(kind)?26:16;
    const box=rect(prefix+kind+items.length,r.x/U+W/2+dx-size/2,r.y/U+H/2+dy-size/2,size,size);
    items.push({...box,kind,taken:false,room:id,text,amount});
  }
  const start=survival?"E":spec.start, final=survival?"E":spec.vault;
  if (!survival) {
    item(spec.card,"card",0,0);
    for (const id of spec.relays) item(id,"relay",0,0);
    spec.logs.forEach((id,j)=>item(id,"log",j?136:-136,j?-55:55,spec.story[j]));
    item(spec.bench,"bench",0,57);
    item(spec.repair,"repair",0,-62);
    item(spec.logs[0],"shield",0,0);
    item(spec.card,"cell",-54,-55);
    item(spec.repair,"med",52,52,"",30);
    item(spec.bench,"ammo",-58,50,"",12);
    item(spec.relays[1],"med",57,-57,"",30);
    function task(id,label,dx=0,enabled=true) {
      item(id,"task",dx,0);
      Object.assign(items.at(-1),{label,enabled,hold:0,hp:label==="NEST"?35:0});
    }
    switch(n) {
      case 1: task("G","VENT",54); task("I","VENT",-54); break;
      case 2: task("A","FUSE",64); task("E","GRID",0,false); break;
      case 3: task("B","NEST"); task("H","NEST"); task("E","NEST"); break;
      case 4: task("F","03"); task("A","17",64,false); task("H","00",0,false); break;
      case 5: task("E","DAWN",-84,false); task("E","DUSK",84,false); break;
    }
  }
  item(start,"ammo",66,-53,"",12);
  item(start,"cell",64,52);
  if (survival) {
    item(start,"bench",0,57);
    item(start,"repair",0,-62);
    item(start,"med",-60,-52,"",30);
  }
  const r=room(final);
  const exit={...rect(prefix+"exit",r.x/U+W/2-20,r.y/U+H/2-18,40,36),open:false,room:final};
  const entry=room(start); entry.visited=true;
  return {width:3*W*U,height:3*H*U,rooms,doors,walls,props,items,hazards,safeZones,exit,room:start,
    spawn:rect("operator",entry.x/U+W/2-8,entry.y/U+H/2-8,16,16)};
}
