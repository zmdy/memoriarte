/**
 * Memoriarte — Módulo de Produtos & Carrinho
 * Design do modal de produto em 2 colunas com 3 thumbnails,
 * Modal de carrinho interativo e checkout completo via WhatsApp
 */

import { createModal } from './modal.js';
import produtosBrutos from '../data/produtos.json';
import cupons from '../data/cupons.json';
import contato from '../docs/contato.json';
import { brl, calcularTotal, prepararProduto, faixasParaExibir, aplicarCupom } from './pricing.js';

// Preço unitário, preço original e selo de desconto são calculados a partir de `precos`
const produtosData = produtosBrutos.map(prepararProduto);

// WhatsApp oficial de atendimento (editado em src/docs/contato.json)
export const WHATSAPP_NUMBER = contato.whatsapp;

// ─── Helpers do Carrinho no LocalStorage ────────────────────────────────────────
export function getCart() {
  try {
    return JSON.parse(localStorage.getItem('memoriarte_cart') || '[]');
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem('memoriarte_cart', JSON.stringify(cart));
  updateCartBadge();
  updateHeaderWhatsAppLinks();
}

export function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);

  document.querySelectorAll('.cart-badge, .cart-count-badge, #cart-counter').forEach(badge => {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'flex' : 'none';
  });
}

// ─── Totais do carrinho (preço por quantidade + cupom) ──────────────────────────
const COUPON_KEY = 'memoriarte_coupon';
export const getCouponCode = () => { try { return localStorage.getItem(COUPON_KEY) || ''; } catch { return ''; } };
export const setCouponCode = codigo => {
  try { codigo ? localStorage.setItem(COUPON_KEY, codigo) : localStorage.removeItem(COUPON_KEY); } catch { /* sem storage */ }
};

export function linhaTotal(item) {
  const produto = produtosData.find(p => p.id === item.id);
  return produto ? calcularTotal(produto, item.qty).total : item.preco * item.qty;
}

export function calcularCarrinho(cart) {
  const linhas = cart.map(item => ({ id: item.id, total: linhaTotal(item) }));
  const subtotal = linhas.reduce((acc, l) => acc + l.total, 0);
  const codigo = getCouponCode();
  const resultado = codigo ? aplicarCupom(cupons, codigo, linhas) : null;
  const desconto = resultado?.ok ? resultado.desconto : 0;
  return {
    linhas,
    subtotal,
    desconto,
    total: Math.max(0, subtotal - desconto),
    cupom: resultado?.ok ? resultado.cupom : null,
    erroCupom: resultado && !resultado.ok ? resultado.erro : ''
  };
}

// ─── Gerador da Mensagem de WhatsApp com TODO o Carrinho ────────────────────────
export function buildWhatsAppCartUrl(extraItem = null, lead = null) {
  let cart = getCart().map(item => ({ ...item }));

  // Se houver um item extra (ex: clicou em comprar direto no modal do produto)
  if (extraItem) {
    const existingIndex = cart.findIndex(i => i.id === extraItem.id);
    if (existingIndex > -1) {
      cart[existingIndex].qty += (extraItem.qty || 1);
    } else {
      cart.push({ ...extraItem });
    }
  }

  if (cart.length === 0) {
    return buildWhatsAppUrl([
      'Olá Ateliê Memoriarte! Gostaria de tirar dúvidas sobre os produtos e saber como enviar minhas fotos.'
    ]);
  }

  const resumo = calcularCarrinho(cart);
  const linhas = [
    ...(lead ? leadLinhas(lead) : ['Olá Ateliê Memoriarte! Gostaria de fazer meu pedido com os itens do meu carrinho:']),
    '',
    ...cart.map((item, index) => `${index + 1}. *${item.qty}x ${item.nome}* — ${brl(resumo.linhas[index].total)}`),
    ''
  ];
  if (resumo.cupom) linhas.push(`🏷️ Cupom ${resumo.cupom.codigo}: -${brl(resumo.desconto)}`);
  linhas.push(
    `💰 *Total do Pedido: ${brl(resumo.total)}*`,
    '',
    'Poderia me orientar sobre o envio das fotos e formas de pagamento?'
  );

  return buildWhatsAppUrl(linhas);
}

