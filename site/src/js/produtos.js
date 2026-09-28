/**
 * Memoriarte — Módulo de Produtos
 * Renderiza cards de produto a partir do JSON e gerencia o popup modal de compra e carrinho
 */

import produtosData from '../data/produtos.json';

// WhatsApp do ateliê (Belo Horizonte - MG)
const WHATSAPP_NUMBER = '5531999999999';

// ─── Renderizar e/ou hidratar grid de produtos ─────────────────────────────────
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
}

// ─── Template do Card ─────────────────────────────────────────────────────────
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

// ─── Vincular Eventos de Clique ───────────────────────────────────────────────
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

// ─── Modal de Produto ─────────────────────────────────────────────────────────
let activeModal = null;

export function openProductModal(produto) {
  if (activeModal) activeModal.remove();

  const waText = encodeURIComponent(
    `Olá Ateliê Memoriarte! Gostaria de encomendar:\n\n✨ *${produto.nome}*\n💰 Valor: ${produto.preco_formatado}\n\nPoderia me passar os detalhes de personalização e envio?`
  );
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', produto.nome);

  const imgHtml = produto.imagem
    ? `<div class="modal-product-media"><img src="${produto.imagem}" alt="${produto.nome}" class="modal-product-img"></div>`
    : `<div class="modal-emoji" aria-hidden="true">${produto.emoji}</div>`;

  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" aria-label="Fechar janela"><i class="fa-solid fa-xmark"></i></button>

      ${imgHtml}

      <div class="modal-header-info">
        <span class="tag-pill" style="margin-bottom: 8px;">${produto.categoria}</span>
        <h2 class="modal-title">${produto.nome}</h2>
        <p class="modal-desc">${produto.descricao}</p>
      </div>

      <div class="modal-price-row">
        <div>
          <p class="modal-price-label">${produto.preco_label}</p>
          <p class="modal-price-value">${produto.preco_formatado}</p>
        </div>
        <div style="font-size: 13px; color: var(--text-muted); text-align: right; line-height: 1.5;">
          <span><i class="fa-solid fa-check" style="color: var(--accent);"></i> Qualidade laboratorial</span><br>
          <span><i class="fa-solid fa-truck-fast" style="color: var(--accent);"></i> Envio para todo o Brasil</span>
        </div>
      </div>

      <div class="modal-actions">
        <button class="modal-btn-cart" id="modal-add-cart-btn" aria-label="Adicionar ao carrinho">
          <i class="fa-solid fa-cart-plus"></i> Adicionar ao carrinho
        </button>
        <a
          href="${waUrl}"
          target="_blank"
          rel="noopener noreferrer"
          class="modal-btn-buy"
          aria-label="Comprar agora pelo WhatsApp"
        >
          <i class="fa-brands fa-whatsapp" style="font-size: 17px;"></i> Comprar agora
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  activeModal = modal;

  requestAnimationFrame(() => modal.classList.add('open'));

  const close = () => closeProductModal();
  modal.querySelector('.modal-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', handleEscKey);

  const addCartBtn = modal.querySelector('#modal-add-cart-btn');
  addCartBtn.addEventListener('click', () => {
    addToCart(produto);
    addCartBtn.innerHTML = '<i class="fa-solid fa-check"></i> Adicionado!';
    addCartBtn.style.borderColor = 'var(--accent-wa)';
    addCartBtn.style.color = 'var(--accent-wa)';
    setTimeout(() => {
      close();
    }, 600);
  });

  modal.querySelector('.modal-close').focus();
}

function closeProductModal() {
  if (!activeModal) return;
  activeModal.classList.remove('open');
  document.removeEventListener('keydown', handleEscKey);
  activeModal.addEventListener('transitionend', () => {
    activeModal?.remove();
    activeModal = null;
  }, { once: true });
}

function handleEscKey(e) {
  if (e.key === 'Escape') closeProductModal();
}

// ─── Carrinho em LocalStorage ──────────────────────────────────────────────────
function addToCart(produto) {
  const cart = JSON.parse(localStorage.getItem('memoriarte_cart') || '[]');
  const existing = cart.find(i => i.id === produto.id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      preco_formatado: produto.preco_formatado,
      imagem: produto.imagem || '',
      emoji: produto.emoji,
      qty: 1
    });
  }

  localStorage.setItem('memoriarte_cart', JSON.stringify(cart));
  updateCartBadge();
  showCartToast(`✨ ${produto.nome} adicionado ao carrinho!`);
}

export function updateCartBadge() {
  const cart = JSON.parse(localStorage.getItem('memoriarte_cart') || '[]');
  const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);

  document.querySelectorAll('.cart-badge, .cart-count-badge, #cart-counter').forEach(badge => {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'flex' : 'none';
  });
}

function showCartToast(msg) {
  let toast = document.querySelector('.cart-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span>${msg}</span> <a href="produtos" style="text-decoration: underline; font-weight: 700; margin-left: 8px; color: #fff;">Ver produtos</a>`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

export { produtosData };
