/* Abertura da marca uMorganz.Dev, igual na loja e no portfólio.
   As peças da logo se desenham, o fio carrega e a logo voa até a barra (FLIP).
   Roda em todo carregamento (pula só em links com #seção); tem temporizador de segurança para nunca prender a página.
   Ao terminar (ou ao começar o voo) dispara "marca:pousou" no document.
   Precisa de: #abertura com .pc e #abertura-logo; destino em #marca .logo. */
(function () {
  'use strict';
  var root = document.documentElement;
  var avisou = false;
  function avisa() {
    if (avisou) return;
    avisou = true;
    root.classList.add('marca-pousou');
    document.dispatchEvent(new Event('marca:pousou'));
  }

  // Toda abertura (inclusive refresh) começa do topo e com a logo carregando.
  // Só pula quando o link aponta para uma seção (#precos etc.).
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var jaViu = !!location.hash && location.hash.length > 1;
  if (jaViu) root.classList.add('sem-abertura');
  else {
    window.scrollTo(0, 0);
    addEventListener('load', function () { if (!avisou) window.scrollTo(0, 0); });
  }

  function iniciar() {
    var abertura = document.getElementById('abertura');
    var marca = document.getElementById('marca');
    if (!abertura || jaViu) {
      if (abertura) abertura.remove();
      avisa();
      return;
    }
    var reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pecas = abertura.querySelectorAll('.pc');
    for (var i = 0; i < pecas.length; i++) {
      var L = 60;
      try { L = pecas[i].getTotalLength(); } catch (e) { /* mantém 60 */ }
      pecas[i].style.setProperty('--len', L.toFixed(1));
    }
    if (marca) marca.classList.add('marca-esperando');

    var encerrou = false;
    function encerra() {
      if (encerrou) return;
      encerrou = true;
      if (marca) marca.classList.remove('marca-esperando');
      abertura.classList.add('saiu');
      avisa();
      setTimeout(function () { abertura.remove(); }, 500);
    }
    function voa() {
      var destino = marca && marca.querySelector('.logo');
      var origem = document.getElementById('abertura-logo');
      if (!destino || !origem) { encerra(); return; }
      var a = origem.getBoundingClientRect(), b = destino.getBoundingClientRect();
      if (!a.width || !b.width) { encerra(); return; }
      var escala = b.width / a.width;
      var dx = (b.left + b.width / 2) - (a.left + a.width / 2);
      var dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      abertura.classList.add('voa');
      origem.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + escala + ')';
      setTimeout(avisa, 250);
      setTimeout(encerra, 820);
    }

    addEventListener('pointerdown', encerra, { once: true });
    addEventListener('keydown', encerra, { once: true });
    if (reduzir) {
      abertura.classList.add('curta');
      setTimeout(encerra, 800);
      return;
    }
    var montagem = (pecas.length - 1) * 110 + 900 + 300;
    setTimeout(voa, montagem);
    setTimeout(encerra, montagem + 1600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
