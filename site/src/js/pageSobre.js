/**
 * Memoriarte — Quem somos (sobre.html)
 */

import '../css/style.css';
import { initAnimations } from './animations.js';
import {
  initScrollProgress,
  initStickyHeader,
  initMobileNav,
  initActiveNav,
  initReveal
} from './core.js';
import { initAvaliacoes } from './avaliacoes.js';
import { initFaq } from './faq.js';
import {
  updateCartBadge,
  bindCartTriggers,
  updateHeaderWhatsAppLinks
} from './produtos.js';

initScrollProgress();
initStickyHeader();
initMobileNav();
initActiveNav();

updateCartBadge();
bindCartTriggers();
updateHeaderWhatsAppLinks();

initAvaliacoes();
initFaq();

requestAnimationFrame(() => initReveal());
initAnimations();
