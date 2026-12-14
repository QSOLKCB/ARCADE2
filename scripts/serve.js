const root = new URL("../", import.meta.url);
const paths = new Set([
  "index.html", "style.css", "app.js",
  "labs/index.html", "labs/base.css", "labs/gallery.css", "labs/flow.png", "labs/platform.png", "labs/iron.png",
  "platform/index.html", "platform/style.css", "platform/app.js", "platform/sim.js", "platform/speedrun.js", "platform/levels.js",
  "iron/index.html", "iron/style.css", "iron/app.js", "iron/levels.js", "iron/input.js", "iron/sound.js",
  "iron/sim.js", "iron/records.js", "iron/render.js", "iron/art.js",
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
