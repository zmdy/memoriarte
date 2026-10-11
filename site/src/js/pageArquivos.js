/**
 * Memoriarte — Arquivos gratuitos (arquivos.html)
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
import { initArquivosArchive } from './arquivos.js';
import {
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

initArquivosArchive();

requestAnimationFrame(() => initReveal());
initAnimations();
