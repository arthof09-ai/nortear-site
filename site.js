/* NORTEAR — comportamento partilhado: menu celular.
   Regras: o botão alterna abrir/fechar; tocar fora fecha;
   tocar num link navega e fecha; Esc fecha. */
(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('menu-principal');
  if (!btn || !nav) return;

  function fechar() {
    nav.classList.remove('aberto');
    btn.setAttribute('aria-expanded', 'false');
  }
  function alternar() {
    var aberto = nav.classList.toggle('aberto');
    btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    alternar();
  });

  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', fechar);
  });

  document.addEventListener('click', function (e) {
    if (!nav.classList.contains('aberto')) return;
    if (nav.contains(e.target) || btn.contains(e.target)) return;
    fechar();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') fechar();
  });
})();
