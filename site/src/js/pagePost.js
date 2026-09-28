/**
 * Memoriarte — Single Post (post.html)
 */

import '../css/style.css';
import {
  initScrollProgress,
  initStickyHeader,
  initMobileNav,
  initActiveNav,
  initReveal
} from './core.js';
import { renderSinglePost, renderPosts, postsData } from './blog.js';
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

// Identifica slug da URL (ex: post?slug=como-criar-album-de-fotos-personalizado)
const params = new URLSearchParams(window.location.search);
const slug = params.get('slug') || postsData[0]?.slug;

renderSinglePost(slug);

// Renderiza posts relacionados
renderPosts('#related-posts', { limite: 3 });

requestAnimationFrame(() => initReveal());
