import {FixedClock} from "../vendor/vanillajs/time.js";

// Each campaign keeps its own simulation, bindings, audio, art and replay
// identity. The fixed clock, device lifecycle and PB admission stay shared.
export function play({simulation, input, levels, presentation, sound, records, lab, extra}) {
  globalThis.performance?.mark?.("arcade:entry");
  const {Controls, KEYS} = input;
  const {create, step, snapshot, DT, LIMIT, U} = simulation;
  const {LEVELS} = levels;
  const {playerCenter, render} = presentation;
  const {toggleSound, effects} = sound;
  const {formatTicks, newTiming, observe, ghostAt, eligible, loadBest, saveBest,
         MAX_RECORD_BYTES, makeRecording, verifyReplay} = records;
  const $ = id => document.getElementById(id);
  const canvas = $("world"), ctx = canvas.getContext("2d");
  const clock = new FixedClock({step: DT, maxFrame: .1, maxSteps: 6});
  const controls = new Controls();
  const {GamepadReader, BUTTON} = globalThis.QsolInput;
  const pad = new GamepadReader();
  let state, inputs, timing, playback, running, last, dropped, shotGap, binding;
  let generation = 0, revision = 0, best = null, writes = Promise.resolve();
  const local = {getItem:k => localStorage.getItem(k), setItem:(k, v) => localStorage.setItem(k, v)};
  const storage = records.browserStorage ? records.browserStorage(local) : local;
  const tips = extra?.tips ?? {
    practice:"Respawn at checkpoints. Personal bests are disabled.",
    any:"Finish all three stages in one life. Secrets are optional.",
    100:"Finish in one life with all three secrets, one above each route."
  };

  function splits() {
    const rows = LEVELS.map(({name}, index) => {
      const row = document.createElement("li"), split = timing.splits[index];
      if (state.level === index && split === undefined) row.setAttribute("aria-current", "step");
      const number = document.createElement("span"), time = document.createElement("b");
      number.textContent = "0" + (index+1);
      time.textContent = split === undefined ? "—" : formatTicks(split);
      row.append(number, name, time);
      if (best && split !== undefined) {
        const delta = split - best.splits[index], label = document.createElement("strong");
        label.textContent = (delta < 0 ? "−" : delta > 0 ? "+" : "±") + formatTicks(Math.abs(delta));
        row.append(label);
      }
      return row;
    });
    $("stages").replaceChildren(...rows);
    $("best").textContent = best ? formatTicks(best.ticks) : "—";
    $("ghost").disabled = !best || !!playback;
  }

  async function refresh() {
    const rev = ++revision, {profile, category} = state;
    best = null;
    splits();
    $("note").textContent = "";
    if (!records.CATEGORIES.includes(category)) return;
    try {
      const record = await loadBest(storage, profile, category);
      if (rev !== revision) return;
      best = record;
      splits();
      $("note").textContent = best ? "Verified local record" : "No local record yet";
    } catch (e) {
      if (rev === revision) $("note").textContent = "Record unavailable · " + e.message;
    }
  }

  function finish() {
    if (playback || !records.CATEGORIES.includes(state.category) || state.ended !== "won") return;
    if (!eligible(state, state.category)) {
      $("note").textContent = extra?.missed(state) ?? ("100% missed · " + state.secrets + " of 3 secrets");
      return;
    }
    const run = state, frames = inputs;
    ++revision;
    $("note").textContent = "Verifying completion…";
    writes = writes.then(async () => {
      try {
        const recording = await makeRecording(run, frames);
        const result = await saveBest(storage, recording, run.category);
        if (run !== state) {
          if (run.category === state.category && run.profile === state.profile) refresh();
          return;
        }
        ++revision;
        best = result.best;
        splits();
        $("receipt").textContent = recording.digest;
        $("note").textContent = !result.saved ? "Verified but unsaved · " + result.reason :
          result.improved ? "New verified personal best" : "Personal best retained";
      } catch (e) {
        if (state === run) $("note").textContent = "Run rejected · " + e.message;
      }
    });
  }
  window.addEventListener("storage", e => {
    if (e.key === null || e.key.startsWith("arcade2:" + lab + ":pb:")) refresh();
  });

  function clear() {
    controls.clear();
    extra?.shop?.clear();
    pad.reset();
    document.querySelectorAll("[data-action]").forEach(el => el.classList.remove("active"));
  }
  const complete = () => state.ended || (playback && playback.inputs.length === inputs.length);
  function pause(message = "Paused") {
    ++generation;
    running = false;
    sound.playing?.(false);
    extra?.shop?.enable(false);
    if (binding) binding.button.textContent = names[binding.action] + " · " + keyLabel(binding.action);
    binding = null;
    clock.setPaused(true);
    clear();
    $("status").textContent = message;
    $("start").textContent = complete() || !state.tick ? "▶ Start run" : "▶ Resume";
    $("banner").hidden = !state.tick;
    $("banner").textContent = complete() ? playback ? "Replay complete" :
      ({won:"Campaign clear", lost:"Run lost", limit:"Time limit"})[state.ended] : "Paused";
  }

  function reset(category = $("runmode").value, replay = null) {
    $("runmode").value = category;
    $("hint").textContent = tips[category];
    $("receipt").textContent = "";
    const profile = $("profile");
    if (profile && replay) profile.value = replay.profile;
    state = create(profile?.value ?? "flow", category);
    extra?.shop?.close();
    extra?.onReset(state);
    playback = replay;
    inputs = [];
    timing = newTiming();
    dropped = 0;
    shotGap = null;
    clock.reset();
    pause("Ready");
    refresh();
  }

  function start() {
    if (binding || document.hidden || !document.hasFocus()) return;
    if (complete()) reset();
    ++generation;
    clear();
    running = true;
    sound.playing?.(true);
    if (state.armoury) extra.shop.enable(!playback);
    last = null;
    clock.setPaused(false);
    refocus();
    $("start").textContent = "Ⅱ Pause";
    $("status").textContent = playback ? "Verified replay" : state.armoury ? "Armoury" : "Running";
    $("banner").hidden = true;
  }
  const toggle = () => running ? pause() : start();
  function refocus() {
    if (!running) return;
    if (state.armoury && !playback) extra.shop.focus();
    else canvas.focus({preventScroll:true});
  }
  $("start").onclick = toggle;
  $("restart").onclick = () => { reset(); start(); };
  $("ghost").onchange = refocus;
  for (const slider of document.querySelectorAll('input[type="range"]')) {
    slider.addEventListener("pointerup",refocus);
  }
  $("runmode").onfocus = () => { if (running) pause(); };
  $("runmode").onchange = () => reset();
  if ($("profile")) {
    $("profile").onfocus = $("runmode").onfocus;
    $("profile").onchange = $("runmode").onchange;
  }
  for (const id of ["settings","replays"]) {
    $(id).addEventListener("toggle", () => {
      if ($(id).open && running) pause();
      if (id === "settings" && !$(id).open && binding) pause("Mapping cancelled");
    });
  }
  window.addEventListener("blur", () => pause("Focus lost"));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause("Tab hidden"); });
  window.addEventListener("pagehide", () => pause("Page hidden"));
  $("expand").hidden = !document.fullscreenEnabled;
  $("expand").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $("console").requestFullscreen();
      refocus();
    } catch { $("status").textContent = "Fullscreen unavailable"; }
  };
  $("sound").onclick = async () => {
    try {
      const on = await toggleSound();
      $("sound").textContent = on ? "Sound on" : "Sound off";
      $("sound").setAttribute("aria-pressed", String(on));
    } catch { $("status").textContent = "Sound unavailable"; }
    refocus();
  };

  const names = input.NAMES ?? {...extra?.names, left:"Move left", right:"Move right", jump:"Jump", crouch:"Crouch", fire:"Fire",
    aimUp:"Aim up", aimLeft:"Aim left", aimDown:"Aim down", aimRight:"Aim right"};
  function keyLabel(action) {
    if (action === "pause") return "Esc";
    const code = Object.keys(controls.bindings).find(k => controls.bindings[k] === action);
    return input.labels?.[code] || ({ArrowUp:"↑", ArrowDown:"↓", ArrowLeft:"←", ArrowRight:"→"})[code] || code.replace(/^(Key|Digit)/, "");
  }
  function bindings() {
    $("mapping").replaceChildren(...Object.entries(names).map(([action, name]) => {
      const button = document.createElement("button");
      button.dataset.bind = action;
      button.textContent = name + " · " + keyLabel(action);
      button.onclick = () => {
        pause("Press a new key");
        binding = {action, button};
        button.textContent = name + " · …";
      };
      return button;
    }));
    const groups = extra?.groups ?? {Move:["left","right"], Aim:["aimLeft","aimUp","aimDown","aimRight"],
      "Hold fire":["fire"], Jump:["jump"], Crouch:["crouch"], Pause:["pause"]};
    $("quick").replaceChildren(...Object.entries(groups).map(([label, actions]) => {
      const span = document.createElement("span");
      if (actions.includes("ccw")) span.dataset.rotation = "";
      for (const action of actions) {
        const key = document.createElement("kbd");
        key.textContent = keyLabel(action);
        span.append(key);
      }
      span.append(" " + label);
      return span;
    }));
  }
  $("defaults").onclick = () => { pause(); controls.bindings = {...KEYS}; bindings(); };
  window.addEventListener("keydown", e => {
    if (binding) {
      if (e.repeat) return;
      e.preventDefault();
      const ok = controls.rebind(binding.action, e.code);
      pause(ok ? "Keys updated" : "Mapping cancelled");
      if (ok) bindings();
      return;
    }
    if (e.code === "Escape") {
      if (!e.repeat) { e.preventDefault(); toggle(); }
      return;
    }
    if (state.armoury && running && !playback) {
      if (Object.hasOwn(controls.bindings, e.code)) controls.key(e.code,true,e.repeat,false);
      if ((e.target === canvas || e.target.closest?.("#armoury")) &&
          extra.shop.key(e.code, e.repeat)) e.preventDefault();
      return;
    }
    if (!Object.hasOwn(controls.bindings, e.code)) return;
    const enabled = running && !playback && !e.target.closest?.("input,select,textarea,button,a,summary");
    if (enabled) e.preventDefault();
    controls.key(e.code, true, e.repeat, enabled);
  });
  window.addEventListener("keyup", e => controls.key(e.code, false));
  $("showtouch").checked = navigator.maxTouchPoints > 0;
  $("showtouch").onchange = () => {
    clear();
    $("touch").classList.toggle("visible", $("showtouch").checked);
    refocus();
  };
  $("showtouch").onchange();
  for (const el of [canvas, ...document.querySelectorAll("[data-action]")]) {
    const action = el.dataset.action || "world";
    function update(e) {
      const r = el.getBoundingClientRect();
      const u = (e.clientX-r.left)/r.width, v = (e.clientY-r.top)/r.height;
      controls.pointer(e.pointerId, action, action === "world" ? {x:480*u,y:270*v} : {x:u*2-1,y:v*2-1});
    }
    el.addEventListener("pointerdown", e => {
      if (!running || playback || state.armoury || e.button !== 0) return;
      e.preventDefault();
      refocus();
      el.setPointerCapture(e.pointerId);
      el.classList.add("active");
      update(e);
    });
    el.addEventListener("pointermove", e => {
      if (controls.pointers.has(e.pointerId)) update(e);
    });
    for (const event of ["pointerup","pointercancel","lostpointercapture"]) {
      el.addEventListener(event, e => {
        controls.pointer(e.pointerId, null, null, event !== "pointerup");
        if (![...controls.pointers.values()].some(p => p.action === action)) el.classList.remove("active");
      });
    }
  }
  function poll() {
    pad.poll();
    if (running && pad.lost) { pause("Controller disconnected"); return; }
    if (pad.pressed(BUTTON.START)) { toggle(); return; }
    if (!running && !binding && !playback && (!state.tick || complete()) && pad.armed && document.hasFocus()) {
      extra?.padMenu?.(pad, BUTTON, start);
    }
    if (running && !playback) {
      if (state.armoury) extra.shop.pad(pad,BUTTON);
      else controls.controller(pad,BUTTON);
    }
  }

  $("export").onclick = async () => {
    pause("Exporting");
    const token = generation;
    try {
      const file = await makeRecording(state, inputs);
      if (token !== generation) return;
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(new Blob([JSON.stringify(file)], {type:"application/json"}));
      anchor.download = lab + "-" + file.category + ".json";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
      $("receipt").textContent = file.digest;
      $("status").textContent = "Replay exported";
    } catch (e) {
      if (token === generation) $("receipt").textContent = "Export failed · " + e.message;
    }
  };
  $("import").onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    pause("Verifying replay");
    const token = generation;
    try {
      if (file.size > MAX_RECORD_BYTES) throw Error("File too large");
      const raw = await file.text();
      if (token !== generation) return;
      const recording = JSON.parse(raw);
      if (extra && recording?.schema === 3 && recording.lab === "iron-front") {
        throw Error("Original campaign recording. Open IRON FRONT Classic to play it.");
      }
      await verifyReplay(recording);
      if (token !== generation) return;
      reset(recording.category, recording);
      $("receipt").textContent = recording.digest;
      if (recording.inputs.length) start();
      else pause("Empty replay verified");
    } catch (error) {
      if (token === generation) {
        $("status").textContent = "Replay rejected";
        $("receipt").textContent = error.message;
      }
    }
  };

  function tick() {
    const input = playback ? playback.inputs[inputs.length] :
      state.armoury ? extra.shop.sample() : controls.frame(playerCenter?.(state));
    const {level, tick, shots, hits, gun, hp, jumps, deaths, secrets, lastShot, armoury,
           secondaryShots, keys, rescues} = state;
    const reason = armoury && input.order > 0 ? extra.shop.reason(state, input.order) : "";
    inputs.push(input);
    step(state, input);
    observe(timing, state, level, tick);
    effects({level, shots, hits, gun, hp, jumps, deaths, secrets, secondaryShots, keys, rescues, armoury}, state);
    if (armoury !== state.armoury) {
      clear(); // Neither held inputs nor menu confirmations cross the boundary.
      if (state.armoury) extra.shop.open(state, !playback);
      else {
        extra.shop.close();
        refocus();
      }
      if (!playback) $("status").textContent = state.armoury ? "Armoury" : "Running";
    } else if (armoury && input.order > 0) extra.shop.settled(state, input.order, reason);
    if (state.shots !== shots && shots > 0) shotGap = state.tick - lastShot;
    if (level !== state.level || state.ended) splits();
    if (complete()) {
      pause(playback ? "Replay complete" : state.ended === "won" ? "Campaign clear" :
        state.ended === "lost" ? "Run lost" : "Time limit");
      finish();
    }
  }
  let lastFrame, lastTick, lastTrace, lastFrameWasShop, lastView;
  function frame(now) {
    poll();
    if (running && last !== null) dropped += clock.advance(Math.max(0, now-last)/1000, tick).dropped;
    last = now;
    const trace = !playback && $("ghost").checked ? best?.trace : null;
    if (state !== lastFrame || state.tick !== lastTick || lastTrace !== trace) {
      if (!state.armoury || state !== lastFrame || !lastFrameWasShop) {
        const view = snapshot(state);
        lastView = view;
        render(ctx, view, ghostAt(trace, state.tick, state.level));
        extra?.present(view);
        if (!lastFrame) globalThis.performance?.mark?.("arcade:render");
      }
      lastFrameWasShop = state.armoury;
      $("clock").textContent = formatTicks(state.tick);
      lastFrame = state;
      lastTick = state.tick;
      lastTrace = trace;
    }
    if ($("lab").open) {
      const s = state, p = s.p;
      $("metrics").textContent = extra?.metrics?.(lastView, dropped, pad) ?? [
        "Tick      " + s.tick + " / " + LIMIT, "Dropped   " + dropped.toFixed(3) + " s",
        "Velocity  " + (p.vx/U).toFixed(2) + " px/tick", "Aim       " + p.ax + ", " + p.ay,
        "Shot gap  " + (shotGap ?? "—") + " ticks", "Shots     " + s.shots, "Hits      " + s.hits,
        "Jumps     " + s.jumps, "Secrets   " + s.secrets + " / " + LEVELS.length, "Deaths    " + s.deaths,
        "Pad       " + (pad.armed ? "armed" : pad.connected ? "neutral required" : "none")
      ].join("\n");
    }
    requestAnimationFrame(frame);
  }

  bindings();
  reset();
  globalThis.performance?.mark?.("arcade:state");
  requestAnimationFrame(frame);
}
