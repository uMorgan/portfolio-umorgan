(function () {
  'use strict';

  var root = document.documentElement;
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ponteiroFino = window.matchMedia('(pointer: fine)').matches;

  // A entrada da página começa quando a logo da abertura pousa na barra
  // (assets/marca/abertura.js). Rede de segurança: 4 s.
  var pronto = false;
  function abrir() { if (!pronto) { pronto = true; root.classList.add('is-ready'); iniciarVitrine(); } }
  if (root.classList.contains('marca-pousou')) abrir();
  document.addEventListener('marca:pousou', abrir);
  setTimeout(abrir, 4000);

  // Cabeçalho ganha fundo ao rolar.
  var header = document.querySelector('[data-header]');
  function aoRolarHeader() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', aoRolarHeader, { passive: true });
  aoRolarHeader();

  // ---------- Vitrine no celular ----------
  var sites = [
    { src: '/assets/loja/tela-jm.webp', alt: 'Site da JM Locações no celular: serviços de terraplanagem, fotos das obras e botão de orçamento pelo WhatsApp', msg: 'Oi! Vi o site e queria um orçamento de terraplanagem.' },
    { src: '/assets/loja/tela-barbearia.webp', alt: 'Site de demonstração da Barbearia Linha Fina no celular: serviços, preços, galeria e agendamento', msg: 'Oi! Tem horário pra corte e barba amanhã?' }
  ];
  var tela = document.querySelector('[data-screen]');
  var shot = document.querySelector('[data-shot]');
  var esqueleto = tela && tela.querySelector('.skeleton');
  var toast = document.querySelector('[data-toast]');
  var toastTexto = document.querySelector('[data-toast-text]');
  var botoes = Array.prototype.slice.call(document.querySelectorAll('[data-site]'));
  var atual = 0, ciclo = 0, animacoes = [], timers = [], visivel = true;

  sites.forEach(function (s) { var i = new Image(); i.src = s.src; });

  function limpar() {
    animacoes.forEach(function (a) { a.cancel(); });
    timers.forEach(clearTimeout);
    animacoes = []; timers = [];
  }
  function depois(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function anima(el, quadros, opcoes) { var a = el.animate(quadros, opcoes); animacoes.push(a); return a; }

  function marcarBotao(i) {
    botoes.forEach(function (b, n) {
      b.classList.toggle('is-active', n === i);
      b.setAttribute('aria-pressed', n === i ? 'true' : 'false');
    });
  }

  function mostrar(i, comMontagem) {
    if (!tela) return;
    limpar();
    atual = i; var meu = ++ciclo;
    var site = sites[i];
    marcarBotao(i);
    toastTexto.textContent = site.msg;
    shot.alt = site.alt;

    if (calmo) {
      shot.src = site.src; esqueleto.style.display = 'none';
      shot.style.transform = 'none'; shot.style.clipPath = 'none';
      toast.style.opacity = 1; toast.style.transform = 'none';
      return;
    }

    function rodar() {
      if (meu !== ciclo) return;
      var desloc = Math.max(0, shot.offsetHeight - tela.clientHeight);
      // 1) site aparece de cima para baixo por cima do esqueleto
      anima(shot, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      anima(esqueleto, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 700, fill: 'both' });
      // 2) rola o site como quem lê
      anima(shot, [
        { transform: 'translateY(0)', offset: 0 },
        { transform: 'translateY(0)', offset: .1 },
        { transform: 'translateY(' + (-desloc * .45) + 'px)', offset: .45 },
        { transform: 'translateY(' + (-desloc * .45) + 'px)', offset: .55 },
        { transform: 'translateY(' + (-desloc) + 'px)', offset: .92 },
        { transform: 'translateY(' + (-desloc) + 'px)', offset: 1 }
      ], { duration: 11000, delay: 900, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' });
      // 3) chega a mensagem no WhatsApp
      depois(4200, function () {
        anima(toast, [
          { opacity: 0, transform: 'translateY(-130%) scale(.96)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ], { duration: 700, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
      });
      depois(8600, function () {
        anima(toast, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-130%) scale(.96)' }], { duration: 500, easing: 'ease-in', fill: 'both' });
      });
      // 4) passa para o próximo site
      depois(12600, function () { if (visivel) mostrar((atual + 1) % sites.length, true); else depois(1000, function () { mostrar((atual + 1) % sites.length, true); }); });
    }

    esqueleto.style.opacity = 1;
    shot.style.clipPath = 'inset(0 0 100% 0)';
    var trocar = function () {
      shot.src = site.src;
      var seguir = function () { depois(comMontagem ? 650 : 0, rodar); };
      if (shot.complete && shot.naturalWidth) seguir(); else shot.addEventListener('load', seguir, { once: true });
    };
    if (comMontagem) {
      // esqueleto volta e "monta" de novo
      anima(esqueleto, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, fill: 'both' });
      Array.prototype.forEach.call(esqueleto.children, function (sk, n) {
        anima(sk, [{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 120 + n * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      });
      depois(350, trocar);
    } else {
      trocar();
    }
  }

  function iniciarVitrine() {
    if (!tela) return;
    // primeira montagem, sincronizada com a entrada do celular
    setTimeout(function () { mostrar(0, true); }, calmo ? 0 : 900);
  }

  botoes.forEach(function (b) {
    b.addEventListener('click', function () { mostrar(Number(b.getAttribute('data-site')), true); });
  });

  // Pausa a vitrine quando o hero sai da tela ou a aba fica oculta.
  var showcase = document.querySelector('[data-showcase]');
  if ('IntersectionObserver' in window && showcase) {
    new IntersectionObserver(function (e) {
      visivel = e[0].isIntersecting;
      animacoes.forEach(function (a) { if (visivel) { if (a.playState === 'paused') a.play(); } else if (a.playState === 'running') a.pause(); });
    }).observe(showcase);
  }

  // Celular inclina com o mouse.
  var phone = document.querySelector('[data-phone]');
  if (phone && ponteiroFino && !calmo) {
    var hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', function (ev) {
      var r = phone.getBoundingClientRect();
      var x = (ev.clientX - (r.left + r.width / 2)) / window.innerWidth;
      var y = (ev.clientY - (r.top + r.height / 2)) / window.innerHeight;
      phone.style.setProperty('--ry', (x * 18).toFixed(2) + 'deg');
      phone.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      phone.style.setProperty('--ry', '0deg'); phone.style.setProperty('--rx', '0deg');
    });
  }

  // Botões de WhatsApp "puxam" o cursor.
  if (ponteiroFino && !calmo) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-magnet]'), function (el) {
      el.addEventListener('pointermove', function (ev) {
        var r = el.getBoundingClientRect();
        var x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + (x * .22).toFixed(1) + 'px,' + (y * .3).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  // ---------- Revelações na rolagem ----------
  var revelar = document.querySelectorAll('.reveal-title, .plan-main, .plan-list, .work, .contact');
  if ('IntersectionObserver' in window && !calmo) {
    // Títulos começam recortados (área zero para o observer): observa o pai e revela o título.
    var alvos = new Map();
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        (alvos.get(e.target) || [e.target]).forEach(function (el) { el.classList.add('is-in'); });
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .15 });
    Array.prototype.forEach.call(revelar, function (el) {
      var obs = el.classList.contains('reveal-title') ? el.parentElement : el;
      if (!alvos.has(obs)) alvos.set(obs, []);
      alvos.get(obs).push(el);
      io.observe(obs);
    });
  } else {
    Array.prototype.forEach.call(revelar, function (el) { el.classList.add('is-in'); });
  }

  // Preços contam até o valor.
  var fmt = new Intl.NumberFormat('pt-BR');
  var contadores = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !calmo) {
    var ioPreco = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        ioPreco.unobserve(e.target);
        var el = e.target, alvo = Number(el.getAttribute('data-count')), ini = performance.now(), dur = 1300;
        (function passo(t) {
          var k = Math.min(1, (t - ini) / dur), v = 1 - Math.pow(1 - k, 4);
          el.textContent = fmt.format(Math.round(alvo * v));
          if (k < 1) requestAnimationFrame(passo);
        })(ini);
      });
    }, { threshold: .6 });
    Array.prototype.forEach.call(contadores, function (el) { ioPreco.observe(el); });
  }

  // Simulador de orçamento: total do primeiro ano, divisão no Pix e mensagem pronta.
  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var moeda = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    var centavos = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    var elTotal = document.querySelector('[data-calc-total]');
    var elPix = document.querySelector('[data-calc-pix]');
    var elZap = document.querySelector('[data-calc-zap]');
    var mostrado = 337, animTotal = 0;
    var atualizarCalc = function () {
      var plano = calc.querySelector('input[name="plano"]:checked');
      var criacao = Number(plano.getAttribute('data-preco'));
      var extras = [], total = criacao;
      Array.prototype.forEach.call(calc.querySelectorAll('input[type="checkbox"]:checked'), function (c) {
        total += Number(c.getAttribute('data-preco'));
        extras.push(c.name === 'dominio' ? 'domínio .com.br novo' : 'manutenção anual');
      });
      elPix.textContent = 'No Pix, a criação fica R$ ' + centavos.format(criacao / 2) + ' para começar e R$ ' + centavos.format(criacao / 2) + ' na entrega.';
      var msg = 'Oi, Morgan! Montei um orçamento no seu site: ' + plano.value + (extras.length ? ' + ' + extras.join(' + ') : '') +
        ', R$ ' + moeda.format(total) + ' no primeiro ano. Podemos conversar?';
      elZap.href = 'https://wa.me/5583991234432?text=' + encodeURIComponent(msg);
      // o total corre até o novo valor
      var de = mostrado, ini = performance.now(), meu = ++animTotal;
      if (calmo) { elTotal.textContent = moeda.format(total); mostrado = total; return; }
      (function passo(t) {
        if (meu !== animTotal) return;
        var k = Math.min(1, (t - ini) / 500), v = 1 - Math.pow(1 - k, 3);
        mostrado = Math.round(de + (total - de) * v);
        elTotal.textContent = moeda.format(mostrado);
        if (k < 1) requestAnimationFrame(passo);
      })(ini);
    };
    calc.addEventListener('change', atualizarCalc);
    atualizarCalc();
  }

  // Linha do "Como funciona" acompanha a rolagem.
  var passos = document.querySelector('[data-steps]');
  if (passos) {
    var itens = passos.querySelectorAll('li');
    var agendado = false;
    var atualizarPassos = function () {
      agendado = false;
      var r = passos.getBoundingClientRect(), meio = window.innerHeight * .62;
      var p = calmo ? 1 : Math.min(1, Math.max(0, (meio - r.top) / r.height));
      passos.style.setProperty('--p', p.toFixed(3));
      Array.prototype.forEach.call(itens, function (li) {
        li.classList.toggle('is-lit', calmo || li.getBoundingClientRect().top < meio);
      });
    };
    window.addEventListener('scroll', function () { if (!agendado) { agendado = true; requestAnimationFrame(atualizarPassos); } }, { passive: true });
    window.addEventListener('resize', atualizarPassos);
    atualizarPassos();
  }

  // Telas dos projetos: altura da janela para o deslocamento e rolagem automática no celular.
  var trabalhos = document.querySelectorAll('.work');
  function medirTelas() {
    Array.prototype.forEach.call(trabalhos, function (w) {
      var t = w.querySelector('.work-screen');
      w.style.setProperty('--tela', t.clientHeight + 'px');
    });
  }
  window.addEventListener('resize', medirTelas);
  window.addEventListener('load', medirTelas);
  medirTelas();
  if (!ponteiroFino && !calmo && 'IntersectionObserver' in window) {
    var ioTela = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { e.target.classList.toggle('is-panning', e.isIntersecting); });
    }, { threshold: .7 });
    Array.prototype.forEach.call(trabalhos, function (w) { ioTela.observe(w); });
  }
})();
