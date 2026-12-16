// O GitHub Pages serve os arquivos estáticos. O Worker recebe as buscas de endereço e as cotações.
import { readFile, mkdir, writeFile } from "node:fs/promises";
const output = new URL("../dist/server/", import.meta.url);
const service = await readFile(new URL("viagem.mjs", import.meta.url), "utf8");
const gazetteer = await readFile(new URL("municipios.mjs", import.meta.url), "utf8");
const handler = `
export default {
  async fetch(request, env) {
    if (!["/api/viagem", "/api/enderecos"].includes(new URL(request.url).pathname))
      return Response.redirect(pages + "/nortear-site/", 302);
    const response = request.method === "OPTIONS"
      ? new Response(null, { status: 204 })
      : await quote(request, env);
    response.headers.set("Access-Control-Allow-Origin", pages);
    response.headers.set("Access-Control-Allow-Methods", "POST");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    return response;
  }
};
`;
await mkdir(output, { recursive: true });
await writeFile(
  new URL("index.js", output),
  service
    .replace('import { municipalities } from "./municipios.mjs";', gazetteer.trim())
    .replace("export async function quote", "async function quote") +
    handler,
);
