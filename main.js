(function () {
  'use strict';

  /* Portfólio: rolagem nativa (sem interceptar a roda), hero com mola curta,
     espinha da trajetória, cenas dos projetos que tocam ao aparecer,
     revelação dos blocos, cursor, carrossel da stack, contato e menu. */

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino = matchMedia('(pointer:fine)').matches;

  var stack = document.getElementById('stack');
  var spine = document.getElementById('spine');
  var projs = [].slice.call(document.querySelectorAll('.proj'));

  /* Comprimento real de cada traço que se desenha. Medir é obrigatório: chutar
     o valor no CSS deixava a onda de áudio e a moldura do card partidas ao
     meio, porque o comprimento de uma curva é bem maior que o do seu vão. */
  document.querySelectorAll('[data-draw]').forEach(function (el) {
    var L = 100;
    try { if (el.getTotalLength) L = el.getTotalLength(); } catch (e) { /* mantém 100 */ }
    if (L > 0) el.style.setProperty('--len', L.toFixed(1));
  });

  /* A abertura da marca fica em assets/marca/abertura.js (igual à da loja). */

  function limita(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ── âncoras: rolagem suave nativa descontando a barra fixa ─────────── */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var href = a.getAttribute('href');
      if (!href || href === '#') return;
      var destino = document.querySelector(href);
      if (!destino) return;
      ev.preventDefault();
      var header = document.querySelector('header');
      var offset = (header ? header.offsetHeight : 56) - 6;
      var y = href === '#topo' ? 0 : Math.max(0, scrollY + destino.getBoundingClientRect().top - offset);
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ── hero: a pilha abre conforme a página desce (mola curta) ─────────── */
  var secHero = document.getElementById('scene');
  if (stack && secHero) {
    var pAlvo = 0, pAtual = 0, rafHero = 0;
    var alvoHero = function () {
      var r = secHero.getBoundingClientRect();
      var curso = r.height - innerHeight;
      return limita(curso > 0 ? -r.top / curso : 0);
    };
    var quadroHero = function () {
      rafHero = 0;
      pAlvo = alvoHero();
      pAtual += (pAlvo - pAtual) * (reduce ? 1 : 0.16);
      if (Math.abs(pAlvo - pAtual) < 0.0005) pAtual = pAlvo;
      else rafHero = requestAnimationFrame(quadroHero);
      stack.style.setProperty('--p', pAtual.toFixed(4));
    };
    var acordaHero = function () { if (!rafHero) rafHero = requestAnimationFrame(quadroHero); };
    addEventListener('scroll', acordaHero, { passive: true });
    addEventListener('resize', acordaHero, { passive: true });
    pAtual = alvoHero(); quadroHero();
  }

  /* ── espinha da trajetória: lê scrollY direto no evento de scroll ────── */
  var trilho = document.getElementById('track');
  var espTop = 0, espH = 1;
  function medeEspinha() {
    if (!trilho) return;
    var r = trilho.getBoundingClientRect();
    espTop = r.top + window.scrollY;
    espH = r.height || 1;
  }
  function atualizaEspinha() {
    if (!spine) return;
    spine.style.setProperty('--draw',
      limita((window.scrollY + innerHeight * 0.62 - espTop) / espH).toFixed(4));
  }
  medeEspinha(); atualizaEspinha();
  addEventListener('scroll', atualizaEspinha, { passive: true });
  addEventListener('resize', function () { medeEspinha(); atualizaEspinha(); });
  addEventListener('load', function () { medeEspinha(); atualizaEspinha(); });

  /* ── cenas dos projetos ───────────────────────────────────────────────
     Cada .cena toca sozinha (--q de 0 a 1) quando metade dela aparece na
     tela. A régua embaixo tem um botão por ato, que leva a cena até o fim
     daquele ato, e "Ver de novo" recomeça. Os limites dos atos batem com os
     de scenes.css (--de/--ate de .ato). */
  var FIM_ATO = [0.30, 0.50, 0.72, 1];
  var DURACAO = 6400; // ms para a cena inteira

  function atoDe(q) { return q <= 0.30 ? 0 : q <= 0.50 ? 1 : q <= 0.72 ? 2 : 3; }
  function suave(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  [].slice.call(document.querySelectorAll('.cena')).forEach(function (fig) {
    var nomes = (fig.getAttribute('data-atos') || '').split('|').filter(Boolean);
    var regua = document.createElement('div');
    regua.className = 'atos';
    var botoes = nomes.map(function (nome, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ato';
      b.setAttribute('aria-label', 'Mostrar a etapa ' + (i + 1) + ': ' + nome);
      var t = document.createElement('span');
      t.textContent = nome;
      b.appendChild(t);
      regua.appendChild(b);
      return b;
    });
    var rever = document.createElement('button');
    rever.type = 'button';
    rever.className = 'rever';
    rever.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg><span>Ver de novo</span>';
    rever.setAttribute('aria-label', 'Ver a animação de novo');
    regua.appendChild(rever);
    fig.appendChild(regua);

    var q = 0, raf = 0, ultimoAto = -1;
    function escreve(v) {
      q = v;
      fig.style.setProperty('--q', v.toFixed(4));
      var ato = atoDe(v);
      if (ato !== ultimoAto) {
        ultimoAto = ato;
        botoes.forEach(function (b, i) { b.classList.toggle('atual', i === ato); });
      }
    }
    function toca(de, ate) {
      cancelAnimationFrame(raf);
      if (reduce) { escreve(ate); return; }
      var dur = Math.max(450, Math.abs(ate - de) * DURACAO), t0 = performance.now();
      fig.classList.add('tocando');
      (function passo(t) {
        var k = limita((t - t0) / dur);
        escreve(de + (ate - de) * suave(k));
        if (k < 1) raf = requestAnimationFrame(passo);
        else fig.classList.remove('tocando');
      })(t0);
    }

    botoes.forEach(function (b, i) {
      b.addEventListener('click', function () {
        var inicio = i === 0 ? 0 : FIM_ATO[i - 1];
        toca(q > inicio && q < FIM_ATO[i] ? q : inicio, FIM_ATO[i]);
      });
    });
    rever.addEventListener('click', function () { toca(0, 1); });

    if (reduce || !('IntersectionObserver' in window)) { escreve(1); return; }
    escreve(0);
    var obs = new IntersectionObserver(function (itens) {
      if (!itens[0].isIntersecting) return;
      obs.disconnect();
      setTimeout(function () { toca(0, 1); }, 180);
    }, { threshold: 0.5 });
    obs.observe(fig);
  });
  /* Os blocos de texto entram suavemente na ordem natural de rolagem. */
  var aoEntrar = new IntersectionObserver(function (itens) {
    itens.forEach(function (i) {
      if (i.isIntersecting) { i.target.classList.add('in'); aoEntrar.unobserve(i.target); }
    });
  }, { rootMargin: '0px 0px 40px 0px' });
  document.querySelectorAll('.rise').forEach(function (el) { aoEntrar.observe(el); });

  /* Garantia de segurança para mobile: revela elementos visíveis no scroll sem atrasos ou falhas */
  function revelaVisiveis() {
    document.querySelectorAll('.rise:not(.in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < (window.innerHeight || document.documentElement.clientHeight) + 60) {
        el.classList.add('in');
      }
    });
  }
  var revelaAgendado = false;
  function agendaRevela() {
    if (revelaAgendado) return;
    revelaAgendado = true;
    requestAnimationFrame(function () { revelaAgendado = false; revelaVisiveis(); });
  }
  addEventListener('scroll', agendaRevela, { passive: true });
  addEventListener('touchmove', agendaRevela, { passive: true });
  addEventListener('resize', agendaRevela, { passive: true });
  setTimeout(revelaVisiveis, 400);

  /* Os nós da espinha acendem junto com o projeto a que pertencem. */
  var aoEntrarProj = new IntersectionObserver(function (itens) {
    itens.forEach(function (i) { i.target.classList.toggle('lit', i.isIntersecting); });
  }, { rootMargin: '0px 0px -15% 0px' });
  projs.forEach(function (p) { aoEntrarProj.observe(p); });

  /* ── parallax do hero ─────────────────────────────────────────────────
     Única coisa ainda ligada ao ponteiro; desligada com movimento reduzido. */
  if (stack && fino && !reduce) {
    addEventListener('pointermove', function (e) {
      stack.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
      stack.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }

  /* ── cursor ───────────────────────────────────────────────────────────
     O ponto acompanha exato e o anel chega logo atrás, pelo transition.
     Cresce sobre qualquer coisa clicável ou sobre as cenas. */
  (function cursor() {
    var el = document.getElementById('cursor');
    /* Sem trava de movimento reduzido: um cursor é affordance de ponteiro,
       não movimento autônomo. Sob essa preferência ele só perde o atraso. */
    if (!el || !fino) { if (el) el.remove(); return; }
    document.body.classList.add('sem-cursor');
    var alvo = 'a,button,[role="button"],.scn,.gym figure,.stage,.stack-card,.stack-tab,.carousel-btn';

    /* A posição vai por variável, não por transform inline: inline venceria a
       regra do estado de clique e o encolhimento nunca apareceria. */
    addEventListener('pointermove', function (e) {
      if (!el.classList.contains('ativo')) el.classList.add('ativo');
      el.style.setProperty('--x', e.clientX + 'px');
      el.style.setProperty('--y', e.clientY + 'px');
      var perto = !!(e.target.closest && e.target.closest(alvo));
      if (perto !== el.classList.contains('perto')) el.classList.toggle('perto', perto);
    }, { passive: true });

    addEventListener('pointerdown', function () { el.classList.add('clique'); }, { passive: true });
    addEventListener('pointerup', function () { el.classList.remove('clique'); }, { passive: true });
    addEventListener('pointerleave', function () { el.classList.remove('ativo'); }, { passive: true });
  })();

  /* ── carrossel da stack tecnológica ─────────────────────────────────────
     Gerencia navegação por botões, pontos indicadores, arrasto com o mouse/touch,
     filtro por categorias e rotação automática com pausa no hover. */
  (function initStackCarousel() {
    var track = document.getElementById('stack-carousel-track');
    var btnPrev = document.getElementById('stack-prev');
    var btnNext = document.getElementById('stack-next');
    var dotsContainer = document.getElementById('stack-dots');
    var tabsContainer = document.getElementById('stack-tabs');
    if (!track) return;

    var allCards = [].slice.call(track.querySelectorAll('.stack-card'));
    var activeCards = allCards;
    var currentIndex = 0;
    var autoPlayTimer = null;

    // Efeito 3D Tilt nos cards ao passar o mouse
    if (fino && !reduce) {
      allCards.forEach(function(card) {
        card.addEventListener('mousemove', function(e) {
          var rect = card.getBoundingClientRect();
          var x = e.clientX - rect.left;
          var y = e.clientY - rect.top;
          var rx = ((y / rect.height) - 0.5) * -10;
          var ry = ((x / rect.width) - 0.5) * 10;
          card.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-5px)';
        });
        card.addEventListener('mouseleave', function() {
          card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
      });
    }

    function getVisibleCount() {
      var w = window.innerWidth;
      if (w < 580) return 1;
      if (w < 860) return 2;
      return 3;
    }

    function getMaxIndex() {
      var visible = getVisibleCount();
      return Math.max(0, activeCards.length - visible);
    }

    function renderDots() {
      if (!dotsContainer) return;
      dotsContainer.innerHTML = '';
      var max = getMaxIndex();
      if (max <= 0) return;

      for (var i = 0; i <= max; i++) {
        (function(index) {
          var dot = document.createElement('span');
          dot.className = 'stack-dot' + (index === currentIndex ? ' active' : '');
          dot.setAttribute('role', 'button');
          dot.setAttribute('tabindex', '0');
          dot.setAttribute('aria-label', 'Ir para o grupo ' + (index + 1));
          dot.addEventListener('click', function() {
            goTo(index);
          });
          dot.addEventListener('keydown', function(ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); goTo(index); }
          });
          dotsContainer.appendChild(dot);
        })(i);
      }
    }

    function update() {
      var max = getMaxIndex();
      if (currentIndex > max) currentIndex = max;
      if (currentIndex < 0) currentIndex = 0;

      if (activeCards.length > 0) {
        var cardWidth = activeCards[0].offsetWidth;
        var gap = 16;
        var moveX = currentIndex * (cardWidth + gap);
        track.style.transform = 'translateX(-' + moveX + 'px)';
      } else {
        track.style.transform = 'translateX(0)';
      }

      var dots = dotsContainer ? [].slice.call(dotsContainer.querySelectorAll('.stack-dot')) : [];
      dots.forEach(function(dot, i) {
        dot.classList.toggle('active', i === currentIndex);
      });

      if (btnPrev) btnPrev.style.opacity = currentIndex === 0 ? '0.4' : '1';
      if (btnNext) btnNext.style.opacity = currentIndex === max ? '0.4' : '1';
    }

    function goTo(index) {
      currentIndex = index;
      update();
    }

    function next() {
      var max = getMaxIndex();
      if (currentIndex >= max) {
        currentIndex = 0;
      } else {
        currentIndex++;
      }
      update();
    }

    function prev() {
      var max = getMaxIndex();
      if (currentIndex <= 0) {
        currentIndex = max;
      } else {
        currentIndex--;
      }
      update();
    }

    if (btnNext) btnNext.addEventListener('click', function() { next(); resetAutoPlay(); });
    if (btnPrev) btnPrev.addEventListener('click', function() { prev(); resetAutoPlay(); });

    // Filtro por categorias
    if (tabsContainer) {
      tabsContainer.addEventListener('click', function(e) {
        var tab = e.target.closest('.stack-tab');
        if (!tab) return;
        var cat = tab.getAttribute('data-cat');

        tabsContainer.querySelectorAll('.stack-tab').forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');

        activeCards = [];
        allCards.forEach(function(card) {
          var cardCats = card.getAttribute('data-cat') || '';
          if (cat === 'all' || cardCats.indexOf(cat) !== -1) {
            card.style.display = '';
            card.style.opacity = '1';
            card.style.transform = 'none';
            activeCards.push(card);
          } else {
            card.style.display = 'none';
          }
        });

        currentIndex = 0;
        renderDots();
        update();
        resetAutoPlay();
      });
    }

    // Suporte a arrasto (drag / swipe)
    var isDragging = false, startX = 0;

    track.addEventListener('mousedown', function(e) {
      isDragging = true;
      startX = e.clientX;
      track.style.transition = 'none';
      stopAutoPlay();
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      track.style.transition = 'transform 0.5s cubic-bezier(.2,.7,.3,1)';
      var endX = (e.changedTouches ? e.changedTouches[0].clientX : e.clientX);
      var diff = endX - startX;
      if (diff < -40) next();
      else if (diff > 40) prev();
      else update();
      startAutoPlay();
    }

    track.addEventListener('mouseup', endDrag);
    track.addEventListener('mouseleave', function(e) { if (isDragging) endDrag(e); });

    track.addEventListener('touchstart', function(e) {
      isDragging = true;
      startX = e.touches[0].clientX;
      stopAutoPlay();
    }, { passive: true });

    track.addEventListener('touchend', endDrag, { passive: true });

    // Auto Play
    function startAutoPlay() {
      if (reduce) return;
      stopAutoPlay();
      autoPlayTimer = setInterval(next, 4500);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) clearInterval(autoPlayTimer);
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    if (track.parentElement) {
      track.parentElement.addEventListener('mouseenter', stopAutoPlay);
      track.parentElement.addEventListener('mouseleave', startAutoPlay);
    }

    window.addEventListener('resize', function() {
      renderDots();
      update();
    });

    renderDots();
    update();
    startAutoPlay();
  })();

  /* ── contato estilo Awwwards: magnetic buttons & copy toast ─────────── */
  (function initAwwwardsContact() {
    var toast = document.getElementById('toast-copy');
    var toastTimer = null;

    function showToast(msg) {
      if (!toast) return;
      if (msg) toast.textContent = msg;
      toast.classList.add('active');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function() {
        toast.classList.remove('active');
      }, 2800);
    }

    // Copiar e-mail ao clicar nos links de e-mail
    ['hero-copy-email', 'link-copy-email'].forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', function(e) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          e.preventDefault();
          navigator.clipboard.writeText('morgantaria965@gmail.com')
            .then(function() { showToast('✓ E-mail copiado para a área de transferência!'); })
            .catch(function() { window.location.href = 'mailto:morgantaria965@gmail.com'; });
        }
      });
    });

    // Magnetic Button Effect para links de contato
    if (fino && !reduce) {
      var magneticLinks = document.querySelectorAll('.aww-link, .hero-email-link');
      magneticLinks.forEach(function(el) {
        el.addEventListener('mousemove', function(e) {
          var r = el.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          el.style.transform = 'translate(' + (dx * 0.18).toFixed(1) + 'px, ' + (dy * 0.18).toFixed(1) + 'px)';
        });
        el.addEventListener('mouseleave', function() {
          el.style.transform = 'translate(0px, 0px)';
        });
      });
    }
  })();

  /* ── Menu Suspenso Mobile ────────────────────────────────────────────── */
  (function initMobileMenu() {
    var toggleBtn = document.getElementById('menu-toggle');
    var menuOverlay = document.getElementById('mobile-menu');
    if (!toggleBtn || !menuOverlay) return;

    var fundo = [document.querySelector('main'), document.querySelector('footer')];
    function trapFocus(e) {
      if (e.key !== 'Tab') return;
      var f = menuOverlay.querySelectorAll('a[href], button');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function openMenu() {
      menuOverlay.classList.add('active');
      toggleBtn.classList.add('active');
      toggleBtn.setAttribute('aria-expanded', 'true');
      menuOverlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('menu-aberto');
      fundo.forEach(function (el) { if (el) el.setAttribute('aria-hidden', 'true'); });
      menuOverlay.addEventListener('keydown', trapFocus);
      var primeiro = menuOverlay.querySelector('a[href], button');
      if (primeiro) primeiro.focus();
    }

    function closeMenu() {
      menuOverlay.classList.remove('active');
      toggleBtn.classList.remove('active');
      toggleBtn.setAttribute('aria-expanded', 'false');
      menuOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('menu-aberto');
      fundo.forEach(function (el) { if (el) el.removeAttribute('aria-hidden'); });
      menuOverlay.removeEventListener('keydown', trapFocus);
      toggleBtn.focus();
    }

    function toggleMenu() {
      var isOpen = menuOverlay.classList.contains('active');
      if (isOpen) closeMenu();
      else openMenu();
    }

    toggleBtn.addEventListener('click', toggleMenu);

    // Fechar menu ao clicar em qualquer link
    menuOverlay.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', closeMenu);
    });

    // Fechar no ESC
    addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && menuOverlay.classList.contains('active')) {
        closeMenu();
      }
    });
  })();
})();



