import { municipalities } from "./municipios.mjs";

const pages = "https://arthof09-ai.github.io";
// Somente este serviço consulta mapas. Nunca devolva as respostas dos provedores.
const headers = {
  Accept: "application/json",
  "User-Agent": "NortearTransporte/1.0 (nortearexecutivo@gmail.com)",
};
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

async function fetchMap(url, signal) {
  const control = new AbortController();
  const cancel = () => control.abort();
  if (signal.aborted) throw new Error("cancelled");
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 4200);
  try {
    const response = await fetch(url, { headers, signal: control.signal });
    if (!response.ok) throw new Error("provider");
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

function point(lon, lat) {
  const x = Number(lon),
    y = Number(lat);
  if (x >= -74 && x <= -28 && y >= -34 && y <= 6) return [x, y].join(",");
  return null;
}

async function photon(address, signal) {
  const q = new URLSearchParams({
    q: address,
    limit: "5",
    lat: "-8.06",
    lon: "-34.88",
  });
  const data = await fetchMap("https://photon.komoot.io/api/?" + q, signal);
  const hit = data.features.find(
    (f) => f.properties?.countrycode?.toUpperCase() === "BR",
  );
  return hit ? point(...hit.geometry.coordinates) : null;
}

// Consultas explícitas, sem autocompletar. Limite de uma consulta por segundo
// por instância do Worker para o provedor de contingência.
let nextSearch = 0;
async function nominatim(address, signal) {
  const now = Date.now();
  const slot = Math.max(now, nextSearch);
  if (slot - now > 2200) throw new Error("busy");
  nextSearch = slot + 1100;
  if (slot > now)
    await new Promise((resolve) => setTimeout(resolve, slot - now));
  const q = new URLSearchParams({
    q: address,
    format: "jsonv2",
    countrycodes: "br",
    limit: "1",
    viewbox: "-35.15,-7.85,-34.75,-8.35",
    bounded: "0",
  });
  const data = await fetchMap(
    "https://nominatim.openstreetmap.org/search?" + q,
    signal,
  );
  return data.length ? point(data[0].lon, data[0].lat) : null;
}

async function locate(address, signal) {
  const exact = regional.get(placeKey(address));
  if (exact) return exact.coords;
  let foundResponse = false;
  for (const provider of [photon, nominatim]) {
    try {
      const match = await provider(address, signal);
      if (match) return match;
      foundResponse = true;
    } catch {
      if (signal.aborted) throw new Error("cancelled");
    }
  }
  if (!foundResponse) throw new Error("unavailable");
  return null;
}

async function drive(start, end, signal) {
  const path =
    "/route/v1/driving/" + start + ";" + end + "?overview=false&steps=false";
  for (const server of [
    "https://router.project-osrm.org",
    "https://routing.openstreetmap.de/routed-car",
  ]) {
    try {
      const data = await fetchMap(server + path, signal);
      if (data.code === "NoRoute" || data.code === "NoSegment") return null;
      const length = data.routes?.[0]?.distance;
      if (data.code === "Ok" && Number.isFinite(length)) return length;
    } catch {
      if (signal.aborted) throw new Error("cancelled");
    }
  }
  throw new Error("unavailable");
}

// O Photon permite pesquisa incremental. O Nominatim público só recebe
// pesquisas manuais durante uma cotação, nunca os prefixos digitados.
const states =
  "Acre:AC|Alagoas:AL|Amapá:AP|Amazonas:AM|Bahia:BA|Ceará:CE|Distrito Federal:DF|Espírito Santo:ES|Goiás:GO|Maranhão:MA|Mato Grosso:MT|Mato Grosso do Sul:MS|Minas Gerais:MG|Pará:PA|Paraíba:PB|Paraná:PR|Pernambuco:PE|Piauí:PI|Rio de Janeiro:RJ|Rio Grande do Norte:RN|Rio Grande do Sul:RS|Rondônia:RO|Roraima:RR|Santa Catarina:SC|São Paulo:SP|Sergipe:SE|Tocantins:TO";
const uf = new Map(states.split("|").map((row) => row.split(":")));
const distinct = (parts) => [...new Set(parts.filter(Boolean))].join(", ");
function candidate({ properties: p, geometry }) {
  if (p?.countrycode?.toUpperCase() !== "BR" || geometry?.type !== "Point")
    return;
  const [lon, lat] = geometry.coordinates;
  const coords = point(lon, lat);
  if (!coords) return;
  const street = distinct([p.name, p.street, p.housenumber]);
  const isCity = p.type === "city" || p.type === "town";
  const city = p.city || p.town || (isCity ? p.name : p.county);
  const district = p.district || p.suburb || p.locality || p.neighbourhood;
  const state = uf.get(p.state) || p.state || (city === "Recife" ? "PE" : "");
  const region = [distinct([district, city]), state]
    .filter(Boolean)
    .join(" - ");
  const area = distinct([region, p.postcode]);
  const label = distinct([street, area]);
  if (!street || !city || label.length > 200) return;
  return { street, area, label, coords, rank: proximity(lon, lat) };
}

// O mesmo resultado alimenta a lista e o envio sem seleção. Somente o nome
// completo (com ou sem UF) tem prioridade sobre ruas e estabelecimentos.
function placeKey(value) {
  return normalizeStreet(value)
    .replace(/[\s,–—-]+/g, " ")
    .trim();
}

const regional = new Map();
function registerPlace(place, names) {
  for (const name of names) {
    const key = placeKey(name);
    const previous = regional.get(key);
    if (!previous || place.rank < previous.rank) regional.set(key, place);
  }
}
function proximity(lon, lat) {
  const rad = Math.PI / 180;
  return (
    Math.sin(((lat + 8.06) * rad) / 2) ** 2 +
    Math.cos(-8.06 * rad) *
      Math.cos(lat * rad) *
      Math.sin(((lon + 34.88) * rad) / 2) ** 2
  );
}

const stateNames = new Map([...uf].map(([name, code]) => [code, name]));
for (const line of municipalities.split("\n")) {
  const [city, state, x, y] = line.split("|");
  const lon = Number(x), lat = Number(y);
  const area = stateNames.get(state);
  const label = city + " - " + state;
  registerPlace(
    { street: city, area, label, coords: point(lon, lat), rank: proximity(lon, lat) },
    [city, label, city + " " + area],
  );
}

// Pontos públicos do OpenStreetMap confirmados no Photon. O hotel homônimo
// em outra cidade e os endereços específicos continuam disponíveis por extenso.
function landmark(street, area, lon, lat, aliases) {
  const label = street + ", " + area;
  registerPlace(
    { street, area, label, coords: point(lon, lat), rank: proximity(lon, lat) },
    [street, label, ...aliases],
  );
}
landmark("Hotel Atlante Plaza", "Boa Viagem, Recife - PE", -34.9018418, -8.1363075,
  ["Atlante Plaza", "Hotel Atlante Plaza"].flatMap((name) =>
    [name, name + " Recife", name + " Recife PE", name + " Recife Pernambuco"],
  ),
);
landmark("Porto de Galinhas", "Ipojuca - PE", -35.0049962, -8.5046818,
  ["Porto de Galinhas PE", "Porto de Galinhas Pernambuco", "Porto de Galinhas Ipojuca"],
);

// O ponto fica vinculado ao texto e não pode ser alterado pelo navegador.
const bytes = new TextEncoder();
async function pinKey(env) {
  if (!env.CHAVE_ENDERECOS) throw new Error("unavailable");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes.encode(env.CHAVE_ENDERECOS),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
async function seal(key, { street, area, label, coords }) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: bytes.encode(label) },
    key,
    bytes.encode(coords),
  );
  return {
    street,
    area,
    label,
    pin: btoa(String.fromCharCode(...iv, ...new Uint8Array(body))),
  };
}
async function resolveAddress(label, pin, signal, env) {
  if (!pin) return locate(label, signal);
  try {
    const data = Uint8Array.from(atob(pin), (ch) => ch.charCodeAt(0));
    const body = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: data.slice(0, 12),
        additionalData: bytes.encode(label),
      },
      await pinKey(env),
      data.slice(12),
    );
    return new TextDecoder().decode(body);
  } catch {
    return null;
  }
}

