/**
 * Memoriarte — Core / Common JS
 * Barra de progresso, Sticky Header com FontAwesome, Menu Mobile e Animações
 */

// ─── Barra de Progresso no Topo do Header ──────────────────────────────────────
export function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;

  const update = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = `${Math.min(pct, 100)}%`;
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

// ─── Header Sticky Fixo (Idêntico ao home1.html) ────────────────────────────────
export function initStickyHeader() {
  const header = document.getElementById('main-header') || document.querySelector('.site-header');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// ─── Menu Mobile com Ícone FontAwesome ─────────────────────────────────────────
export function initMobileNav() {
  const trigger = document.getElementById('btn-mobile-menu');
  const nav = document.getElementById('main-nav');
  const overlay = document.getElementById('nav-overlay');
  const closeBtn = document.getElementById('btn-close-menu');
  if (!trigger || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    overlay?.classList.toggle('open', open);
    document.body.classList.toggle('nav-locked', open);
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) closeBtn?.focus();
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!nav.classList.contains('open'));
  });

  closeBtn?.addEventListener('click', () => { setOpen(false); trigger.focus(); });
  overlay?.addEventListener('click', () => setOpen(false));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      trigger.focus();
    }
  });

  // Voltou para a largura de desktop: garante o menu fechado e a rolagem liberada
  window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}

// ─── Link Ativo na Navegação (Suporte a URLs Amigáveis) ────────────────────────
export function initActiveNav() {
  const links = document.querySelectorAll('nav ul li a, .nav-menu li a');
  const pathname = window.location.pathname.replace(/\/$/, '');
  // /blog/<slug> e /arquivos/<slug> mantêm o item da seção ativo
  const secao = /\/(blog|arquivos)\/[^/]+$/.exec(pathname);
  const page = secao ? secao[1] : (pathname.split('/').pop() || '');

  links.forEach(link => {
    const href = (link.getAttribute('href') || '').replace(/\/$/, '').replace('.html', '');
    const cleanHref = href.split('/').pop();

    if (cleanHref === page || (page === '' && (cleanHref === '.' || cleanHref === ''))) {
      link.classList.add('active');
    }
  });
}

// ─── Animação de Entrada dos Elementos (Reveal) ────────────────────────────────
// As entradas animadas ficam com o Aurora (src/js/animations.js); aqui os .reveal
// apenas ficam visíveis (também é o fallback quando o JS de animação não carrega).
export function initReveal() {
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => el.classList.add('visible'));
}

// ─── Rotador de Palavras na Hero ───────────────────────────────────────────────
export function initWordRotator(selector, words, interval = 2400) {
  const el = document.querySelector(selector);
  if (!el || !words.length) return;

  let i = 0;
  el.textContent = words[0];

  setInterval(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => {
      i = (i + 1) % words.length;
      el.textContent = words[i];
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 280);
  }, interval);
}

// ─── Contadores de Estatísticas Animados ────────────────────────────────────────
export function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  counters.forEach(c => observer.observe(c));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.count);
  const duration = 1600;
  const start = performance.now();
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';

  const update = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(eased * target);
    el.textContent = prefix + value.toLocaleString('pt-BR') + suffix;
    if (progress < 1) requestAnimationFrame(update);
  };

  requestAnimationFrame(update);
}
