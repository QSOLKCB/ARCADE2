// Optional Chrome signal check. Exercise the game's actual Web Audio graph,
// with a synthetic clock and an OfflineAudioContext in place of speakers.
import {checkBrowser} from "./browser.js";
import {LEVELS} from "../brawler/levels.js";

await checkBrowser(async (page, base) => {
  await page.goto(base + "brawler/index.html");
  const clips = LEVELS.flatMap(({name,boss},level) => [{name,level}, {name:boss,level,boss:true}]);
  for (const move of ["light","kick","pipe","club","bottle","toss"]) {
    clips.push({name:move, effect:{kind:"swing",move}});
  }
  clips.push({name:"hit",effect:{kind:"hit"}}, {name:"heavy",effect:{kind:"hit",heavy:true}},
    {name:"block",effect:{kind:"block"}});
  const result = await page.evaluate(async clips => {
    const peaks = [], digests = new Set();
    for (const [index, {name,level=0,boss=false,effect}] of clips.entries()) {
      let time = 0, ctx;
      window.AudioContext = class extends OfflineAudioContext {
        constructor() { super(1,48000*4,48000); ctx = this; }
        get currentTime() { return time; }
        get state() { return "running"; }
        async resume() {}
      };
      // Use a fresh instance of the module and graph for each isolated cue.
      const audio = await import("./sound.js?clip=" + index);
      document.getElementById("sfx").value = effect ? "100" : "0";
      document.getElementById("music").value = effect ? "0" : "100";
      await audio.toggleSound();
      audio.playing(true);
      const enemies = Object.freeze([Object.freeze({boss})]);
      for (let tick=1; tick<240; tick++) {
        time = tick/60;
        const fx = effect && tick === 60 ? [Object.freeze({...effect,age:0})] : [];
        audio.effects({level}, Object.freeze({tick,level,enemies,fx:Object.freeze(fx)}));
      }
      // Skip the first half second, including the sound-enable chirp.
      const samples = (await ctx.startRendering()).getChannelData(0).subarray(24000);
      const bytes = await crypto.subtle.digest("SHA-256", samples);
      const hash = Array.from(new Uint8Array(bytes), v => v.toString(16).padStart(2,"0")).join("");
      let peak = 0;
      for (const value of samples) peak = Math.max(peak,Math.abs(value));
      if (!(peak > .001 && peak < 1)) throw Error("Silent or overloaded " + name + " · peak " + peak);
      if (digests.has(hash)) throw Error("Duplicate audio for " + name);
      peaks.push(peak);
      digests.add(hash);
    }
    return {unique:digests.size, minPeak:Math.min(...peaks), maxPeak:Math.max(...peaks)};
  }, clips);
  console.log("Distinct stage, boss and impact excerpts at 48 kHz", result);
});