// Cada linha vira um parágrafo: %0A = quebra de linha; linha vazia ('') gera %0A%0A (linha em branco).
export function buildWhatsAppUrl(linhas) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${linhas.map(encodeURIComponent).join('%0A')}`;
}

// ─── Formulário de identificação antes de abrir o WhatsApp ─────────────────────
const LEAD_KEY = 'memoriarte_lead';
const formularioWpp = contato.formulario_whatsapp || {};
const INTERESSES = formularioWpp.interesses || ['Outro assunto'];
const INTERESSE_CARRINHO = formularioWpp.interesse_carrinho || 'Quero comprar esses itens';

function leadLinhas(lead) {
  return [
    `Olá Ateliê Memoriarte! Meu nome é ${lead.nome}.`,
    `Meu WhatsApp: ${lead.whatsapp}`,
    `Tenho interesse em: ${lead.interesse}`
  ];
}

function lerLeadSalvo() {
  try { return JSON.parse(localStorage.getItem(LEAD_KEY) || '{}'); } catch { return {}; }
}

function mascaraTelefone(valor) {
  const d = valor.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/**
 * Popup com nome, WhatsApp e interesse. `contexto`:
 *  - 'geral': botão flutuante / menu — o interesse é escolhido na lista;
 *  - 'carrinho': "Continuar pedido" — já vem "Quero comprar esses itens" e a mensagem leva os itens.
 */
export function openLeadModal(contexto = 'geral') {
  const salvo = lerLeadSalvo();
  const doCarrinho = contexto === 'carrinho';
  const opcoes = doCarrinho ? [INTERESSE_CARRINHO, ...INTERESSES] : INTERESSES;

  const { el: modal, close } = createModal({
    id: 'lead',
    size: 'sm',
    labelledby: 'lead-title',
    html: `
      <div class="modal-header">
        <div>
          <h3 id="lead-title" class="modal-title"><i class="fa-brands fa-whatsapp" style="color: var(--wa-solid);" aria-hidden="true"></i> ${doCarrinho ? 'Seu pedido está quase pronto!' : 'Vamos criar algo especial juntos?'}</h3>
          <p class="modal-subtitle">${doCarrinho
            ? 'Só precisamos de alguns dados para finalizar com carinho. Em seguida, enviamos seus itens direto para o WhatsApp, onde confirmamos fotos, prazo e frete.'
            : 'Conte o que você tem em mente e receba um atendimento personalizado, direto no WhatsApp. É rápido e sem compromisso.'}</p>
        </div>
      </div>
      <form id="lead-form" novalidate>
        <label class="lead-field">
          <span>Como podemos te chamar?</span>
          <input type="text" name="nome" autocomplete="name" placeholder="Seu nome" required value="${(salvo.nome || '').replace(/"/g, '&quot;')}">
        </label>
        <label class="lead-field">
          <span>Seu WhatsApp (com DDD)</span>
          <input type="tel" name="whatsapp" inputmode="tel" autocomplete="tel" placeholder="(31) 99999-9999" required value="${salvo.whatsapp || ''}">
        </label>
        <label class="lead-field">
          <span>${doCarrinho ? 'Como podemos te ajudar?' : 'O que você gostaria de fazer?'}</span>
          <select name="interesse" required>
            ${doCarrinho ? '' : '<option value="" disabled selected>Escolha uma opção</option>'}
            ${opcoes.map((o, i) => `<option value="${o}"${doCarrinho && i === 0 ? ' selected' : ''}>${o}</option>`).join('')}
          </select>
        </label>
        <p class="lead-error" id="lead-error" hidden></p>
        <button type="submit" class="btn-checkout-wpp lead-submit">
          <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ${doCarrinho ? 'Enviar meu pedido no WhatsApp' : 'Falar com o ateliê'} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </button>
        <p class="lead-note"><i class="fa-solid fa-lock" aria-hidden="true"></i> ${doCarrinho ? 'Nada é cobrado agora: confirmamos tudo com você antes de finalizar.' : 'Resposta rápida e sem compromisso. Seus dados são usados só para o seu atendimento.'}</p>
      </form>`
  });

  const form = modal.querySelector('#lead-form');
  const erro = modal.querySelector('#lead-error');
  const telefone = form.elements.whatsapp;
  telefone.addEventListener('input', () => { telefone.value = mascaraTelefone(telefone.value); });
  setTimeout(() => form.elements[salvo.nome ? 'interesse' : 'nome'].focus(), 120);


  form.addEventListener('submit', e => {
    e.preventDefault();
    const lead = {
      nome: form.elements.nome.value.trim().replace(/\s+/g, ' '),
      whatsapp: mascaraTelefone(form.elements.whatsapp.value),
      interesse: form.elements.interesse.value
    };
    const digitos = lead.whatsapp.replace(/\D/g, '');
    let mensagem = '';
    if (lead.nome.length < 2) mensagem = 'Informe seu nome para continuarmos.';
    else if (digitos.length < 10) mensagem = 'Informe seu WhatsApp com DDD para podermos te responder.';
    else if (!lead.interesse) mensagem = 'Escolha uma opção para direcionarmos o seu atendimento.';
    if (mensagem) {
      erro.textContent = mensagem;
      erro.hidden = false;
      return;
    }

    try { localStorage.setItem(LEAD_KEY, JSON.stringify({ nome: lead.nome, whatsapp: lead.whatsapp })); } catch { /* sem storage */ }

    const url = doCarrinho
      ? buildWhatsAppCartUrl(null, lead)
      : buildWhatsAppUrl([...leadLinhas(lead), '', 'Poderia me ajudar?']);
    window.open(url, '_blank', 'noopener');
    close();
  });
}

// Intercepta os botões de WhatsApp (flutuante, menu lateral, carrinho) e pede os dados antes.
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a.header-wa-link, a.wa-float, a.btn-checkout-wpp, a.cart-shipping-note');
    if (!link) return;
    e.preventDefault();
    const doCarrinho = link.matches('.btn-checkout-wpp, .cart-shipping-note') && getCart().length > 0;
    openLeadModal(doCarrinho ? 'carrinho' : 'geral');
  });
}

// Atualiza o link do botão de WhatsApp no header para sempre enviar os itens do carrinho
export function updateHeaderWhatsAppLinks() {
  const waUrl = buildWhatsAppCartUrl();
  document.querySelectorAll('#btn-header-wa, .btn-wa-header, .header-wa-link').forEach(btn => {
    btn.setAttribute('href', waUrl);
  });
}

// ─── Renderização dos Cards no Grid ───────────────────────────────────────────
export function renderProdutos(containerSelector, options = {}) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  const { limite = null, categoria = null, forceReRender = false } = options;

  let produtos = produtosData;

  if (categoria && categoria !== 'all') {
    produtos = produtos.filter(p => p.categoria === categoria);
  }

  if (limite) {
    produtos = produtos.slice(0, limite);
  }

  const isFashionGrid = container.classList.contains('best-selling__grid') || containerSelector === '#home-products-grid';

  if (container.children.length === 0 || forceReRender) {
    container.innerHTML = produtos.map(produto => isFashionGrid ? buildFashionCard(produto) : buildProductCard(produto)).join('');
  }

  bindCartTriggers();
  updateHeaderWhatsAppLinks();
}

export function buildFashionCard(p) {
  const badgeHtml = p.badge
    ? `<span class="fashion-card__badge position-absolute rounded-pill bg-orange-600 text-white">${p.badge}</span>`
    : (p.desconto_pct ? `<span class="fashion-card__badge position-absolute rounded-pill bg-orange-600 text-white">-${p.desconto_pct}%</span>` : '');
  const waText = encodeURIComponent(`Olá! Gostaria de pedir o produto ${p.nome}.`);

  return `
    <div class="fashion-card fashion-card--furniture fashion-card--jewel" data-id="${p.id}">
      <div class="fashion-card__thumb position-relative overflow-hidden tw-rounded-xl bg-slate-25">
        <a href="produtos/${p.slug}" class="d-block w-100 h-100" aria-label="Ver detalhes de ${p.nome}">
          <img src="${p.imagem}" alt="${p.nome}" class="w-100 h-100 object-fit-cover" loading="lazy">
        </a>
        ${badgeHtml}
        <div class="fashion-card__actions position-absolute d-flex flex-column">
          <a href="produtos/${p.slug}" class="fashion-card__action" aria-label="Ver detalhes de ${p.nome}"><i class="ph ph-eye"></i></a>
          <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${waText}" class="fashion-card__action header-wa-link" target="_blank" rel="noopener noreferrer" aria-label="Pedir ${p.nome} no WhatsApp"><i class="ph ph-whatsapp-logo"></i></a>
        </div>
        <a href="produtos/${p.slug}" class="fashion-card__cart position-absolute d-inline-flex align-items-center justify-content-center tw-gap-2 bg-white rounded-pill text-main-600 font-heading fw-semibold">
          <i class="ph ph-eye tw-text-base"></i>
          Ver Detalhes
        </a>
      </div>
      <div class="fashion-card__body text-center">
        <h2 class="fashion-card__name fw-semibold text-slate-800 line-clamp-1 h3">
          <a href="produtos/${p.slug}" class="hover-text-main-600">${p.nome}</a>
        </h2>
        <div class="d-flex align-items-center justify-content-center tw-gap-1">
          <span class="fashion-card__stars d-flex align-items-center text-yellow-600" role="img" aria-label="Avaliação 5.0">
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
          </span>
          <span class="fashion-card__count text-slate-600">(${p.reviews_count || 82})</span>
        </div>
        <div class="fashion-card__meta d-flex align-items-center justify-content-center">
          <span class="d-inline-flex align-items-center tw-gap-2 text-slate-800">
            <span class="fashion-card__stock bg-green-600"></span>
            Em estoque
          </span>
          <span class="fashion-card__dot"></span>
          <span class="d-inline-flex align-items-baseline tw-gap-1">
            ${p.precos?.preco_original ? `<del class="text-slate-500">${p.precos.preco_original}</del>` : ''}
            <span class="text-orange-600 fw-bold price-val">${p.preco_formatado}</span>
          </span>
        </div>
      </div>
    </div>`;
}

function buildProductCard(produto) {
  const imgTag = produto.imagem
    ? `<img src="${produto.imagem}" alt="${produto.nome}" loading="lazy">`
    : `<span aria-hidden="true">${produto.emoji}</span>`;
  const segunda = produto.imagem && produto.galeria && produto.galeria[1];
  const altTag = segunda && segunda !== produto.imagem
    ? `<img class="product-card-img-alt" src="${segunda}" alt="" loading="lazy" aria-hidden="true">`
    : '';
  const badgeHtml = produto.badge
    ? `<div class="product-tag"><span class="badge bg-secondary">${produto.badge}</span></div>`
    : (produto.desconto_pct ? `<div class="product-tag"><span class="badge bg-primary">${produto.desconto_pct}% OFF</span></div>` : '');

  const waText = encodeURIComponent(`Olá! Gostaria de saber mais sobre o produto ${produto.nome}.`);

  return `
    <div class="col-6 col-xl-4 col-lg-4 col-md-6 col-sm-6 m-b30">
      <div class="shop-card style-1" data-id="${produto.id}">
        <div class="dz-media">
          <a href="produtos/${produto.slug}" aria-label="Ver detalhes de ${produto.nome}">
            ${imgTag}${altTag}
          </a>
          <div class="shop-meta">
            <a href="produtos/${produto.slug}" class="btn btn-secondary btn-md btn-rounded" aria-label="Ver detalhes de ${produto.nome}">
              <i class="fa-solid fa-eye d-md-none d-block"></i>
              <span class="d-md-block d-none">Ver detalhes</span>
            </a>
            <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${waText}" class="btn btn-primary meta-icon header-wa-link" target="_blank" rel="noopener noreferrer" title="Comprar pelo WhatsApp" aria-label="Comprar ${produto.nome} pelo WhatsApp">
              <i class="fa-brands fa-whatsapp"></i>
            </a>
          </div>
        </div>
        <div class="dz-content">
          <span class="product-category text-muted text-uppercase font-12">${produto.categoria}</span>
          <h5 class="title"><a href="produtos/${produto.slug}">${produto.nome}</a></h5>
          <h5 class="price text-primary">${produto.preco_formatado}</h5>
        </div>
        ${badgeHtml}
      </div>
    </div>
  `;
}

// ─── Vincular Botões de Abrir o Carrinho ───────────────────────────────────────
export function bindCartTriggers() {
  document.querySelectorAll('#btn-cart, .cart-icon-btn, .open-cart-trigger').forEach(btn => {
    if (btn.dataset.cartBound === 'true') return;
    btn.dataset.cartBound = 'true';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openCartModal();
    });
  });
}

// ─── PÁGINA DO PRODUTO: galeria, quantidade, carrinho e WhatsApp ───────────────
// O HTML vem do build (src/js/produtoView.js); aqui só ligamos os eventos.
export function bindProdutoCompra(raiz, produtoId) {
  const produto = produtosData.find(p => p.id === produtoId);
  if (!raiz || !produto) return;

  const fotos = produto.galeria && produto.galeria.length > 0 ? produto.galeria : [produto.imagem];
  let selectedQty = 1;

  // Alternância das miniaturas da galeria
  const mainImg = raiz.querySelector('#produto-imagem-ativa');
  const thumbs = raiz.querySelectorAll('.produto-miniatura');
  let selectedPhoto = 0;
  const selectPhoto = index => {
    selectedPhoto = (index + fotos.length) % fotos.length;
    mainImg.src = fotos[selectedPhoto];
    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle('active', i === selectedPhoto);
      thumb.setAttribute('aria-pressed', String(i === selectedPhoto));
    });
    thumbs[selectedPhoto]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };
  thumbs.forEach(thumb => thumb.addEventListener('click', () => selectPhoto(Number(thumb.dataset.index))));
  raiz.querySelectorAll('[data-gallery-step]').forEach(button => {
    button.disabled = fotos.length < 2;
    button.addEventListener('click', () => selectPhoto(selectedPhoto + Number(button.dataset.galleryStep)));
  });

  // Controle de quantidade e preço (preço por faixa de quantidade)
  const qtyInput = raiz.querySelector('#input-product-qty');
  const buyWppBtn = raiz.querySelector('#btn-modal-buy-wpp');
  const priceEl = raiz.querySelector('#modal-display-price');
  const originalEl = raiz.querySelector('#modal-display-original');
  const unitEl = raiz.querySelector('#modal-unit-price');
  const discountEl = raiz.querySelector('#modal-display-discount');
  const unidade = produto.unidade_label || 'un.';

  const refreshWppLink = () => {
    buyWppBtn.setAttribute('href', buildWhatsAppCartUrl({
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      imagem: produto.imagem || fotos[0],
      qty: selectedQty
    }));
  };

  const refreshQty = () => {
    qtyInput.value = `${selectedQty} ${produto.unidade_label ? produto.unidade_label + (selectedQty > 1 ? 's' : '') : 'un.'}`;
    const calculo = calcularTotal(produto, selectedQty);
    priceEl.textContent = brl(calculo.total);
    if (originalEl && calculo.original) originalEl.textContent = brl(calculo.original);
    if (discountEl) {
      discountEl.textContent = `${calculo.desconto_pct}% OFF`;
      discountEl.hidden = !calculo.desconto_pct;
    }
    unitEl.hidden = selectedQty < 2;
    unitEl.textContent = `${brl(calculo.porUnidade)} por ${unidade}`;
    refreshWppLink();
  };
  refreshQty();

  raiz.querySelector('#btn-qty-minus').addEventListener('click', () => {
    if (selectedQty > 1) {
      selectedQty--;
      refreshQty();
    }
  });
  raiz.querySelector('#btn-qty-plus').addEventListener('click', () => {
    selectedQty++;
    refreshQty();
  });

  // Adicionar ao carrinho: abre o carrinho em seguida
  const addCartBtn = raiz.querySelector('#btn-modal-add-cart');
  addCartBtn.addEventListener('click', () => {
    addCartBtn.disabled = true;
    addItemToCart(produto, selectedQty);
    addCartBtn.innerHTML = '<i class="fa-solid fa-check"></i> Adicionado ao carrinho!';
    setTimeout(() => {
      addCartBtn.disabled = false;
      addCartBtn.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Adicionar ao carrinho';
      openCartModal();
    }, 500);
  });
}

// ─── Adicionar Item ao Carrinho ────────────────────────────────────────────────
function addItemToCart(produto, qty = 1) {
  let cart = getCart();
  const existing = cart.find(i => i.id === produto.id);

  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      preco_formatado: produto.preco_formatado,
      imagem: produto.imagem || (produto.galeria && produto.galeria[0]) || '',
      emoji: produto.emoji,
      qty: qty
    });
  }

  saveCart(cart);
  showCartToast(`✨ ${qty}x ${produto.nome} adicionado ao carrinho!`);
}

// ─── POPUP MODAL DO CARRINHO (DRAWER COMPLETO) ─────────────────────────────────
let cartCouponMessage = '';

export function openCartModal() {
  const cart = getCart();

  const resumo = calcularCarrinho(cart);
  const totalFormatado = brl(resumo.total);
  const subtotalFormatado = brl(resumo.subtotal);
  const erroCupom = cartCouponMessage || resumo.erroCupom;
  cartCouponMessage = '';
  const wppUrl = buildWhatsAppCartUrl();

  const emptyHtml = `
    <div class="cart-empty-state">
      <div class="cart-empty-icon"><i class="fa-solid fa-cart-shopping"></i></div>
      <h4>Seu carrinho está vazio</h4>
      <p>Que tal escolher fotos e memórias especiais para eternizar?</p>
      <a href="produtos" class="btn btn-primary" id="btn-cart-empty-go">
        Ver catálogo de produtos <i class="fa-solid fa-arrow-right"></i>
      </a>
    </div>
  `;

  const itemsHtml = `
    <div class="cart-items-list">
      ${cart.map((item, i) => `
        <div class="cart-item-row" data-id="${item.id}">
          <div class="cart-item-img">
            <img src="${item.imagem || 'assets/couple.jpg'}" alt="${item.nome}">
          </div>
          <div class="cart-item-details">
            <h4>${item.nome}</h4>
            <p class="cart-item-description">${produtosData.find(p => p.id === item.id)?.detalhe_carrinho || "Personalizado com suas fotos"}</p>
            <div class="cart-item-price">${brl(resumo.linhas[i].total)}</div>
            ${item.qty > 1 ? `<small class="cart-item-unit">${brl(resumo.linhas[i].total / item.qty)} cada</small>` : ''}
          </div>
          <div class="cart-item-actions">
            <div class="cart-item-qty">
              <button class="cart-qty-btn" data-action="decrease" data-id="${item.id}" aria-label="Diminuir quantidade de ${item.nome}">−</button>
              <span>${item.qty}</span>
              <button class="cart-qty-btn" data-action="increase" data-id="${item.id}" aria-label="Aumentar quantidade de ${item.nome}">+</button>
            </div>
            <button class="cart-item-remove" data-id="${item.id}" aria-label="Remover ${item.nome}">
              <i class="fa-regular fa-trash-can" aria-hidden="true"></i><span>Remover</span>
            </button>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="cart-summary-card">
      <a class="cart-shipping-note" href="${wppUrl}" target="_blank" rel="noopener noreferrer">
        <i class="fa-solid fa-truck" aria-hidden="true"></i>
        <span><strong>Frete calculado pelo seu CEP</strong><small>Confirmamos a melhor opção de envio pelo WhatsApp.</small></span>
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
      </a>
    <div class="cart-coupon">
      ${resumo.cupom ? `
        <div class="cart-coupon-applied"><span><i class="fa-solid fa-ticket" aria-hidden="true"></i> Cupom <strong>${resumo.cupom.codigo}</strong> aplicado</span><button type="button" id="btn-remove-coupon">Remover</button></div>` : `
        <form id="cart-coupon-form" class="cart-coupon-form"><input type="text" id="cart-coupon-input" placeholder="Cupom de desconto" value="${getCouponCode()}" autocomplete="off" aria-label="Cupom de desconto"><button type="submit">Aplicar</button></form>`}
      ${erroCupom ? `<p class="cart-coupon-error">${erroCupom}</p>` : ''}
    </div>
    <div class="cart-summary">
      <div class="cart-summary-line">
        <span>Subtotal (${cart.reduce((acc, i) => acc + i.qty, 0)} produtos)</span>
        <span>${subtotalFormatado}</span>
      </div>
      ${resumo.cupom ? `<div class="cart-summary-line cart-summary-discount"><span>Desconto (${resumo.cupom.codigo})</span><span>-${brl(resumo.desconto)}</span></div>` : ''}
      <div class="cart-summary-line">
        <span>Frete</span>
        <span>Calculado pelo seu CEP</span>
      </div>
      <div class="cart-summary-line total">
        <span>Total dos produtos</span>
        <strong>${totalFormatado}</strong>
      </div>
    </div>

    </div>
    <div class="cart-modal-cta">
      <a href="${wppUrl}" target="_blank" rel="noopener noreferrer" class="btn-checkout-wpp">
        <i class="fa-brands fa-whatsapp" style="font-size: 19px;"></i> Continuar pedido no WhatsApp <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
      <p class="cart-checkout-note"><i class="fa-solid fa-lock" aria-hidden="true"></i><span>Você poderá confirmar fotos, personalização,<br> frete e prazo antes de finalizar.</span></p>
      <div class="cart-footer-actions">
        <button class="btn-clear-cart" id="btn-clear-all-cart"><i class="fa-regular fa-trash-can" aria-hidden="true"></i> Limpar carrinho</button>
        <button class="btn-continue-shopping" id="btn-continue-shopping"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Continuar comprando</button>
      </div>
    </div>
  `;

  const { el: modal, close } = createModal({
    id: 'cart',
    size: 'md',
    label: 'Carrinho de Memórias',
    html: `
      <div class="cart-modal-header modal-header">
        <div><h3 class="modal-title"><i class="fa-solid fa-cart-shopping" style="color: var(--accent);" aria-hidden="true"></i> Seu Carrinho</h3>
        <p class="cart-item-count modal-subtitle">${cart.reduce((acc, item) => acc + item.qty, 0)} produtos escolhidos</p></div>
      </div>

      <div id="cart-content-wrapper">
        ${cart.length === 0 ? emptyHtml : itemsHtml}
      </div>`
  });

  modal.querySelector('#btn-continue-shopping')?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  // Cupom de desconto
  modal.querySelector('#cart-coupon-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const codigo = modal.querySelector('#cart-coupon-input').value.trim();
    if (!codigo) return;
    const teste = aplicarCupom(cupons, codigo, calcularCarrinho(getCart()).linhas);
    if (teste.ok) {
      setCouponCode(teste.cupom.codigo);
    } else {
      setCouponCode('');
      cartCouponMessage = teste.erro;
    }
    openCartModal();
  });
  modal.querySelector('#btn-remove-coupon')?.addEventListener('click', () => {
    setCouponCode('');
    openCartModal();
  });

  // Ações nos itens do carrinho
  modal.addEventListener('click', (e) => {
    const decBtn = e.target.closest('[data-action="decrease"]');
    const incBtn = e.target.closest('[data-action="increase"]');
    const remBtn = e.target.closest('.cart-item-remove');
    const clearBtn = e.target.closest('#btn-clear-all-cart');

    if (decBtn) {
      const id = decBtn.dataset.id;
      let currentCart = getCart();
      const item = currentCart.find(i => i.id === id);
      if (item) {
        if (item.qty > 1) {
          item.qty--;
        } else {
          currentCart = currentCart.filter(i => i.id !== id);
        }
        saveCart(currentCart);
        openCartModal();
      }
    } else if (incBtn) {
      const id = incBtn.dataset.id;
      let currentCart = getCart();
      const item = currentCart.find(i => i.id === id);
      if (item) {
        item.qty++;
        saveCart(currentCart);
        openCartModal();
      }
    } else if (remBtn) {
      const id = remBtn.dataset.id;
      let currentCart = getCart().filter(i => i.id !== id);
      saveCart(currentCart);
      openCartModal();
    } else if (clearBtn) {
      saveCart([]);
      openCartModal();
    }
  });
}

function showCartToast(msg) {
  let toast = document.querySelector('.cart-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span>${msg}</span> <button id="toast-open-cart" style="text-decoration: underline; font-weight: 700; margin-left: 8px; color: #fff; cursor: pointer;">Ver carrinho</button>`;
  toast.classList.add('show');

  const viewBtn = toast.querySelector('#toast-open-cart');
  if (viewBtn) {
    viewBtn.addEventListener('click', () => {
      toast.classList.remove('show');
      openCartModal();
    });
  }

  setTimeout(() => toast.classList.remove('show'), 3500);
}

export { produtosData };
