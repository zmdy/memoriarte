/**
 * Memoriarte — Blog (blog.html)
 */

import '../css/style.css';
import {
  initScrollProgress,
  initStickyHeader,
  initMobileNav,
  initActiveNav,
  initReveal
} from './core.js';
import { renderPosts } from './blog.js';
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

renderPosts('#blog-grid');

requestAnimationFrame(() => initReveal());
