/**
 * Memoriarte — Página de postagem (/blog/<slug>)
 * O conteúdo do post é gerado no build a partir de post-template.html + blog/<slug>.md.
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

requestAnimationFrame(() => initReveal());
initAnimations();
