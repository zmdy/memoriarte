/**
 * Memoriarte — Animações (Aurora, MIT: https://github.com/zmdy/aurora)
 *
 * - Hero da home: Animated Headline "blur" (palavra rotativa em Fraunces; texto ao redor em Outfit).
 * - Títulos: Text "blur-reveal" (palavra a palavra, desfoque → nítido).
 * - Textos de apoio (subtítulos e descrições): Text "clip-wrap" (palavras sobem de uma máscara).
 * - Seções: Animate Children (fade + subida suave, em sequência) em cada bloco e card.
 *
 * Os módulos de texto quebram o conteúdo em <span>s; depois que a animação termina o markup
 * original é restaurado, então o HTML final (SEO e leitores de tela) fica intacto.
 */

import './aurora-config.js';
import '../vendor/aurora/aurora.core.min.js';
import '../vendor/aurora/aurora.text.min.js';
import '../vendor/aurora/aurora.children.min.js';
import '../vendor/aurora/aurora.headline.min.js';
import '../vendor/aurora/aurora.counter.min.js';
import '../vendor/aurora/animated-headline.js';
import '../vendor/aurora/animated-headline.css';

const TITLE_SEL = '.section-title, .post-hero-title';
const LEAD_SEL = '.section-subtitle, .hero-desc, .post-hero-subtitle';
const TEXT_SEL = `${TITLE_SEL}, ${LEAD_SEL}, .hero-title`;
const GRID_SEL = '.products-grid, .blog-grid, .related-grid, .highlights-grid, .stats-grid, .blog-featured, .blog-featured-side, .footer-grid';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const palavras = el => el.textContent.trim().split(/\s+/).filter(Boolean).length;

// ─── Hero: Animated Headline (blur) ────────────────────────────────────────────
function initHeroHeadline() {
  document.querySelectorAll('[data-headline-phrases]').forEach(el => {
    window.Aurora.headline(el, {
      effect: 'roll',
      hold: 3500,          // tempo com a frase parada (ms)
      transition: 600,     // duração da troca de uma frase para a outra (ms); 0 = ritmo padrão do efeito
      beforeText: el.dataset.headlineBefore || '',
      afterText: el.dataset.headlineAfter || '',
      phrases: el.dataset.headlinePhrases
    });
  });
}

// ─── Textos: blur-reveal (títulos) e clip-wrap (apoio) ─────────────────────────
/**
 * O módulo de texto "achata" o conteúdo do elemento (perderia o itálico Fraunces dos
 * <span class="accent-text">). Por isso cada trecho do título é animado separadamente:
 * nós de texto ganham um <span> próprio e os spans existentes são usados como estão.
 */
function segmentos(el, ignorar) {
  const criados = [];
  const alvos = [];
  Array.from(el.childNodes).forEach(no => {
    if (no.nodeType === Node.TEXT_NODE && no.textContent.trim()) {
      const [, ini, miolo, fim] = no.textContent.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const span = document.createElement('span');
      span.textContent = miolo;
      const frag = document.createDocumentFragment();
      if (ini) frag.append(ini);
      frag.append(span);
      if (fim) frag.append(fim);
      el.replaceChild(frag, no);
      criados.push(span);
      alvos.push(span);
    } else if (no.nodeType === Node.ELEMENT_NODE && no.tagName !== 'BR') {
      alvos.push(no);
      // `ignorar` fica na ordem do texto, mas não passa pelo módulo de texto
      if (ignorar && no.matches(ignorar)) no.dataset.animIgnorar = '1';
    }
  });
  return { alvos, criados };
}

function animarTexto(el, perfil) {
  let rodou = false;

  const executar = () => {
    if (rodou) return;
    rodou = true;

    const { alvos, criados } = segmentos(el, perfil.ignorar);
    const instancias = [];
    let antes = 0;
    try {
      alvos.forEach(alvo => {
        if (alvo.dataset.animIgnorar) {
          delete alvo.dataset.animIgnorar;
          perfil.aoIgnorado?.(alvo, (perfil.opcoes.delay || 0) + antes * perfil.opcoes.stagger);
          antes += 1;
          return;
        }
        instancias.push(window.Aurora.text(alvo, {
          ...perfil.opcoes,
          split: 'words',
          trigger: 'load',
          delay: (perfil.opcoes.delay || 0) + antes * perfil.opcoes.stagger
        }));
        antes += palavras(alvo);
      });
    } catch (erro) {
      console.warn('[animations] texto sem animação:', erro);
    }
    el.style.opacity = '';

    // Restaura o markup original depois de terminar.
    const total = perfil.opcoes.duration + (perfil.opcoes.delay || 0) + antes * perfil.opcoes.stagger + 400;
    setTimeout(() => {
      instancias.forEach(i => { try { i.destroy(); } catch { /* já restaurado */ } });
      criados.forEach(span => span.replaceWith(...span.childNodes));
      el.normalize();
    }, total);
  };

  // Hero: entra assim que a página carrega. Demais textos: ao rolar até eles.
  if (perfil.imediato) {
    executar();
    return;
  }

  el.style.opacity = '0';
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    observer.disconnect();
    executar();
  }, { threshold: 0.2, rootMargin: '0px 0px -30px 0px' });

  observer.observe(el);
}

