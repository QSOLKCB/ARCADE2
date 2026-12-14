import {B} from "../resistance/actions.js";

// One recorded row per stage. A number holds east + primary fire for that
// many ticks. Movement continues during diagonal aim and jumps. The route
// builder has no view of positions, enemy phases or checkpoint state.
const jump={ticks:34,button:B.jump}, use={ticks:1,x:0,button:B.use};
const up=ticks=>({ticks,x:0,button:B.up}), down=ticks=>({ticks,x:0,button:B.down});
const left=ticks=>({ticks,x:-1}), aim=ticks=>({ticks,diagonal:true});
const buy=order=>({order}), leave=buy(-1);
const runs = {
  any:[
    [200, jump, 510, jump, 221, jump, 209, aim(133), 387, leave],
    [151, jump, 84, jump, 312, jump, 375, jump, 389, jump, 96, aim(28), 198, up(139), 130, leave],
    [74, jump, 361, jump, 386, jump, 311, jump, 177, aim(145), 316, aim(160), 99, leave],
    [105, jump, 235, jump, 241, jump, 157, aim(151), 155, jump, 341, jump, 195, aim(168), 162, up(163), 130, leave],
    [56, jump, 104, jump, 175, jump, 96, jump, 48, jump, 348, jump, 105, jump, 540, aim(117), 434, leave],
    [55, jump, 265, jump, 177, jump, 111, jump, 488, jump, 149, aim(51), 138, jump, 450, up(146), 130, leave],
    [94, jump, 201, jump, 121, jump, 54, jump, 366, jump, 87, jump, 153, jump, 53, jump, 95, aim(147), 217, jump, 79, jump, 75, jump, 60, aim(375), 180, up(168), 130]
  ],
  rescue:[
    [107, up(100), 33, use, left(38), down(100), 94, jump, 510, jump, 222, jump, 208, aim(136), 387, leave],
    [151, jump, 84, jump, 312, jump, 375, jump, 103, up(94), 33, use, left(38), down(94), 288, jump, 95, aim(31), 198, up(139), 130, leave],
    [74, jump, 207, up(138), left(33), use, 38, down(138), 156, jump, 386, jump, 311, jump, 176, aim(144), 316, aim(160), 99, leave],
    [105, jump, 235, jump, 241, jump, 157, aim(151), 155, jump, 271, up(130), left(33), use, 38, down(130), 72, jump, 194, aim(164), 162, up(163), 130, leave],
    [56, jump, 104, jump, 109, up(129), 33, use, left(38), down(129), 68, jump, 96, jump, 48, jump, 347, jump, 105, jump, 540, aim(117), 434, leave],
    [55, jump, 265, jump, 177, jump, 111, jump, 411, up(167), 33, use, left(38), down(167), 79, jump, 148, aim(85), 138, jump, 453, up(146), 130, leave],
    [94, jump, 55, up(152), 33, use, left(38), down(152), 148, jump, 120, jump, 55, jump, 360, jump, 87, jump, 153, jump, 53, jump, 95, aim(147), 217, jump, 79, jump, 75, jump, 60, aim(375), 180, up(168), 130]
  ],
  100:[
    [107, up(100), 33, use, left(38), down(100), 94, jump, 510, jump, 172, up(124), 42, left(48), down(124), 52, jump, 208, aim(138), 387, buy(1), leave],
    [151, jump, 84, jump, 123, up(132), left(42), 48, down(132), 191, jump, 259, jump, 103, up(94), 33, use, left(38), down(94), 288, jump, 313, up(139), 130, buy(8), leave],
    [74, jump, 207, up(138), left(33), use, 38, down(138), 156, jump, 386, jump, 185, up(157), left(42), 48, down(157), 128, jump, 176, aim(74), 316, aim(74), 99, buy(8), leave],
    [105, jump, 103, up(163), 42, left(48), down(163), 133, jump, 242, jump, 156, aim(83), 155, jump, 271, up(130), left(33), use, 38, down(130), 72, jump, 194, aim(84), 162, up(163), 130, buy(8), leave],
    [56, jump, 104, jump, 109, up(129), 33, use, left(38), down(129), 68, jump, 96, jump, 48, jump, 273, jump, 105, jump, 161, up(150), 42, left(48), down(150), 380, aim(12), 441, buy(8), leave],
    [55, jump, 265, jump, 121, up(118), left(42), 48, down(118), 58, jump, 110, jump, 369, up(167), 33, use, left(38), down(167), 79, jump, 148, aim(48), 138, jump, 378, up(146), 130, buy(8), leave],
    [94, jump, 55, up(152), 33, use, left(38), down(152), 148, jump, 120, jump, 55, jump, 192, jump, 87, jump, 153, jump, 53, jump, 95, aim(65), 163, up(166), left(42), 48, down(166), 56, jump, 78, jump, 76, jump, 59, aim(132), 180, up(168), 130]
  ]
};

export function route(category="any",profile="direct") {
  if (!Object.hasOwn(runs,category) || !["direct","rotary"].includes(profile)) throw Error("unknown route");
  const samples = [];
  for (const stage of runs[category]) {
    let prior = 0, tilted = false;
    for (const item of stage) {
      if (item.order) {
        samples.push({x:0,ax:0,ay:0,held:0,pressed:0,order:item.order});
        continue;
      }
      const {ticks,x=1,button=0,diagonal=false} = typeof item==="number" ? {ticks:item} : item;
      for (let n=0;n<ticks;n++) {
        const rotary = profile==="rotary";
        const turn = rotary && tilted!==diagonal ? diagonal ? B.ccw : B.cw : 0;
        const held = B.fire | button | turn;
        samples.push({x:x*127,ax:rotary?0:1,ay:!rotary&&diagonal?-1:0,held,pressed:held&~prior,order:0});
        tilted = diagonal;
        prior = held;
      }
    }
  }
  return samples;
}

// bun scripts/resistance-route.js rescue rotary > /tmp/rescue.json
if (import.meta.main) {
  const {create,step} = await import("../resistance/sim.js");
  const {makeRecording,verifyRun} = await import("../resistance/records.js");
  const [category="any",profile="direct"] = process.argv.slice(2);
  const inputs = route(category,profile);
  const s = create(profile,category);
  for (const i of inputs) step(s,i);
  const recording = await makeRecording(s,inputs);
  const result = await verifyRun(recording,category);
  console.error(category,profile,JSON.stringify(result.splits),s.score,recording.digest);
  console.log(JSON.stringify(recording));
}
