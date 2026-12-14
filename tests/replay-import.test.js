import { test, expect } from "bun:test";
import { runInNewContext } from "node:vm";
import { digest, replay } from "../core/sim.js";

// Exercise the real event handlers in an isolated page without starting a render loop.
const build = await Bun.build({ entrypoints: [import.meta.dir + "/../app.js"], format: "iife" });
const app = await build.outputs[0].text();
const pad = await Bun.file(import.meta.dir + "/../vendor/games/qsol-input.js").text();

function page(subtle) {
  const elements = {};
  const element = () => ({
    addEventListener() {}, append() {}, replaceChildren() {}, setAttribute() {},
    getContext() {}, focus() { this.focused = true; }
  });
  const document = {
    getElementById: id => elements[id] ??= element(),
    querySelectorAll: () => [],
    createElement: element,
    addEventListener() {}
  };
  runInNewContext(pad + "\n" + app, {
    document, window: { addEventListener() {} }, requestAnimationFrame() {},
    crypto: { subtle }, TextEncoder
  });
  return elements;
}

const recording = { schema: 1, profile: "legacy", inputs: [{ x: 0, held: 0, pressed: 0 }] };
recording.digest = await digest(replay(recording));

function importRecording(ui) {
  const file = new File([JSON.stringify(recording)], "replay.json");
  return ui.import.onchange({ target: { files: [file] } });
}

test("verified replay starts when verification is uninterrupted", async () => {
  const ui = page(crypto.subtle);
  await importRecording(ui);
  expect(ui.status.textContent).toBe("Verified replay playing");
  expect(ui.receipt.textContent).toBe(recording.digest);
  expect(ui.world.focused).toBe(true);
});

for (const stage of ["file read", "digest"]) {
  test("pause cancels replay import during " + stage, async () => {
    const pending = Promise.withResolvers();
    const ui = page({
      digest(...args) {
        if (stage === "digest") pending.resolve();
        return crypto.subtle.digest(...args);
      }
    });
    const result = importRecording(ui);
    if (stage === "digest") await pending.promise;
    ui.pause.onclick();
    await result;
    expect(ui.status.textContent).toBe("Paused");
    expect(ui.world.focused).toBeFalsy();
  });
}
