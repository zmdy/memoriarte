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
import { updateCartBadge } from './produtos.js';

initScrollProgress();
initStickyHeader();
initMobileNav();
initActiveNav();
updateCartBadge();

// Identifica slug da URL (ex: post.html?slug=como-criar-album-de-fotos-personalizado)
const params = new URLSearchParams(window.location.search);
const slug = params.get('slug') || postsData[0]?.slug;

renderSinglePost(slug);

// Renderiza posts relacionados (excluindo o atual se possível)
renderPosts('#related-posts', { limite: 3 });

requestAnimationFrame(() => initReveal());
