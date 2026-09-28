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

  // Se o container estiver vazio ou se foi forçado um re-render (ex: filtro por categoria)
  if (container.children.length === 0 || forceReRender) {
    container.innerHTML = produtos.map(produto => buildProductCard(produto)).join('');
  }

  // Vincular eventos de clique em todos os cards (suporta SSR/build estático e renderização via JS)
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
          <button class="product-card-btn" aria-label="Ver ${produto.nome}">
            Ver mais ›
          </button>
        </div>
      </div>
    </article>
  `;
}

// ─── Vincular Eventos de Clique ───────────────────────────────────────────────
function bindProductCards(container) {
  container.querySelectorAll('.product-card').forEach(card => {
    // Evitar múltiplos listeners se já foi vinculado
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
  // Remove modal anterior se houver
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
      <button class="modal-close" aria-label="Fechar janela">&times;</button>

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
        <div style="font-size: 13px; color: var(--text-muted); text-align: right;">
          <span>✓ Qualidade laboratorial</span><br>
          <span>✓ Envio para todo o Brasil</span>
        </div>
      </div>

      <div class="modal-actions">
        <button class="modal-btn-cart" id="modal-add-cart-btn" aria-label="Adicionar ao carrinho">
          🛒 Adicionar ao carrinho
        </button>
        <a
          href="${waUrl}"
          target="_blank"
          rel="noopener noreferrer"
          class="modal-btn-buy"
          aria-label="Comprar agora pelo WhatsApp"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
          </svg>
          Comprar agora
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  activeModal = modal;

  // Abrir com animação suave
  requestAnimationFrame(() => modal.classList.add('open'));

  // Fechamento
  const close = () => closeProductModal();
  modal.querySelector('.modal-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', handleEscKey);

  // Adicionar ao carrinho
  const addCartBtn = modal.querySelector('#modal-add-cart-btn');
  addCartBtn.addEventListener('click', () => {
    addToCart(produto);
    addCartBtn.textContent = '✓ Adicionado!';
    addCartBtn.style.borderColor = 'var(--accent-green)';
    addCartBtn.style.color = 'var(--accent-green)';
    setTimeout(() => {
      close();
    }, 600);
  });

  // Foco no botão de fechar para acessibilidade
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

  document.querySelectorAll('.cart-count-badge').forEach(badge => {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'inline-flex' : 'none';
  });
}

function showCartToast(msg) {
  let toast = document.querySelector('.cart-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span>${msg}</span> <a href="produtos.html" style="text-decoration: underline; font-weight: 700; margin-left: 8px; color: #fff;">Ver produtos</a>`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

export { produtosData };
