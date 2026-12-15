const root = new URL("../", import.meta.url);
const paths = new Set([
  "labs/cabinet.js","core/surface.js",
  "labs/armada.png","labs/foundry.png","foundry/index.html","foundry/style.css","foundry/app.js","foundry/ui.js",
  "foundry/canvas.js","foundry/scene.js","foundry/adapters.js","foundry/data.js","foundry/schema.js",
  "foundry/examples.js","foundry/history.js","foundry/transport.js","foundry/storage.js","foundry/replay.js",
  "labs/lancer.png", "lancer/index.html", "lancer/style.css", "lancer/app.js", "lancer/levels.js",
  "lancer/sim.js", "lancer/observer.js", "lancer/formation.js", "lancer/patterns.js", "lancer/combat.js",
  "lancer/art.js", "lancer/scenery.js", "lancer/render.js", "lancer/input.js", "lancer/records.js",
  "lancer/reach.js", "lancer/sound.js", "lancer/flight.js",
  "labs/tempest.png", "tempest/index.html", "tempest/style.css", "tempest/app.js", "tempest/levels.js",
  "tempest/sim.js", "tempest/observer.js", "tempest/combat.js", "tempest/world.js", "tempest/render.js", "tempest/sound.js",
  "tempest/art.js", "tempest/scenery.js", "tempest/input.js", "tempest/records.js", "tempest/camera.js",
  "tempest/events.js", "tempest/animation.js", "tempest/effects.js",
  "labs/breach.png", "breach/index.html", "breach/style.css", "breach/app.js", "breach/levels.js",
  "breach/sim.js", "breach/director.js", "breach/combat.js", "breach/world.js", "breach/render.js", "breach/sound.js",
  "breach/art.js", "breach/scenery.js", "breach/input.js", "breach/records.js", "breach/camera.js",
  "labs/kinetic.png", "kinetic/index.html", "kinetic/style.css", "kinetic/app.js", "kinetic/levels.js",
  "kinetic/sim.js", "kinetic/physics.js", "kinetic/machines.js", "kinetic/render.js", "kinetic/sound.js",
  "kinetic/sprites.js", "kinetic/scenery.js", "kinetic/input.js", "kinetic/records.js",
  "labs/brawler.png", "brawler/index.html", "brawler/style.css", "brawler/app.js", "brawler/levels.js",
  "brawler/actions.js", "brawler/sim.js", "brawler/world.js", "brawler/combat.js", "brawler/moves.js",
  "brawler/input.js", "brawler/render.js", "brawler/sprites.js", "brawler/scenery.js", "brawler/records.js", "brawler/sound.js",
  "index.html", "style.css", "app.js",
  "labs/index.html", "labs/base.css", "labs/gallery.css", "labs/flow.png", "labs/platform.png", "labs/iron.png", "labs/resistance.png",
  "platform/index.html", "platform/style.css", "platform/app.js", "platform/sim.js", "platform/speedrun.js", "platform/levels.js",
  "iron/index.html", "iron/style.css", "iron/app.js", "iron/levels.js", "iron/input.js", "iron/sound.js",
  "iron/sim.js", "iron/records.js", "iron/render.js", "iron/art.js",
  "iron/session.js", "iron/replay.js",
  "resistance/index.html", "resistance/style.css", "resistance/app.js", "resistance/actions.js",
  "resistance/levels.js", "resistance/sim.js", "resistance/world.js", "resistance/combat.js", "resistance/input.js",
  "resistance/render.js", "resistance/art.js", "resistance/records.js", "resistance/dispatch.js", "resistance/sound.js",
  "core/input.js", "core/sim.js", "core/speedrun.js",
  "vendor/games/qsol-input.js", "vendor/vanillajs/time.js", "vendor/vanillajs/motion2d.js", "vendor/vanillajs/weapons.js"
]);

export function serve(port = 8000) {
  return Bun.serve({hostname:"127.0.0.1", port, fetch(req) {
    const pathname = new URL(req.url).pathname;
    const path = (pathname + (pathname.endsWith("/") ? "index.html" : "")).slice(1);
    if (!paths.has(path) || !["GET","HEAD"].includes(req.method)) return new Response("Not found", {status:404});
    const file = Bun.file(new URL(path, root));
    return new Response(req.method === "HEAD" ? null : file, {
      headers:{"Content-Type":file.type, "Cache-Control":"no-store"}
    });
  }});
}
if (import.meta.main) console.log("ARCADE2 " + serve().url + "labs/");
