const $ = (selector) => document.querySelector(selector);
const menu = $("#menu");
function navigation(open) {
  menu.setAttribute("aria-expanded", String(open));
}
document.addEventListener("click", (event) => {
  if (menu.contains(event.target))
    navigation(menu.getAttribute("aria-expanded") !== "true");
  else if (!event.target.closest("nav") || event.target.closest("a"))
    navigation(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    navigation(false);
    menu.focus();
  }
});
const sections = [...document.querySelectorAll("main>section")];
function update() {
  $("header").classList.toggle("solid", scrollY > 10);
  const active =
    sections.filter((s) => s.getBoundingClientRect().top <= 110).pop() ||
    sections[0];
  for (const a of document.querySelectorAll("nav a")) {
    if (a.hash === "#" + active.id) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
addEventListener("scroll", update, { passive: true });
update();
const models = [...document.querySelectorAll("#models button")];
let current = 0;
function select(index) {
  current = (index + models.length) % models.length;
  models.forEach((b, i) => b.setAttribute("aria-pressed", i === current));
  const selected = models[current];
  $("#vehicle").src = selected.dataset.src;
  $("#vehicle").alt = selected.firstChild.textContent.trim();
}
models.forEach((m, i) => {
  m.disabled = false;
  m.onclick = () => select(i);
});
document
  .querySelectorAll(".controls button")
  .forEach((b, i) => (b.onclick = () => select(current + (i ? 1 : -1))));

const fmt = (n) => n.toLocaleString("pt-BR");
function price(km) {
  if (!Number.isSafeInteger(km) || km < 500 || km % 500) return null;
  const steps = km / 500;
  const cents = steps <= 3 ? 475 - steps * 5 : Math.max(350, 490 - steps * 10);
  return {
    rate: (cents / 100).toFixed(2).replace(".", ","),
    monthly: fmt((km * cents) / 100),
  };
}
const field = $("#km"),
  result = $("#result");
function choose(km) {
  field.value = fmt(km);
  calculate();
  result.querySelector("a").focus();
}
function calculate() {
  result.replaceChildren();
  const raw = field.value.trim();
  if (!raw) return;
  const value = Number(raw.replaceAll(".", "").replace(",", "."));
  if (
    !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw) ||
    value <= 0 ||
    value > Number.MAX_SAFE_INTEGER / 500
  ) {
    result.textContent = "Informe uma distância válida em quilômetros.";
    return;
  }
  const quote = price(value);
  if (!quote) {
    result.textContent = "Nossos planos são montados de 500 em 500 quilômetros.";
    const options = document.createElement("div");
    const low = Math.floor(value / 500) * 500;
    for (const n of [low, low + 500].filter(Boolean)) {
      const button = document.createElement("button");
      button.className = "pill";
      button.textContent = fmt(n) + " quilômetros";
      button.onclick = () => choose(n);
      options.append(button);
    }
    result.append(options);
    return;
  }
  const plan = fmt(value) + " quilômetros por R$ " + quote.monthly + " mensais";
  result.textContent = plan + " · R$ " + quote.rate + " por quilômetro";
  const link = document.createElement("a");
  link.className = "pill";
  link.href =
    "https://wa.me/5581999712755?text=" +
    encodeURIComponent(
      "Olá, Nortear! Tenho interesse no plano de " +
        plan +
        ". Poderiam enviar uma proposta para minha empresa?",
    );
  link.textContent = "Tenho interesse neste plano";
  result.append(document.createElement("br"), link);
}
field.oninput = calculate;
const estimate = $("#estimate"),
  tip = $("#tip");
estimate.oninput = () => tip.replaceChildren();
estimate.onsubmit = (e) => {
  e.preventDefault();
  const rides = estimate.elements.rides.valueAsNumber;
  // O campo recebe somente o trajeto do passageiro. A chegada entra uma vez por corrida.
  const arrivalMeters = 10_000;
  const tripMeters = Math.round(
    estimate.elements.distance.valueAsNumber * 1000,
  );
  const monthlyMeters = rides * (tripMeters + arrivalMeters);
  const suggested = Math.ceil(monthlyMeters / 500_000) * 500;
  tip.textContent = "Franquia sugerida para essa rotina";
  const button = document.createElement("button");
  button.textContent = "Ver plano de " + fmt(suggested) + " quilômetros";
  const arrow = document.createElement("span");
  arrow.className = "arrow";
  arrow.setAttribute("aria-hidden", "true");
  button.append(arrow);
  button.onclick = () => {
    const panel =
      [...document.querySelectorAll("#list details")][suggested / 500 - 1] ||
      $("#custom");
    panel.open = true;
    if (panel.id === "custom") choose(suggested);
    panel.querySelector("summary").focus({ preventScroll: true });
    panel.scrollIntoView({ block: "center" });
  };
  tip.append(document.createElement("br"), button);
};
$("#contact").onsubmit = () => {
  $("[role=status]").textContent =
    "Enviando sua solicitação… Aguarde a confirmação.";
};
addEventListener("pageshow", () => {
  navigation(false);
  calculate();
  $("[role=status]").textContent = "";
});

// A cotação utiliza somente os dois endereços. Os outros dados ficam no navegador.
const trip = $("#trip");
const feedback = $("#trip-feedback");
const tripButton = trip.querySelector("button");
const tripDate = trip.elements.date;
const tripTime = trip.elements.time;
const localDay = () => {
  const today = new Date();
  return new Date(today - today.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
let activeQuote;
function clearQuote() {
  activeQuote?.abort();
  activeQuote = null;
  tripButton.disabled = false;
  tripButton.textContent = "Calcular valor";
  feedback.replaceChildren();
  feedback.removeAttribute("class");
  tripDate.min = localDay();
}
trip.addEventListener("input", clearQuote);
trip.addEventListener("change", clearQuote);
window.addEventListener("pageshow", clearQuote);
function tripError(message) {
  feedback.textContent = message;
  feedback.className = "trip-error";
}
function isFuture() {
  return new Date(tripDate.value + "T" + tripTime.value).getTime() > Date.now();
}
function tripLink(data, amount) {
  const message = [
    amount
      ? "Olá, Nortear! Gostaria de confirmar uma viagem particular."
      : "Olá, Nortear! Gostaria de solicitar um orçamento para uma viagem particular.",
    "Embarque: " + data.pickup,
    "Desembarque: " + data.dropoff,
    "Data: " + data.date.split("-").reverse().join("/"),
    "Hora: " + data.time,
    "Pessoas: " + data.people,
    ...(amount ? ["Valor total: " + amount] : []),
  ].join("\n");
  const confirm = document.createElement("a");
  confirm.href =
    "https://wa.me/5581999712755?text=" + encodeURIComponent(message);
  confirm.className = "pill";
  confirm.textContent = amount
    ? "Confirmar pelo WhatsApp"
    : "Solicitar orçamento pelo WhatsApp";
  confirm.target = "_blank";
  confirm.rel = "noopener noreferrer";
  confirm.onclick = (event) => {
    if (!isFuture()) {
      event.preventDefault();
      clearQuote();
      tripError("Informe uma data e um horário futuros.");
    }
  };
  return confirm;
}
function displayQuote(total, data) {
  const amount = total.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  const label = document.createElement("p");
  label.textContent = "Valor total da viagem";
  const price = document.createElement("strong");
  price.textContent = amount;
  label.append(price);
  const confirm = tripLink(data, amount);
  feedback.className = "trip-quote";
  feedback.replaceChildren(label, confirm);
  feedback.scrollIntoView({ block: "nearest" });
}
trip.onsubmit = async (event) => {
  event.preventDefault();
  clearQuote();
  const data = Object.fromEntries(new FormData(trip));
  data.pickup = data.pickup.trim();
  data.dropoff = data.dropoff.trim();
  if (!data.pickup || !data.dropoff)
    return tripError("Preencha os dois endereços.");
  if (data.pickup.toLowerCase() === data.dropoff.toLowerCase())
    return tripError(
      "Informe locais diferentes para o embarque e o desembarque.",
    );
  if (!isFuture()) return tripError("Informe uma data e um horário futuros.");
  const pending = new AbortController();
  activeQuote = pending;
  tripButton.disabled = true;
  tripButton.textContent = "Calculando…";
  feedback.textContent = "Localizando os endereços e consultando a rota…";
  const timeout = setTimeout(() => pending.abort(), 25000);
  try {
    const response = await fetch("https://nortear-executivo.grupoiacompartilhado.chatgpt.site/api/viagem", {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ pickup: data.pickup, dropoff: data.dropoff }),
      signal: pending.signal,
    });
    const quote = await response.json();
    if (activeQuote !== pending) return;
    if (!response.ok) {
      const messages = {
        pickup:
          "Não localizamos o embarque. Confira a rua, o número, o bairro e a cidade.",
        dropoff:
          "Não localizamos o desembarque. Confira a rua, o número, o bairro e a cidade.",
        route:
          "Não encontramos uma rota entre esses locais. Confira os endereços.",
        same: "Os endereços indicam o mesmo ponto. Confira o embarque e o desembarque.",
      };
      if (Object.hasOwn(messages, quote.error))
        return tripError(messages[quote.error]);
      throw new Error();
    }
    if (!Number.isSafeInteger(quote.total) || quote.total <= 0)
      throw new Error();
    displayQuote(quote.total, data);
  } catch {
    if (activeQuote === pending) {
      tripError("Não foi possível consultar a rota agora. Tente novamente em instantes ou solicite uma cotação à nossa equipe.");
      feedback.append(tripLink(data));
      feedback.scrollIntoView({ block: "nearest" });
    }
  } finally {
    clearTimeout(timeout);
    if (activeQuote === pending) {
      activeQuote = null;
      tripButton.disabled = false;
      tripButton.textContent = "Calcular valor";
    }
  }
};

// A proposta leva diretamente ao campo do plano personalizado.
function showLinkedPlan() {
  if (!["#personalizado", "#custom", "#km"].includes(location.hash)) return;
  const panel = $("#custom");
  panel.open = true;
  panel.scrollIntoView({ block: "start", behavior: "instant" });
}
window.addEventListener("hashchange", showLinkedPlan);
window.addEventListener("pageshow", showLinkedPlan);
showLinkedPlan();
