// Run lengths of [ticks, horizontal axis, buttons]. No pilot can inspect
// or write runtime state here. Expand edges exactly once per new press.
const segments={
  afterlight:[
    // Fire while climbing the two roofs. Keep Jump held through the upper
    // crossing. Take the optional dispatch and the second pass, then drop.
    [[59,1,2],[63,0,18],[96,1,2],[62,0,18],[100,1,2],[105,1,3],[8,0,1],
      [86,1,3],[8,0,1],[74,1,2],[1,0,18],[167,1,2],[12,0,2]],
    [[53,1,0],[63,1,1],[20,0,1],[281,0,0],[91,1,1],[70,0,0],[32,1,0]],
    [[43,1,0],[145,1,1]]
  ],
  relay:[
    // Leave the ballast on the scale. Work the valve. Carry power up the
    // spring to the supply socket, ride the crane and launch over the rotor.
    [[131,1,0],[20,0,0],[40,1,3],[4,0,1],[1,0,4],[1,0,0],[59,1,0],
      [1,0,4],[1,0,0],[42,1,0],[47,1,2],[5,0,0],[1,0,4],[1,0,0],
      [82,1,0],[215,0,0],[55,1,3],[10,0,0],[43,1,3]],
    [[18,1,0],[1,0,4],[1,0,0],[26,1,0],[1,0,4],[1,0,0],[40,1,1],[187,0,0],[87,1,1]],
    [[19,1,0],[1,0,4],[73,0,0],[40,1,0],[40,1,3],[30,0,0],[77,1,2]]
  ]
};

export function route(projectId,index=0) {
  if (!Object.hasOwn(segments,projectId)||!Number.isInteger(index)||!segments[projectId][index])
    throw RangeError("No template route");
  const inputs=[];
  let previous=0;
  for (const [ticks,x,held] of segments[projectId][index]) {
    for (let t=0;t<ticks;t++) {
      inputs.push({x,held,pressed:held&~previous});
      previous=held;
    }
  }
  return inputs;
}

if (import.meta.main) {
  const {mkdir}=await import("node:fs/promises");
  const {examples}=await import("../foundry/examples.js");
  const {canonical,compile,parseProject}=await import("../foundry/schema.js");
  const {record,verify,parseReplay}=await import("../foundry/replay.js");
  const directory=process.argv[2]??"dist/rooms";
  await mkdir(directory,{recursive:true});
  for (const project of examples) {
    const file=directory+"/"+project.id;
    await Bun.write(file+".json",canonical(project));
    const c=await compile(parseProject(await Bun.file(file+".json").text()));
    console.log(project.id,"project",c.projectHash,"compiled",c.hash);
    for (const [index,level] of project.levels.entries()) {
      const replay=await record(c,index,route(project.id,index));
      const path=file+"-"+(index+1)+"-replay.json";
      await Bun.write(path,canonical(replay));
      const v=await verify(c,parseReplay(await Bun.file(path).text()));
      if (v.ended!=="won") throw Error("Incomplete example "+level.id);
      console.log(project.id,level.id,v.ended,v.tick,v.hash);
    }
  }
}
