/**
 * Memoriarte — Módulo de Produtos & Carrinho
 * Design do modal de produto em 2 colunas com 3 thumbnails,
 * Modal de carrinho interativo e checkout completo via WhatsApp
 */

import produtosData from '../data/produtos.json';

// WhatsApp oficial de atendimento do Ateliê Memoriarte (Belo Horizonte - MG)
export const WHATSAPP_NUMBER = '5531999999999';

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

// ─── Gerador da Mensagem de WhatsApp com TODO o Carrinho ────────────────────────
export function buildWhatsAppCartUrl(extraItem = null) {
  let cart = getCart();

  // Se houver um item extra (ex: clicou em comprar direto no modal do produto)
  if (extraItem) {
    const existingIndex = cart.findIndex(i => i.id === extraItem.id);
    if (existingIndex > -1) {
      cart[existingIndex].qty += (extraItem.qty || 1);
    } else {
      cart.push({ ...extraItem });
    }
    saveCart(cart);
  }

  if (cart.length === 0) {
    const defaultMsg = encodeURIComponent(
      'Olá Ateliê Memoriarte! Gostaria de tirar dúvidas sobre os produtos e saber como enviar minhas fotos.'
    );
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${defaultMsg}`;
  }

  let text = 'Olá Ateliê Memoriarte! Gostaria de fazer meu pedido com os itens do meu carrinho:\n\n';
  let total = 0;

  cart.forEach((item, index) => {
    const subtotal = item.preco * item.qty;
    total += subtotal;
    const precoFormatado = subtotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    text += `${index + 1}. *${item.qty}x ${item.nome}* — ${precoFormatado}\n`;
  });

  const totalFormatado = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  text += `\n💰 *Total do Pedido: ${totalFormatado}*\n\nPoderia me orientar sobre o envio das fotos e formas de pagamento?`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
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
  if (activeProductModal) activeProductModal.remove();

  const fotos = produto.galeria && produto.galeria.length > 0
    ? produto.galeria.slice(0, 3)
    : [produto.imagem, produto.imagem, produto.imagem];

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
        <div class="modal-thumbnails">
          ${fotos.map((foto, index) => `
            <div class="modal-thumb ${index === 0 ? 'active' : ''}" data-src="${foto}">
              <img src="${foto}" alt="${produto.nome} foto ${index + 1}">
            </div>
          `).join('')}
        </div>
        <div class="modal-main-image-wrap">
          <img src="${fotos[0]}" alt="${produto.nome}" class="modal-main-image" id="modal-product-active-img">
          <button class="modal-expand-btn" aria-label="Visualizar imagem completa">
            <i class="fa-solid fa-expand"></i>
          </button>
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
          <span><strong>${produto.rating || '4.9'}</strong> Rating (${produto.reviews_count || 48} avaliações de clientes)</span>
        </div>

        <p class="modal-product-description">${produto.descricao}</p>

        <div class="modal-purchase-row">
          <div class="modal-price-group">
            <h5>Price</h5>
            <div class="modal-price-display">
              <span class="modal-current-price" id="modal-display-price">${produto.preco_formatado}</span>
              ${produto.preco_original_formatado ? `<span class="modal-original-price">${produto.preco_original_formatado}</span>` : ''}
            </div>
          </div>

          <div class="modal-qty-group">
            <h5>Quantity</h5>
            <div class="modal-qty-control">
              <button class="qty-btn" id="btn-qty-minus" aria-label="Diminuir quantidade">−</button>
              <input type="text" class="qty-input" id="input-product-qty" value="1" readonly aria-label="Quantidade">
              <button class="qty-btn" id="btn-qty-plus" aria-label="Aumentar quantidade">+</button>
            </div>
          </div>
        </div>

        <div class="modal-button-group">
          <button class="btn-add-to-cart" id="btn-modal-add-cart">
            <i class="fa-solid fa-cart-shopping"></i> Add To Cart
          </button>
          <a href="#" target="_blank" rel="noopener noreferrer" class="btn-buy-wpp" id="btn-modal-buy-wpp">
            <i class="fa-brands fa-whatsapp"></i> Comprar no WhatsApp
          </a>
        </div>

        <div class="modal-product-meta">
          <div><strong>SKU:</strong> <span>${produto.sku || 'MEMO-' + produto.id}</span></div>
          <div><strong>Category:</strong> <span>${produto.categoria_label || produto.categoria}</span></div>
          <div><strong>Tags:</strong> <span>${(produto.tags || []).join(', ')}</span></div>
        </div>

        <div class="modal-social-share">
          <a href="#" aria-label="Compartilhar no Facebook"><i class="fa-brands fa-facebook-f"></i></a>
          <a href="#" aria-label="Compartilhar no Twitter"><i class="fa-brands fa-x-twitter"></i></a>
          <a href="#" aria-label="Compartilhar no YouTube"><i class="fa-brands fa-youtube"></i></a>
          <a href="#" aria-label="Compartilhar no LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
          <a href="#" aria-label="Instagram do Ateliê"><i class="fa-brands fa-instagram"></i></a>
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
  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      thumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      mainImg.style.opacity = '0.4';
      setTimeout(() => {
        mainImg.src = thumb.dataset.src;
        mainImg.style.opacity = '1';
      }, 150);
    });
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

  refreshWppLink();

  btnMinus.addEventListener('click', () => {
    if (selectedQty > 1) {
      selectedQty--;
      qtyInput.value = selectedQty;
      refreshWppLink();
    }
  });

  btnPlus.addEventListener('click', () => {
    selectedQty++;
    qtyInput.value = selectedQty;
    refreshWppLink();
  });

  // Fechamento
  const close = () => {
    modal.classList.remove('open');
    modal.addEventListener('transitionend', () => {
      modal.remove();
      if (activeProductModal === modal) activeProductModal = null;
    }, { once: true });
  };

  modal.querySelector('#btn-close-product-modal').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  // Adicionar ao Carrinho
  const addCartBtn = modal.querySelector('#btn-modal-add-cart');
  addCartBtn.addEventListener('click', () => {
    addItemToCart(produto, selectedQty);
    addCartBtn.innerHTML = '<i class="fa-solid fa-check"></i> Added To Cart!';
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

export function openCartModal() {
  if (activeCartModal) activeCartModal.remove();

  const cart = getCart();
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Carrinho de Memórias');

  const total = cart.reduce((acc, item) => acc + (item.preco * item.qty), 0);
  const totalFormatado = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
      ${cart.map(item => `
        <div class="cart-item-row" data-id="${item.id}">
          <div class="cart-item-img">
            <img src="${item.imagem || 'assets/couple.jpg'}" alt="${item.nome}">
          </div>
          <div class="cart-item-details">
            <h4>${item.nome}</h4>
            <p class="cart-item-description">${produtosData.find(p => p.id === item.id)?.detalhe_carrinho || "Personalizado com suas fotos"}</p>
            <div class="cart-item-price">${(item.preco * item.qty).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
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
    <div class="cart-summary">
      <div class="cart-summary-line">
        <span>Subtotal (${cart.reduce((acc, i) => acc + i.qty, 0)} produtos)</span>
        <span>${totalFormatado}</span>
      </div>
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
    modal.classList.remove('open');
    modal.addEventListener('transitionend', () => {
      modal.remove();
      if (activeCartModal === modal) activeCartModal = null;
    }, { once: true });
  };

  modal.querySelector('#btn-close-cart-modal').addEventListener('click', close);
  modal.querySelector('#btn-continue-shopping')?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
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
