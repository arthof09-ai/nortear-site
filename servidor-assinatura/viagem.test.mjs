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
test("Inclui a chegada uma vez antes de arredondar e devolve somente o total", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    if (url.includes("photon")) return places(url);
    assert.match(url, /driving\/-34\.9,-8\.06;-34\.88,-8\.06/);
    return Response.json({ code: "Ok", routes: [{ distance: 12540.6 }] });
  });
  const res = await call();
  assert.deepEqual(await res.json(), { total: 28 });
  assert.equal(calls.length, 3);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
});
test("Define a faixa pelo trajeto sem a chegada e aplica uma tarifa ao percurso inteiro", async (t) => {
  const env = { ...settings, TARIFA_PARTICULAR_LONGA_CENTAVOS: "77" };
  let distance;
  t.mock.method(globalThis, "fetch", async (url) =>
    url.includes("photon")
      ? places(url)
      : Response.json({ code: "Ok", routes: [{ distance }] }),
  );
  for (const [meters, total] of [
    [95_000, 129],
    [99_999, 135],
    [100_000, 135],
    [100_000.1, 85],
    [145_000, 119],
  ]) {
    distance = meters;
    assert.deepEqual(await (await call(payload, env)).json(), { total });
  }
  // Uma falha de configuração não deve gerar uma cobrança na faixa errada.
  assert.equal((await call()).status, 503);
});

test("Aceita trajetos curtos sem cobrar uma rota inválida", async (t) => {
  let distance = 200;
  t.mock.method(globalThis, "fetch", async (url) =>
    url.includes("photon")
      ? places(url)
      : Response.json({ code: "Ok", routes: [{ distance }] }),
  );
  assert.deepEqual(await (await call()).json(), { total: 13 });
  distance = 0;
  assert.equal((await call()).status, 422);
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
  assert.deepEqual(await (await call()).json(), { total: 18 });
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
    assert.equal(
      (await result.json()).error,
      status === 403 ? "origin" : "pickup",
    );
  }
});

test("Ordena três endereços distintos, respeita o intervalo e usa os pontos escolhidos", async (t) => {
  const env = { ...settings, CHAVE_ENDERECOS: "chave-local-de-teste" };
  const send = (path, body) =>
    quote(
      new Request("https://example.test/api/" + path, {
        method: "POST",
        body: JSON.stringify(body),
      }),
      env,
    );
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    if (url.includes("photon"))
      return Response.json({
        features: [-46, -35, -34.87, -34.88, -34.88, -34.86].map((lon) => ({
          properties: {
            name: "Rua " + lon,
            city: "Recife",
            state: "Pernambuco",
            district: "Centro",
            countrycode: "BR",
          },
          geometry: { type: "Point", coordinates: [lon, -8.06] },
        })),
      });
    assert.match(url, /driving\/-34\.88,-8\.06;-34\.87,-8\.06/);
    return Response.json({ code: "Ok", routes: [{ distance: 10000 }] });
  });
  const query = { query: "Rua" };
  const { suggestions } = await (await send("enderecos", query)).json();
  assert.deepEqual(
    suggestions.map((p) => p.street),
    ["Rua -34.88", "Rua -34.87", "Rua -34.86"],
  );
  assert.equal(suggestions[0].area, "Centro, Recife - PE");
  assert.equal((await send("enderecos", query)).status, 429);
  const [a, b] = suggestions;
  const data = {
    pickup: a.label,
    dropoff: b.label,
    pickupPin: a.pin,
    dropoffPin: b.pin,
  };
  assert.deepEqual(await (await send("viagem", data)).json(), { total: 25 });
  assert.equal(
    (await send("viagem", { ...data, pickup: "Outro local" })).status,
    422,
  );
  assert.equal(calls.length, 2);
});

test("Nome digitado e sugestão apontam para a mesma sede e o mesmo hotel", async (t) => {
  const env = { ...settings, CHAVE_ENDERECOS: "chave-de-teste" };
  let now = Date.now();
  t.mock.method(Date, "now", () => (now += 1200));
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(new URL(url).pathname);
    return Response.json({ code: "Ok", routes: [{ distance: 5000 }] });
  });
  async function first(query) {
    const res = await quote(new Request("https://example.test/api/enderecos", {
      method: "POST", body: JSON.stringify({ query }),
    }), env);
    const { suggestions } = await res.json();
    assert.ok(suggestions[0].pin);
    assert.equal(suggestions[0].coords, undefined);
    return suggestions[0];
  }
  const pickup = "Atlante Plaza";
  const hotel = await first(pickup);
  assert.equal(hotel.label, "Hotel Atlante Plaza, Boa Viagem, Recife - PE");
  for (const [dropoff, label, point] of [
    ["João Pessoa", "João Pessoa - PB", "-34.8641,-7.11509"],
    [" JOAO  PESSOA, pb ", "João Pessoa - PB", "-34.8641,-7.11509"],
    ["Caruaru", "Caruaru - PE", "-35.9699,-8.28455"],
    ["Caruaru, Pernambuco", "Caruaru - PE", "-35.9699,-8.28455"],
    ["Gravatá", "Gravatá - PE", "-35.5675,-8.21118"],
    ["Porto de Galinhas", "Porto de Galinhas, Ipojuca - PE", "-35.0049962,-8.5046818"],
    ["Olinda", "Olinda - PE", "-34.8545,-8.01017"],
    ["Paulista", "Paulista - PE", "-34.8684,-7.93401"],
    ["Paulista - PB", "Paulista - PB", "-37.6185,-6.59138"],
  ]) {
    const dest = await first(dropoff);
    assert.equal(dest.label, label);
    requests.length = 0;
    const typed = await call({ pickup, dropoff }, env);
    const selected = await call({
      pickup: hotel.label, pickupPin: hotel.pin,
      dropoff: dest.label, dropoffPin: dest.pin,
    }, env);
    const expected = "/route/v1/driving/-34.9018418,-8.1363075;" + point;
    assert.deepEqual(requests, [expected, expected]);
    assert.equal(typed.status, 200);
    assert.deepEqual(await typed.json(), await selected.json());
  }
});

test("Uma rua ou um hotel em outra cidade não perde o complemento informado", async (t) => {
  const queries = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const query = new URL(url).searchParams.get("q");
    if (!query) return Response.json({ code: "Ok", routes: [{ distance: 5000 }] });
    queries.push(query);
    return places(url);
  });
  const pickup = "Atlante Plaza Residence, João Pessoa";
  const dropoff = "Rua João Pessoa, Recife";
  await call({ pickup, dropoff });
  assert.deepEqual(queries, [pickup, dropoff]);
});
