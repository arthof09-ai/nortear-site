import { test } from "node:test";
import assert from "node:assert/strict";
import { quote } from "./viagem.mjs";

// Valor fictício para validar conversão e arredondamento sem a configuração de produção.
const settings = { TARIFA_PARTICULAR_CENTAVOS: "123" };
const payload = { pickup: "Praça A", dropoff: "Rua B" };
function call(data = payload, env = settings) {
  return quote(
    new Request("https://exemplo.test/api/viagem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
    env,
  );
}
function places(url) {
  const query = new URL(url).searchParams.get("q");
  return Response.json({
    features: [
      {
        properties: { countrycode: "BR" },
        geometry: {
          coordinates: [query === payload.pickup ? -34.9 : -34.88, -8.06],
        },
      },
    ],
  });
}
test("Usa apenas o trajeto informado pelo roteador e devolve somente o total", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    if (url.includes("photon")) return places(url);
    assert.match(url, /driving\/-34\.9,-8\.06;-34\.88,-8\.06/);
    return Response.json({ code: "Ok", routes: [{ distance: 12540.6 }] });
  });
  const res = await call();
  assert.deepEqual(await res.json(), { total: 15 });
  assert.equal(calls.length, 3);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
});
test("Recusa entradas incompletas e idênticas e tarifa ausente sem chamar provedores", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error();
  });
  assert.equal((await call({})).status, 400);
  assert.equal((await call({ pickup: "A", dropoff: " a " })).status, 422);
  assert.equal((await call(payload, {})).status, 503);
  assert.equal(mock.mock.callCount(), 0);
});
test("Não estima preço em linha reta quando o serviço fica indisponível", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.includes("photon")) return places(url);
    throw new Error("debug");
  });
  assert.deepEqual(await (await call()).json(), { error: "unavailable" });
});
test("Usa outro provedor quando necessário", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (
      url.includes("photon") &&
      new URL(url).searchParams.get("q") === payload.pickup
    )
      return Response.json({ features: [] });
    if (url.includes("nominatim"))
      return Response.json([{ lon: "-34.95", lat: "-8.1" }]);
    if (url.includes("photon")) return places(url);
    if (url.includes("project-osrm"))
      return new Response(null, { status: 503 });
    return Response.json({ code: "Ok", routes: [{ distance: 5000 }] });
  });
  assert.deepEqual(await (await call()).json(), { total: 6 });
});

test("Aceita POST simples do Pages e rejeita outra origem", async () => {
  for (const [origin, status] of [
    ["https://arthof09-ai.github.io", 400],
    ["https://exemplo.invalid", 403],
  ]) {
    const request = new Request("https://exemplo.test/api/viagem", {
      method: "POST",
      headers: { Origin: origin, "Sec-Fetch-Site": "cross-site" },
      body: "{}",
    });
    const result = await quote(request, settings);
    assert.equal(result.status, status);
    assert.equal((await result.json()).error, status === 403 ? "origin" : "pickup");
  }
});