let nextSuggestion = 0;
function normalizeStreet(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/^av\.?\s+/, "avenida ")
    .replace(/^r\.\s+/, "rua ");
}

async function suggest(query, signal, env) {
  if (
    typeof query !== "string" ||
    query.trim().length < 3 ||
    query.length > 200
  )
    return json({ error: "query" }, 400);
  const now = Date.now();
  if (now < nextSuggestion) return json({ error: "busy" }, 429);
  nextSuggestion = now + 1000;
  let stage = "provider";
  try {
    const exact = regional.get(placeKey(query));
    if (exact) {
      stage = "point";
      return json({ suggestions: [await seal(await pinKey(env), exact)] });
    }
    const params = new URLSearchParams({
      q: query.trim(),
      lat: "-8.06",
      lon: "-34.88",
      limit: "20",
    });
    const data = await fetchMap(
      "https://photon.komoot.io/api/?" + params,
      signal,
    );
    stage = "results";
    const ordered = data.features
      .map(candidate)
      .filter(Boolean)
      .sort((a, b) => a.rank - b.rank);
    const seen = new Set();
    // Uma via digitada deve ter prioridade sobre estabelecimentos de nome parecido.
    const prefix = normalizeStreet(query);
    const matching = ordered.filter(({ street }) =>
      normalizeStreet(street)
        .split(", ")
        .some((part) => part.startsWith(prefix)),
    );
    const picks = (matching.length ? matching : ordered)
      .filter(({ label }) => {
        if (seen.has(label)) return false;
        seen.add(label);
        return true;
      })
      .slice(0, 3);
    stage = "point";
    const key = await pinKey(env);
    return json({
      suggestions: await Promise.all(picks.map((item) => seal(key, item))),
    });
  } catch {
    return json({ error: stage }, 503);
  }
}

