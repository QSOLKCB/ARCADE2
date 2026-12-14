const root=new URL("../",import.meta.url);
const paths=new Set(["platform/index.html","platform/style.css","platform/app.js","platform/sim.js","platform/levels.js","index.html","style.css","app.js","core/input.js","core/sim.js","vendor/games/qsol-input.js","vendor/vanillajs/time.js","vendor/vanillajs/motion2d.js","vendor/vanillajs/weapons.js"]);
const server=Bun.serve({hostname:"127.0.0.1",port:8000,fetch(req){const u=new URL(req.url),p=u.pathname==="/"?"index.html":u.pathname.slice(1);if(!paths.has(p)||!["GET","HEAD"].includes(req.method))return new Response("Not found",{status:404});const file=Bun.file(new URL(p,root));return new Response(req.method==="HEAD"?null:file,{headers:{"Content-Type":file.type,"Cache-Control":"no-store"}});}});
console.log("ARCADE2: "+server.url);
