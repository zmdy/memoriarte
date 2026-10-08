/**
 * Memoriarte — Blog (blog.html)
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
import { initBlogArchive } from './blog.js';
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

initBlogArchive();

requestAnimationFrame(() => initReveal());
initAnimations();
