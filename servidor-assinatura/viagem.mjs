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

export async function quote(request, env) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const origin = request.headers.get("Origin");
  if (origin ? origin !== pages && origin !== new URL(request.url).origin : request.headers.get("Sec-Fetch-Site") === "cross-site")
    return json({ error: "origin" }, 403);
  if (!["application/json", "text/plain"].includes(request.headers.get("Content-Type")?.split(";")[0]))
    return json({ error: "format" }, 415);
  if (Number(request.headers.get("Content-Length")) > 4096)
    return json({ error: "format" }, 413);
  const data = await request.json().catch(() => null);
  for (const key of ["pickup", "dropoff"]) {
    const value = data?.[key];
    if (typeof value !== "string" || !value.trim() || value.length > 200)
      return json({ error: key }, 400);
  }
  const from = data.pickup.trim(),
    to = data.dropoff.trim();
  if (from.toLowerCase() === to.toLowerCase())
    return json({ error: "same" }, 422);
  const rate = Number(env.TARIFA_PARTICULAR_CENTAVOS);
  if (!Number.isSafeInteger(rate) || rate <= 0)
    return json({ error: "unavailable" }, 503);
  try {
    const signal = request.signal ?? new AbortController().signal;
    const start = await locate(from, signal);
    if (!start) return json({ error: "pickup" }, 422);
    const end = await locate(to, signal);
    if (!end) return json({ error: "dropoff" }, 422);
    if (start === end) return json({ error: "same" }, 422);
    const meters = await drive(start, end, signal);
    if (meters === null) return json({ error: "route" }, 422);
    // Só o trajeto rodoviário. O orçamento segue o arredondamento para reais inteiros.
    const total = Math.round((meters * rate) / 100000);
    if (!Number.isSafeInteger(total) || total <= 0)
      return json({ error: "route" }, 422);
    return json({ total });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
