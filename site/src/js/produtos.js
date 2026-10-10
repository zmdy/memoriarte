/**
 * Memoriarte — Módulo de Produtos & Carrinho
 * Design do modal de produto em 2 colunas com 3 thumbnails,
 * Modal de carrinho interativo e checkout completo via WhatsApp
 */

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

let activeLeadModal = null;

/**
 * Popup com nome, WhatsApp e interesse. `contexto`:
 *  - 'geral': botão flutuante / menu — o interesse é escolhido na lista;
 *  - 'carrinho': "Continuar pedido" — já vem "Quero comprar esses itens" e a mensagem leva os itens.
 */
export function openLeadModal(contexto = 'geral') {
  if (activeLeadModal) activeLeadModal.remove();
  const salvo = lerLeadSalvo();
  const doCarrinho = contexto === 'carrinho';
  const opcoes = doCarrinho ? [INTERESSE_CARRINHO, ...INTERESSES] : INTERESSES;

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'lead-title');
  modal.innerHTML = `
    <div class="modal-box-lead">
      <button type="button" class="modal-close-corner" id="btn-close-lead" aria-label="Fechar">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <span class="lead-icon" aria-hidden="true"><i class="fa-brands fa-whatsapp"></i></span>
      <h3 id="lead-title">${doCarrinho ? 'Seu pedido está quase pronto!' : 'Vamos criar algo especial juntos?'}</h3>
      <p class="lead-intro">${doCarrinho
        ? 'Só precisamos de alguns dados para finalizar com carinho. Em seguida, enviamos seus itens direto para o WhatsApp, onde confirmamos fotos, prazo e frete.'
        : 'Conte o que você tem em mente e receba um atendimento personalizado, direto no WhatsApp. É rápido e sem compromisso.'}</p>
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
      </form>
    </div>`;

  document.body.appendChild(modal);
  activeLeadModal = modal;
  requestAnimationFrame(() => modal.classList.add('open'));

  const form = modal.querySelector('#lead-form');
  const erro = modal.querySelector('#lead-error');
  const telefone = form.elements.whatsapp;
  telefone.addEventListener('input', () => { telefone.value = mascaraTelefone(telefone.value); });
  setTimeout(() => form.elements[salvo.nome ? 'interesse' : 'nome'].focus(), 120);

  const close = () => {
    document.removeEventListener('keydown', onKey);
    modal.classList.remove('open');
    setTimeout(() => { modal.remove(); if (activeLeadModal === modal) activeLeadModal = null; }, 300);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  modal.querySelector('#btn-close-lead').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });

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

  if (container.children.length === 0 || forceReRender) {
    container.innerHTML = produtos.map(produto => buildProductCard(produto)).join('');
  }

  bindProductCards(container);
  bindCartTriggers();
  updateHeaderWhatsAppLinks();
}

function buildProductCard(produto) {
  const imgTag = produto.imagem
    ? `<img src="${produto.imagem}" alt="${produto.nome}" loading="lazy">`
    : `<span aria-hidden="true">${produto.emoji}</span>`;

  return `
    <article class="product-card reveal visible" data-id="${produto.id}" role="button" tabindex="0" aria-label="Ver detalhes de ${produto.nome}">
      <div class="product-card-img">
        ${imgTag}
      </div>
      <div class="product-card-body">
        <p class="product-card-cat">${produto.categoria}</p>
        <h3 class="product-card-name">${produto.nome}</h3>
        <p class="product-card-desc">${produto.descricao_curta}</p>
        <div class="product-card-footer">
          <div class="product-price">
            <span>${produto.preco_label}</span>
            <strong>${produto.preco_formatado}</strong>
          </div>
          <button class="product-card-btn" aria-label="Ver detalhes de ${produto.nome}">
            Ver mais <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </article>
  `;
}

function bindProductCards(container) {
  container.querySelectorAll('.product-card').forEach(card => {
    if (card.dataset.bound === 'true') return;
    card.dataset.bound = 'true';

    const handleOpen = (e) => {
      e.preventDefault();
      const id = card.dataset.id;
      const produto = produtosData.find(p => p.id === id);
      if (produto) openProductModal(produto);
    };

    card.addEventListener('click', handleOpen);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        handleOpen(e);
      }
    });
  });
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

// ─── POPUP MODAL DO PRODUTO (DESIGN IDÊNTICO AO PRINT) ────────────────────────
let activeProductModal = null;