const PERFIL_TITULO = { opcoes: { effect: 'blur-reveal', duration: 900, stagger: 70 } };
const PERFIL_APOIO = { opcoes: { effect: 'clip-wrap', direction: 'down', duration: 700, stagger: 22, delay: 150 } };

/**
 * <h1> da hero inteiro com a entrada Text "scale-in" (só na entrada). O texto fixo passa pelo módulo
 * de texto; a frase rotativa (Animated Headline) não pode ser reescrita por ele, então recebe a mesma
 * entrada (escala 0.2 → 1 com leve ultrapassagem) via Web Animations API, na mesma cadência.
 */
const PERFIL_HERO = {
  imediato: true,
  ignorar: '.hero-headline',
  opcoes: { effect: 'scale-in', duration: 900, stagger: 90, delay: 100 },
  aoIgnorado(frase, delay) {
    frase.style.display = 'inline-block';
    frase.animate(
      [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 900, delay, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'backwards' }
    );
    setTimeout(() => { frase.style.display = ''; }, 900 + delay + 100);
  }
};

function initTituloHero() {
  const h1 = document.querySelector('.hero-title');
  if (h1) animarTexto(h1, PERFIL_HERO);
}

function initTextos() {
  initTituloHero();
  document.querySelectorAll(TITLE_SEL).forEach(el => animarTexto(el, PERFIL_TITULO));
  document.querySelectorAll(LEAD_SEL).forEach(el => animarTexto(el, PERFIL_APOIO));
}

// ─── Seções: Animate Children ──────────────────────────────────────────────────
/**
 * Anima os filhos diretos de `root`. Filhos que já têm animação de texto ficam de fora;
 * grades e blocos que contêm títulos animam os próprios filhos (cards em sequência).
 */
function animarFilhos(root, { stagger = 110, distance = 28 } = {}) {
  if (!root || root.dataset.animFilhos) return;
  root.dataset.animFilhos = '1';

  let temAlvo = false;
  Array.from(root.children).forEach(filho => {
    if (filho.matches(TEXT_SEL)) {
      filho.classList.add('aurora-skip');
    } else if (filho.matches(GRID_SEL)) {
      filho.classList.add('aurora-skip');
      animarFilhos(filho, { stagger: 120 });
    } else if (filho.querySelector(TEXT_SEL)) {
      filho.classList.add('aurora-skip');
      animarFilhos(filho, { stagger: 100 });
    } else {
      temAlvo = true;
    }
  });
  if (!temAlvo) return;

  window.Aurora.children(root, {
    animation: 'fade',
    direction: 'up',
    distance,
    duration: 800,
    stagger,
    selector: ':scope > :not(.aurora-skip)',
    threshold: 0.1,
    trigger: 'scroll'
  });
}

/** Polaroids da hero: uma de cada vez, com zoom (Animate Children). */
function animarPolaroids() {
  const visual = document.querySelector('.hero-visual');
  if (!visual) return;
  visual.classList.add('aurora-skip');
  window.Aurora.children(visual, {
    animation: 'zoom',
    direction: 'none',
    duration: 800,
    stagger: 350,
    delay: 300,
    selector: ':scope > .polaroid-card',
    threshold: 0.1,
    trigger: 'scroll'
  });
}

function initSecoes() {
  animarPolaroids();
  document.querySelectorAll('main > section').forEach(secao => {
    // Catálogo de produtos e bloco de compra não devem iniciar ocultos antes do scroll
    if (secao.matches('.products-section, .produto-section')) return;
    animarFilhos(secao.querySelector(':scope > .container') || secao);
  });
  document.querySelectorAll('.site-footer > .container').forEach(c => animarFilhos(c, { stagger: 90, distance: 20 }));
}

// ─── Contadores: Aurora Counter (progress) com "roll the digits" ───────────────
/**
 * Números das métricas da home. O HTML já traz o valor final (SEO e sem JS); aqui cada um vira
 * um contador que conta de 0 até o valor, girando os dígitos, quando entra na tela.
 * Atributos: data-counter-to, data-counter-prefix, data-counter-suffix, data-counter-decimals, data-counter-locale,
 * data-counter-roll="false" (contagem normal, sem girar os dígitos).
 */
function initContadores() {
  document.querySelectorAll('[data-counter-to]').forEach(el => {
    window.Aurora.counter(el, {
      kind: 'progress',
      from: 0,
      to: Number(el.dataset.counterTo),
      decimals: Number(el.dataset.counterDecimals || 0),
      prefix: el.dataset.counterPrefix || '',
      suffix: el.dataset.counterSuffix || '',
      locale: el.dataset.counterLocale || 'pt-BR',
      roll: el.dataset.counterRoll !== 'false', // "Roll the digits"; data-counter-roll="false" = contagem normal
      trigger: 'view',     // começa quando o número aparece na tela
      duration: 1800
    });
  });
}

export function initAnimations() {
  if (!window.Aurora) return;
  initHeroHeadline();
  if (prefersReducedMotion()) return;
  initContadores();
  initTextos();
  initSecoes();
}
