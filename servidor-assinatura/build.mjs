// Empacota o site e o serviço em um único módulo ES para Cloudflare Workers.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const workerDir = fileURLToPath(new URL(".", import.meta.url));
const base = resolve(workerDir, "..");
const output = resolve(base, "dist/server");
const types = {
  jpg: "image/jpeg",
  webp: "image/webp",
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  txt: "text/plain; charset=utf-8",
};
const files = [
  "index.html",
  "nortear.js",
  "nortear.css",
  "sem-js.css",
  "norte.svg",
  "fonte.woff2",
  "fonte-LICENSE.txt",
  "embarque.webp",
  "viagem.webp",
  "ora-05.jpg",
  "yuan-pro.webp",
  "aion-y.jpg",
  "dolphin-gs.jpg",
];
const assets = {};
for (const file of files) {
  const src = await readFile(resolve(base, "assinatura", file));
  assets["/" + file] = [types[file.split(".").pop()], src.toString("base64")];
}
const service = (
  await readFile(resolve(workerDir, "viagem.mjs"), "utf8")
).replace("export async function quote", "async function quote");
const handler = `
export default {
  async fetch(request,env) {
    const path = new URL(request.url).pathname;
    if(path==='/api/viagem')return quote(request,env);
    if(!['HEAD','GET'].includes(request.method))return new Response(null,{status:405});
    const asset=assets[path==='/'?'/index.html':path];
    if(!asset)return new Response(null,{status:404});
    const [type, encoded]=asset;
    const body=request.method==='HEAD'?null:(Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
    return new Response(body,{headers:{
      'Content-Type':type,
      'Cache-Control':type.startsWith('image/')||type.startsWith('font/')?'private, max-age=86400':'no-cache',
      'Referrer-Policy':'strict-origin-when-cross-origin',
      'X-Content-Type-Options':'nosniff'
    }});
  }
};`;
await mkdir(output, { recursive: true });
await writeFile(
  resolve(output, "index.js"),
  service + "\nconst assets=" + JSON.stringify(assets) + ";\n" + handler,
);