export function openProductModal(produto) {
  if (activeProductModal) {
    document.removeEventListener('keydown', activeProductModal.onModalKeyDown);
    activeProductModal.remove();
  }

  const fotos = produto.galeria && produto.galeria.length > 0
    ? produto.galeria
    : [produto.imagem];

  let selectedQty = 1;

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', produto.nome);

  modal.innerHTML = `
    <div class="modal-box-product">
      <!-- Coluna da Esquerda: Galeria com 3 miniaturas e imagem principal -->
      <div class="modal-gallery-col">

        <div class="modal-main-image-wrap">
          <img src="${fotos[0]}" alt="${produto.nome}" class="modal-main-image" id="modal-product-active-img">
          <button class="modal-expand-btn" aria-label="Visualizar imagem completa">
            <i class="fa-solid fa-expand"></i>
          </button>
          <button class="gallery-arrow gallery-prev" data-gallery-step="-1" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left"></i></button>
          <button class="gallery-arrow gallery-next" data-gallery-step="1" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <div class="modal-thumbnail-strip">
          <button class="gallery-arrow" data-gallery-step="-1" aria-label="Miniatura anterior"><i class="fa-solid fa-chevron-left"></i></button>
          <div class="modal-thumbnails">
          ${fotos.map((foto, index) => `
            <button class="modal-thumb ${index === 0 ? 'active' : ''}" data-index="${index}" aria-label="Ver foto ${index + 1}" aria-pressed="${index === 0}">
              <img src="${foto}" alt="${produto.nome} foto ${index + 1}">
            </button>
          `).join('')}
          </div>
          <button class="gallery-arrow" data-gallery-step="1" aria-label="Próxima miniatura"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </div>

      <!-- Coluna da Direita: Informações, Avaliações, Preço, Quantidade e Ações -->
      <div class="modal-info-col">
        <button class="modal-close-corner" id="btn-close-product-modal" aria-label="Fechar janela">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <span class="modal-product-badge">${produto.badge || 'PRODUÇÃO ARTESANAL'}</span>

        <h2 class="modal-product-title">${produto.nome}</h2>

        <div class="modal-rating-row">
          <div class="modal-stars">
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
          </div>
          <span><strong>${produto.rating || '4.9'}</strong> (${produto.reviews_count || 48} avaliações de clientes)</span>
        </div>

        <p class="modal-product-description">${produto.descricao}</p>

        <div class="modal-purchase-row">
          <div class="modal-price-group">

            <div class="modal-price-display">
              <span class="modal-current-price" id="modal-display-price">${produto.preco_formatado}</span>
              ${produto.preco_original_formatado ? `<span class="modal-original-price" id="modal-display-original">${produto.preco_original_formatado}</span>` : ''}
              ${produto.desconto_badge ? `<span class="modal-discount" id="modal-display-discount">${produto.desconto_badge}</span>` : ''}
            </div>
            <small class="modal-unit-price" id="modal-unit-price" hidden></small>
            ${faixasParaExibir(produto).length > 1 ? `<small class="modal-tiers">${faixasParaExibir(produto).map(f => `${f.rotulo}: <strong>${f.valor}</strong>`).join(' · ')}</small>` : ''}
          </div>

          <div class="modal-qty-group">
            <h5>Quantidade</h5>
            <div class="modal-quantity-detail">
            <div class="modal-qty-control">
              <button class="qty-btn" id="btn-qty-minus" aria-label="Diminuir quantidade">−</button>
              <input type="text" class="qty-input" id="input-product-qty" value="1 ${produto.unidade_label || 'un.'}" readonly aria-label="Quantidade">
              <button class="qty-btn" id="btn-qty-plus" aria-label="Aumentar quantidade">+</button>
            </div>
            ${produto.detalhe_kit ? `<p class="modal-kit-detail"><i class="fa-regular fa-images" aria-hidden="true"></i>${produto.detalhe_kit}</p>` : ''}
            </div>
          </div>
        </div>

        <div class="modal-button-group">
          <button class="btn-add-to-cart" id="btn-modal-add-cart">
            <i class="fa-solid fa-cart-shopping"></i> Adicionar ao carrinho
          </button>
          <a href="#" target="_blank" rel="noopener noreferrer" class="btn-buy-wpp" id="btn-modal-buy-wpp">
            <i class="fa-brands fa-whatsapp"></i> Comprar no WhatsApp
          </a>
        </div>

        <div class="modal-benefits">
          ${(produto.selos || []).map(selo => `<div><i class="${selo.icon}" aria-hidden="true"></i><span>${selo.texto}</span></div>`).join('')}
        </div>
        <div class="modal-service-info">
          <div><i class="fa-solid fa-truck" aria-hidden="true"></i><strong>Envio para<br> todo o Brasil</strong><small>Com carinho e segurança.</small></div>
          <div><i class="fa-regular fa-credit-card" aria-hidden="true"></i><strong>Pagamento seguro</strong><small>Confirme as opções<br> via WhatsApp.</small></div>
          <div><i class="fa-regular fa-heart" aria-hidden="true"></i><strong>Feito com carinho<br> em BH</strong><small>Produção artesanal.</small></div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  activeProductModal = modal;
  requestAnimationFrame(() => modal.classList.add('open'));

  // Alternância das miniaturas da galeria
  const mainImg = modal.querySelector('#modal-product-active-img');
  const thumbs = modal.querySelectorAll('.modal-thumb');
  let selectedPhoto = 0;
  const selectPhoto = (index) => {
    selectedPhoto = (index + fotos.length) % fotos.length;
    mainImg.src = fotos[selectedPhoto];
    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle('active', i === selectedPhoto);
      thumb.setAttribute('aria-pressed', String(i === selectedPhoto));
    });
    thumbs[selectedPhoto].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };
  thumbs.forEach(thumb => thumb.addEventListener('click', () => selectPhoto(Number(thumb.dataset.index))));
  modal.querySelectorAll('[data-gallery-step]').forEach(button => {
    button.disabled = fotos.length < 2;
    button.addEventListener('click', () => selectPhoto(selectedPhoto + Number(button.dataset.galleryStep)));
  });
  modal.querySelector('.modal-expand-btn').addEventListener('click', () => {
    const expanded = modal.classList.toggle('gallery-expanded');
    modal.querySelector('.modal-expand-btn').setAttribute('aria-label', expanded ? 'Reduzir imagem' : 'Visualizar imagem completa');
  });

  // Controle de Quantidade
  const qtyInput = modal.querySelector('#input-product-qty');
  const btnMinus = modal.querySelector('#btn-qty-minus');
  const btnPlus = modal.querySelector('#btn-qty-plus');
  const buyWppBtn = modal.querySelector('#btn-modal-buy-wpp');

  const refreshWppLink = () => {
    const extraItem = {
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      imagem: produto.imagem || fotos[0],
      qty: selectedQty
    };
    buyWppBtn.setAttribute('href', buildWhatsAppCartUrl(extraItem));
  };

  // Preço exibido acompanha a quantidade (preço unitário × quantidade)
  const priceEl = modal.querySelector('#modal-display-price');
  const originalEl = modal.querySelector('#modal-display-original');
  const unitEl = modal.querySelector('#modal-unit-price');
  const discountEl = modal.querySelector('#modal-display-discount');
  const unidade = produto.unidade_label || 'un.';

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

  btnMinus.addEventListener('click', () => {
    if (selectedQty > 1) {
      selectedQty--;
      refreshQty();
    }
  });

  btnPlus.addEventListener('click', () => {
    selectedQty++;
    refreshQty();
  });

  // Fechamento
  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    modal.classList.remove('open');
    setTimeout(() => {
      modal.remove();
      if (activeProductModal === modal) activeProductModal = null;
    }, 300);
  };

  const onKeyDown = e => { if (e.key === 'Escape') close(); };
  modal.onModalKeyDown = onKeyDown;
  document.addEventListener('keydown', onKeyDown);
  modal.querySelector('#btn-close-product-modal').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  // Adicionar ao Carrinho
  const addCartBtn = modal.querySelector('#btn-modal-add-cart');
  addCartBtn.addEventListener('click', () => {
    addCartBtn.disabled = true;
    addItemToCart(produto, selectedQty);
    addCartBtn.innerHTML = '<i class="fa-solid fa-check"></i> Adicionado ao carrinho!';
    addCartBtn.style.background = 'var(--accent-wa)';
    addCartBtn.style.borderColor = 'var(--accent-wa)';
    setTimeout(() => {
      close();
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
let activeCartModal = null;
let cartCouponMessage = '';

export function openCartModal() {
  if (activeCartModal) {
    document.removeEventListener('keydown', activeCartModal.onModalKeyDown);
    activeCartModal.remove();
  }

  const cart = getCart();
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Carrinho de Memórias');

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

  modal.innerHTML = `
    <div class="modal-box-cart">
      <div class="cart-modal-header">
        <div><h3><i class="fa-solid fa-cart-shopping" style="color: var(--accent);" aria-hidden="true"></i> Seu Carrinho</h3>
        <p class="cart-item-count">${cart.reduce((acc, item) => acc + item.qty, 0)} produtos escolhidos</p></div>
        <button class="modal-close-corner" id="btn-close-cart-modal" aria-label="Fechar carrinho">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div id="cart-content-wrapper">
        ${cart.length === 0 ? emptyHtml : itemsHtml}
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  activeCartModal = modal;
  requestAnimationFrame(() => modal.classList.add('open'));

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    modal.classList.remove('open');
    setTimeout(() => {
      modal.remove();
      if (activeCartModal === modal) activeCartModal = null;
    }, 300);
  };

  const onKeyDown = e => { if (e.key === 'Escape') close(); };
  modal.onModalKeyDown = onKeyDown;
  document.addEventListener('keydown', onKeyDown);
  modal.querySelector('#btn-close-cart-modal').addEventListener('click', close);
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
