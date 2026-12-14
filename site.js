const toggle = document.querySelector("#toggle");
const menu = document.querySelector("#menu");
function showMenu(open) {
  toggle.setAttribute("aria-expanded", open);
  toggle.textContent = open ? "×" : "☰";
}
document.addEventListener("click", (e) => {
  if (e.target === toggle)
    showMenu(toggle.getAttribute("aria-expanded") !== "true");
  else if (!menu.contains(e.target) || e.target.closest("a")) showMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    toggle.focus();
  }
});
window.addEventListener("pageshow", () => showMenu(false));

const km = document.querySelector("#km");
const result = document.querySelector("#result");
const format = (n) => n.toLocaleString("pt-BR");
function calculate() {
  result.replaceChildren();
  const raw = km.value.trim();
  if (!raw) return;
  const value = Number(raw.replaceAll(".", "").replace(",", "."));
  if (
    !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(raw) ||
    value > Number.MAX_SAFE_INTEGER / 500
  ) {
    result.textContent = "Informe uma quilometragem válida.";
    return;
  }
  if (value < 500 || value % 500) {
    result.textContent = "Nossos planos são montados de 500 em 500 km.";
    const low = Math.floor(value / 500) * 500;
    const options = document.createElement("div");
    for (const n of [low, low + 500].filter(Boolean)) {
      const button = document.createElement("button");
      button.className = "btn";
      button.textContent = format(n) + " km";
      button.onclick = () => {
        km.value = n;
        calculate();
        result.querySelector("a").focus();
      };
      options.append(button);
    }
    result.append(options);
    return;
  }
  const steps = value / 500;
  const cents = steps <= 3 ? 475 - steps * 5 : Math.max(350, 490 - steps * 10);
  const rate = (cents / 100).toFixed(2).replace(".", ",");
  const plan =
    format(value) + " km por R$ " + format((value * cents) / 100) + "/mês";
  result.textContent = plan + " · R$\u00a0" + rate + "/km";
  const link = document.createElement("a");
  link.className = "btn";
  link.href =
    "https://wa.me/5581999712755?text=" +
    encodeURIComponent(
      "Olá, Nortear! Tenho interesse no plano de " + plan + ".",
    );
  link.textContent = "Tenho interesse neste plano →";
  result.append(document.createElement("br"), link);
}
km?.addEventListener("input", calculate);
const form = document.querySelector("form");
form?.addEventListener("submit", () => {
  form.querySelector("[role=status]").textContent =
    "Enviando… Aguarde a verificação do FormSubmit.";
});
window.addEventListener("pageshow", () => {
  if (form) form.querySelector("[role=status]").textContent = "";
});
const choices = document.querySelectorAll(".choices button");
choices.forEach((button) =>
  button.addEventListener("click", () => {
    choices.forEach((item) => {
      item.setAttribute("aria-pressed", item === button);
      document.getElementById(item.getAttribute("aria-controls")).hidden =
        item !== button;
    });
  }),
);
