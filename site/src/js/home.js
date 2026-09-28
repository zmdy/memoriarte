/**
 * Memoriarte — Home (index.html)
 */

import '../css/style.css';
import {
  initScrollProgress,
  initStickyHeader,
  initMobileNav,
  initActiveNav,
  initReveal,
  initWordRotator,
  initCounters
} from './core.js';
import {
  renderProdutos,
  updateCartBadge,
  bindCartTriggers,
  updateHeaderWhatsAppLinks
} from './produtos.js';
import { renderPosts } from './blog.js';

// Inicializa barra de progresso no topo do header e navegação
initScrollProgress();
initStickyHeader();
initMobileNav();
initActiveNav();

// Inicializa estado e triggers do carrinho
updateCartBadge();
bindCartTriggers();
updateHeaderWhatsAppLinks();

// Word rotator na hero conforme solicitado pelo usuário
initWordRotator('.rotating-word', [
  'quadros',
  'ímãs',
  'álbuns',
  'artes',
  'memórias',
  'presentes',
], 2400);

// Renderiza ou hidrata 6 produtos em destaque na Home
renderProdutos('#home-products-grid', { limite: 6 });

// Renderiza ou hidrata 3 posts recentes no Blog
renderPosts('#home-blog-grid', { limite: 3 });

// Animação dos contadores (+1.500 clientes, +10 mil fotos)
initCounters();

// Revelação suave dos elementos no scroll
requestAnimationFrame(() => initReveal());
