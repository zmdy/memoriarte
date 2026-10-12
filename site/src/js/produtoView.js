/**
 * Memoriarte — Bloco de compra da página de produto (HTML)
 * Módulo puro: usado no build (vite.config.js / build/produtos.js, para o HTML estático e SEO)
 * e no navegador (produtos.js liga galeria, quantidade e botões sobre este mesmo HTML).
 */
import { faixasParaExibir } from './pricing.js';

const escapar = valor => String(valor)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function fotosDoProduto(produto) {
  const fotos = produto.galeria && produto.galeria.length ? produto.galeria : [produto.imagem];
  return fotos.filter(Boolean);
}

/** Galeria + informações de compra (preço, quantidade, carrinho e WhatsApp). */
export function buildProdutoCompraHtml(produto) {
  const fotos = fotosDoProduto(produto);
  const nome = escapar(produto.nome);
  const faixas = faixasParaExibir(produto);

  return `
      <div class="modal-gallery-col">
        <div class="modal-main-image-wrap">
          <img src="${escapar(fotos[0] || '')}" alt="${nome}" class="modal-main-image" id="produto-imagem-ativa">
          <button type="button" class="gallery-arrow gallery-prev" data-gallery-step="-1" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left"></i></button>
          <button type="button" class="gallery-arrow gallery-next" data-gallery-step="1" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <div class="modal-thumbnail-strip">
          <div class="modal-thumbnails">
          ${fotos.map((foto, index) => `
            <button type="button" class="modal-thumb ${index === 0 ? 'active' : ''}" data-index="${index}" aria-label="Ver foto ${index + 1}" aria-pressed="${index === 0}">
              <img src="${escapar(foto)}" alt="${nome} foto ${index + 1}" loading="lazy">
            </button>
          `).join('')}
          </div>
        </div>
      </div>

      <div class="modal-info-col">
        <span class="modal-product-badge">${escapar(produto.badge || 'PRODUÇÃO ARTESANAL')}</span>

        ${produto.rating ? `
        <div class="modal-rating-row">
          <div class="modal-stars">
            <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
          </div>
          <span><strong>${produto.rating}</strong> (${produto.reviews_count} avaliações de clientes)</span>
        </div>` : ''}

        <p class="modal-product-description">${produto.descricao}</p>

        <div class="modal-purchase-row">
          <div class="modal-price-group">
            <div class="modal-price-display">
              <span class="modal-current-price" id="modal-display-price">${produto.preco_formatado}</span>
              ${produto.preco_original_formatado ? `<span class="modal-original-price" id="modal-display-original">${produto.preco_original_formatado}</span>` : ''}
              ${produto.desconto_badge ? `<span class="modal-discount" id="modal-display-discount">${produto.desconto_badge}</span>` : ''}
            </div>
            <small class="modal-unit-price" id="modal-unit-price" hidden></small>
            ${faixas.length > 1 ? `<small class="modal-tiers">${faixas.map(f => `${f.rotulo}: <strong>${f.valor}</strong>`).join(' · ')}</small>` : ''}
          </div>

          <div class="modal-qty-group">
            <h5>Quantidade</h5>
            <div class="modal-quantity-detail">
              <div class="modal-qty-control">
                <button type="button" class="qty-btn" id="btn-qty-minus" aria-label="Diminuir quantidade">−</button>
                <input type="text" class="qty-input" id="input-product-qty" value="1 ${escapar(produto.unidade_label || 'un.')}" readonly aria-label="Quantidade">
                <button type="button" class="qty-btn" id="btn-qty-plus" aria-label="Aumentar quantidade">+</button>
              </div>
              ${produto.detalhe_kit ? `<p class="modal-kit-detail"><i class="fa-regular fa-images" aria-hidden="true"></i>${produto.detalhe_kit}</p>` : ''}
            </div>
          </div>
        </div>

        <div class="modal-button-group">
          <button type="button" class="btn-add-to-cart" id="btn-modal-add-cart">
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
      </div>`;
}
