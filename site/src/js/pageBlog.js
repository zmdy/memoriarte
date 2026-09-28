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
import { updateCartBadge } from './produtos.js';

initScrollProgress();
initStickyHeader();
initMobileNav();
initActiveNav();
updateCartBadge();

renderPosts('#blog-grid');

requestAnimationFrame(() => initReveal());
