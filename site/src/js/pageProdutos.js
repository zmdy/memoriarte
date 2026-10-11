/**
 * Memoriarte — Produtos (produtos.html)
 */

import '../css/style.css';
import { initAnimations } from './animations.js';
import { initFaq } from './faq.js';
import {
  initScrollProgress,
  initStickyHeader,
  initMobileNav,
  initActiveNav,
  initReveal
} from './core.js';
import {
  renderProdutos,
  updateCartBadge,
  bindCartTriggers,
  updateHeaderWhatsAppLinks
} from './produtos.js';

initScrollProgress();
initStickyHeader();
initMobileNav();
initActiveNav();
initFaq();

updateCartBadge();
bindCartTriggers();
updateHeaderWhatsAppLinks();

// Renderiza/hidrata todos os produtos
renderProdutos('#produtos-grid');

// Filtros dinâmicos por categoria com re-renderização via JS
const filterBtns = document.querySelectorAll('.filter-btn');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const cat = btn.dataset.cat;
    renderProdutos('#produtos-grid', {
      categoria: cat,
      forceReRender: true
    });

    requestAnimationFrame(() => initReveal());
  });
});

requestAnimationFrame(() => initReveal());
initAnimations();
