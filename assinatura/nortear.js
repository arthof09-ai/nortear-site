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
models.forEach((m, i) => (m.onclick = () => select(i)));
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
    value > Number.MAX_SAFE_INTEGER / 500
  ) {
    result.textContent = "Informe uma distância válida em quilômetros.";
    return;
  }
  const quote = price(value);
  if (!quote) {
    result.textContent = "Nossos planos são montados de 500 em 500 km.";
    const options = document.createElement("div");
    const low = Math.floor(value / 500) * 500;
    for (const n of [low, low + 500].filter(Boolean)) {
      const button = document.createElement("button");
      button.className = "pill";
      button.textContent = fmt(n) + " km";
      button.onclick = () => choose(n);
      options.append(button);
    }
    result.append(options);
    return;
  }
  const plan = fmt(value) + " km por R$ " + quote.monthly + "/mês";
  result.textContent = plan + " · R$ " + quote.rate + "/km";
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
  const meters =
    rides *
    (Math.round(estimate.elements.distance.valueAsNumber * 1000) + 10000);
  const suggested = Math.ceil(meters / 500000) * 500;
  tip.textContent =
    fmt(meters / 1000) +
    " km estimados, incluindo " +
    fmt(rides * 10) +
    " km de chegada. A espera adicional pode aumentar o consumo.";
  const button = document.createElement("button");
  button.textContent = "Ver plano de " + fmt(suggested) + " km →";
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
    "Enviando… Aguarde a confirmação do FormSubmit.";
};
addEventListener("pageshow", () => {
  navigation(false);
  calculate();
  $("[role=status]").textContent = "";
});
