import { build } from "esbuild";
import { readFileSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { join, relative } from "node:path";
const assets = {};
function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, f.name);
    if (f.isDirectory()) {
      if (!f.name.startsWith(".") && f.name !== "server") walk(path);
    } else {
      const name = "/" + relative("dist", path).replaceAll("\\", "/");
      const ext = name.split(".").pop();
      const type = {
        html: "text/html",
        css: "text/css",
        js: "application/javascript",
        wav: "audio/wav",
        wasm: "application/wasm",
        json: "application/json",
        svg: "image/svg+xml",
        jpg: "image/jpeg",
      }[ext];
      if (type) assets[name] = [type, readFileSync(path).toString("base64")];
    }
  }
}
walk("dist");
mkdirSync("dist/server", { recursive: true });
const entry =
  "import {api} from './server/api.mjs';\n" +
  "const assets=" +
  JSON.stringify(assets) +
  `
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path.startsWith('/api/'))return api(request,env)
 const entry=assets[path==='/'?'/index.html':path]
 if(!entry)return new Response('Not found',{status:404})
 const bytes=Uint8Array.from(atob(entry[1]),c=>c.charCodeAt(0))
 return new Response(bytes,{headers:{'Content-Type':entry[0],'X-Content-Type-Options':'nosniff'}})
}}`;
await build({
  stdin: { contents: entry, resolveDir: process.cwd() },
  outfile: "dist/server/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
});
mkdirSync("dist/.openai", { recursive: true });
copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
