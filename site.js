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

/* NORTEAR — WhatsApp flutuante sem amontoado (regra do Mestre).
   O flutuante fica SOZINHO no canto dele: se outro botão ou link de
   WhatsApp do conteúdo (.btn-wa, link da nota do formulário, link do
   rodapé) estiver visível na mesma vista, o flutuante recolhe (.oculto)
   e volta quando a vista fica livre. O IntersectionObserver já conta
   com o recorte dos contentores (um botão dentro de um cartão de plano
   fechado NÃO está visível). O ícone do cabeçalho (.wa-head) não conta:
   vive no canto oposto, no topo. Sem IntersectionObserver, o flutuante
   fica sempre visível (degradação graciosa). */
(function () {
  var flut = document.querySelector('.wa-float');
  if (!flut || !('IntersectionObserver' in window)) return;

  var vistos = new Set();
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) vistos.add(e.target);
      else vistos.delete(e.target);
    });
    flut.classList.toggle('oculto', vistos.size > 0);
  }, { threshold: 0 });

  document.querySelectorAll('.btn-wa, a[href*="wa.me"]').forEach(function (a) {
    if (a === flut || a.classList.contains('wa-head')) return;
    obs.observe(a);
  });
})();
