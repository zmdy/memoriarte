/**
 * Memoriarte — Página de produto (/produtos/<slug>)
 * O HTML vem do build (produto-template.html + src/data/produtos.json); aqui ligamos a compra.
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
  bindProdutoCompra,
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

const compra = document.querySelector('.produto-compra');
if (compra) bindProdutoCompra(compra, compra.dataset.produtoId);

requestAnimationFrame(() => initReveal());
initAnimations();
