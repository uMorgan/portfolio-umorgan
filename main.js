(function () {
  'use strict';

  /* Duas camadas de suavização, cada uma resolvendo uma coisa:
       1. o motor de rolagem transforma os saltos de 233px da roda em
          movimento contínuo da página;
       2. a mola do progresso amortece o que sobra antes de virar animação.
     A referência só precisa da segunda porque conta com a rolagem suave
     nativa do navegador; nesta máquina ela está desligada pelo Windows. */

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

  /* Rolagem nativa. O antigo motor segurava a roda do mouse (preventDefault)
     e reduzia cada volta a 55%: a página parecia presa. O navegador faz melhor. */
  var rolagem = null;

  /* ── navegação suave por ancoras (funciona em todos os dispositivos) ─── */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var href = a.getAttribute('href');
      if (!href || href === '#') return;
      var destino = document.querySelector(href);
      if (!destino) return;

      ev.preventDefault();
      var header = document.querySelector('header');
      var offset = (header ? header.offsetHeight : 56) - 6;
      var targetY = href === '#topo' ? 0 : Math.max(0, scrollY + destino.getBoundingClientRect().top - offset);

      if (rolagem && rolagem.ativo()) {
        rolagem.scrollToY(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    });
  });

  /* ── mola do progresso ────────────────────────────────────────────────
     Segunda camada. O motor acima já entrega posições contínuas, mas o valor
     que alimenta as cenas ainda ganha um amortecimento leve: é o que tira o
     degrau residual e dá o acabamento. Mesmo princípio do useSpring do Framer
     Motion, que a referência usa por cima da rolagem nativa.

     O laço se auto-encerra quando tudo assenta e é religado pelo scroll.
     `raf` é zerado no topo de cada quadro, então nunca fica preso. */

  var molas = [];      // { el, prop, alvo, atual }
  var raf = 0;

  function novaMola(el, prop, k) {
    var m = { el: el, prop: prop, alvo: 0, atual: 0, k: k || PERSEGUE };
    molas.push(m);
    return m;
  }

  /* Mola curta: a cena acompanha a rolagem com um leve amortecimento.
     A antiga (0.045) ficava ~1,2s atrás da página e dava a sensação de travado. */
  var PERSEGUE = fino ? 0.14 : 0.16;
  var PARADO = 0.0005;

  function limita(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* Progresso de um trecho travado: 0 quando a trava encosta no topo,
     1 quando ela termina e a página volta a descer. */
  function progresso(el) {
    var r = el.getBoundingClientRect();
    var curso = r.height - innerHeight;
    return limita(curso > 0 ? -r.top / curso : 0);
  }

  var molaHero = stack ? novaMola(stack, '--p') : null;
  var molaEspinha = null; // a spine é atualizada direto no evento de scroll (sem mola, sem corrida de rAF)
  var molasCena = reduce ? [] : [].slice.call(document.querySelectorAll('[data-anim]')).map(function (el) {
    var m = novaMola(el, '--q');
    m.pin = el.closest('.pin');
    m.inner = el.closest('.pin-inner');
    /* Trilho dos atos: mostra que a cena anda com a rolagem e quanto falta. */
    var inner = el.closest('.pin-inner');
    if (inner) {
      var trilhoAtos = document.createElement('div');
      trilhoAtos.className = 'atos';
      trilhoAtos.setAttribute('aria-hidden', 'true');
      trilhoAtos.innerHTML = '<span class="atos-barras"><i></i><i></i><i></i><i></i></span><span class="atos-rotulo">ato <b>1</b> de 4</span>';
      inner.appendChild(trilhoAtos);
      m.atos = trilhoAtos;
      m.atoNum = trilhoAtos.querySelector('b');
      m.ato = 1;
    }
    return m;
  });

  var secHero = document.getElementById('scene');
  var trilho = document.getElementById('track');

  /* A spine lê o scroll direto (scrollY), não a posição na tela a cada frame.
     Medir o track por getBoundingClientRect todo quadro fazia o alvo oscilar
     (a ponta "crescia e encolhia aos trancos"); o topo/altura do track são
     medidos uma vez e recalculados só em resize/load. */
  var espTop = 0, espH = 1;
  function medeEspinha() {
    if (!trilho) return;
    var r = trilho.getBoundingClientRect();
    espTop = r.top + window.scrollY;
    espH = r.height || 1;
    /* offsets de scroll para a animação CSS dirigida por scroll() */
    var a = Math.max(0, espTop - innerHeight * 0.62);
    var b = espTop + espH - innerHeight * 0.62;
    document.documentElement.style.setProperty('--spineA', a.toFixed(0) + 'px');
    document.documentElement.style.setProperty('--spineB', b.toFixed(0) + 'px');
  }
  /* A spine é desenhada direto no evento de scroll, lendo o scrollY já comitado
     pelo navegador. Fica fora do loop de molas (rAF) de propósito: antes, o loop
     das molas e o motor de rolagem eram dois rAF independentes e a spine lia a
     posição num instante inconsistente, dando picos de um frame (a ponta
     "crescia e encolhia aos trancos"). No scroll o valor é sempre coerente. */
  function atualizaEspinha() {
    if (!spine) return;
    spine.style.setProperty('--draw',
      limita((window.scrollY + innerHeight * 0.62 - espTop) / espH).toFixed(4));
  }
  medeEspinha(); atualizaEspinha();
  addEventListener('scroll', atualizaEspinha, { passive: true });
  addEventListener('load', function () { medeEspinha(); atualizaEspinha(); });
  setTimeout(function () { medeEspinha(); atualizaEspinha(); }, 600);
  setTimeout(function () { medeEspinha(); atualizaEspinha(); }, 1800);

  /* Cenas travadas: o progresso começa quando a trava entra pela parte de
     baixo da tela (80% da altura) e termina quando o curso acaba e a cena
     solta. Assim ela já vem montando ao aparecer, nunca vazia. A altura da
     trava e o ponto onde ela gruda são medidos fora do quadro (resize/load). */
  function medeCenas() {
    molasCena.forEach(function (m) {
      if (!m.inner) return;
      m.topo = parseFloat(getComputedStyle(m.inner).top) || 0;
      m.altInner = m.inner.offsetHeight;
    });
  }
  function progressoCena(m) {
    var r = m.pin.getBoundingClientRect();
    var curso = r.height - m.altInner;
    if (curso <= 0) return 0;
    var inicio = innerHeight * 0.8;
    var fim = m.topo - curso;
    return limita((inicio - r.top) / (inicio - fim));
  }

  function mede() {
    if (molaHero && secHero) molaHero.alvo = progresso(secHero);
    molasCena.forEach(function (m) {
      m.alvo = m.pin && m.inner ? progressoCena(m) : 0;
    });
  }

  function quadro() {
    raf = 0;
    mede();
    var assentou = true;
    for (var i = 0; i < molas.length; i++) {
      var m = molas[i];
      m.atual += (m.alvo - m.atual) * (m.k || PERSEGUE);
      if (Math.abs(m.alvo - m.atual) > PARADO) assentou = false;
      else m.atual = m.alvo;
      m.el.style.setProperty(m.prop, m.atual.toFixed(4));
      if (m.atos) {
        m.atos.style.setProperty('--q', m.atual.toFixed(4));
        var ato = Math.min(4, 1 + Math.floor(m.atual * 4));
        if (ato !== m.ato) { m.ato = ato; m.atoNum.textContent = ato; }
      }
    }
    if (!assentou) raf = requestAnimationFrame(quadro);
  }

  function acorda() { if (!raf) raf = requestAnimationFrame(quadro); }

  addEventListener('scroll', acorda, { passive: true });
  addEventListener('touchmove', acorda, { passive: true });
  addEventListener('resize', function () { medeEspinha(); atualizaEspinha(); medeCenas(); acorda(); });
  addEventListener('load', function () { medeCenas(); acorda(); });
  setTimeout(function () { medeCenas(); acorda(); }, 900);
  medeCenas();
  mede();
  molas.forEach(function (m) {
    m.atual = m.alvo; m.el.style.setProperty(m.prop, m.atual.toFixed(4));
    if (m.atos) m.atos.style.setProperty('--q', m.atual.toFixed(4));
  });
  acorda();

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