export async function quote(request, env) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const origin = request.headers.get("Origin");
  if (
    origin
      ? origin !== pages && origin !== new URL(request.url).origin
      : request.headers.get("Sec-Fetch-Site") === "cross-site"
  )
    return json({ error: "origin" }, 403);
  if (
    !["application/json", "text/plain"].includes(
      request.headers.get("Content-Type")?.split(";")[0],
    )
  )
    return json({ error: "format" }, 415);
  if (Number(request.headers.get("Content-Length")) > 4096)
    return json({ error: "format" }, 413);
  const data = await request.json().catch(() => null);
  const signal = request.signal ?? new AbortController().signal;
  if (new URL(request.url).pathname === "/api/enderecos")
    return suggest(data?.query, signal, env);
  for (const key of ["pickup", "dropoff"]) {
    const value = data?.[key];
    if (typeof value !== "string" || !value.trim() || value.length > 200)
      return json({ error: key }, 400);
  }
  const from = data.pickup.trim(),
    to = data.dropoff.trim();
  if (from.toLowerCase() === to.toLowerCase())
    return json({ error: "same" }, 422);
  const standardRate = Number(env.TARIFA_PARTICULAR_CENTAVOS);
  if (!Number.isSafeInteger(standardRate) || standardRate <= 0)
    return json({ error: "unavailable" }, 503);
  try {
    const start = await resolveAddress(from, data.pickupPin, signal, env);
    if (!start) return json({ error: "pickup" }, 422);
    const end = await resolveAddress(to, data.dropoffPin, signal, env);
    if (!end) return json({ error: "dropoff" }, 422);
    if (start === end) return json({ error: "same" }, 422);
    const meters = await drive(start, end, signal);
    if (meters === null || meters <= 0) return json({ error: "route" }, 422);
    // Só o trajeto define a faixa. A mesma tarifa vale para toda a viagem.
    const rate = meters > 100_000
      ? Number(env.TARIFA_PARTICULAR_LONGA_CENTAVOS)
      : standardRate;
    if (!Number.isSafeInteger(rate) || rate <= 0)
      return json({ error: "unavailable" }, 503);
    const arrivalMeters = 10_000;
    const total = Math.round(((meters + arrivalMeters) * rate) / 100_000);
    if (!Number.isSafeInteger(total) || total <= 0)
      return json({ error: "route" }, 422);
    return json({ total });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
