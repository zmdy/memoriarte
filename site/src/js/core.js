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
  const trigger = document.getElementById('btn-mobile-menu') || document.querySelector('.nav-toggle') || document.querySelector('.menu-trigger');
  const navList = document.querySelector('nav ul') || document.querySelector('.nav-menu');
  if (!trigger || !navList) return;

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navList.classList.toggle('open');
    trigger.setAttribute('aria-expanded', isOpen);

    const icon = trigger.querySelector('i');
    if (icon) {
      if (isOpen) {
        icon.classList.remove('fa-bars');
        icon.classList.add('fa-xmark');
      } else {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
      }
    }
  });

  // Fechar ao clicar fora
  document.addEventListener('click', (e) => {
    if (!navList.contains(e.target) && !trigger.contains(e.target)) {
      navList.classList.remove('open');
      const icon = trigger.querySelector('i');
      if (icon) {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
      }
    }
  });
}

// ─── Link Ativo na Navegação (Suporte a URLs Amigáveis) ────────────────────────
export function initActiveNav() {
  const links = document.querySelectorAll('nav ul li a, .nav-menu li a');
  const pathname = window.location.pathname.replace(/\/$/, '');
  // /blog/<slug> mantém o item "Blog" ativo
  const page = /\/blog\/[^/]+$/.test(pathname) ? 'blog' : (pathname.split('/').pop() || '');

  links.forEach(link => {
    const href = (link.getAttribute('href') || '').replace(/\/$/, '').replace('.html', '');
    const cleanHref = href.split('/').pop();

    if (cleanHref === page || (page === '' && (cleanHref === '.' || cleanHref === ''))) {
      link.classList.add('active');
    }
  });
}

// ─── Animação de Entrada dos Elementos (Reveal) ────────────────────────────────
export function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('visible'), i * 50);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  els.forEach(el => observer.observe(el));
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
