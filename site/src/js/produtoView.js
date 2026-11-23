/**
 * Memoriarte — Bloco de compra da página de produto (HTML)
 * Padrão Pixio product-full-width.html
 * Módulo puro: usado no build (build/produtos.js, para o HTML estático e SEO) e no navegador
 * (produtos.js liga galeria, quantidade e botões sobre este mesmo HTML).
 */
import { faixasParaExibir } from './pricing.js';

const escapar = valor => String(valor)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function fotosDoProduto(produto) {
  const fotos = produto.galeria && produto.galeria.length ? produto.galeria : [produto.imagem];
  return fotos.filter(Boolean);
}

const ESTRELAS = '<i class="fa-solid fa-star text-warning" aria-hidden="true"></i>'.repeat(5);

/** Galeria + informações de compra no layout Pixio product-full-width */
export function buildProdutoCompraHtml(produto) {
  const fotos = fotosDoProduto(produto);
  const nome = escapar(produto.nome);
  const faixas = faixasParaExibir(produto);
  const selos = produto.selos || [];

  return `
      <!-- Coluna da Esquerda: Galeria do Produto -->
      <div class="col-lg-6 col-md-12 mb-4">
        <div class="dz-product-detail sticky-top style-3 produto-galeria">
          <div class="dz-media mb-3 rounded-4 overflow-hidden shadow-sm position-relative text-center bg-white p-2">
            <img src="${escapar(fotos[0] || '')}" alt="${nome}" id="produto-imagem-ativa" class="img-fluid w-100 rounded-3" style="object-fit: cover; aspect-ratio: 1/1; max-height: 520px;">
            ${fotos.length > 1 ? `
            <button type="button" class="produto-seta produto-seta--prev" data-gallery-step="-1" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="produto-seta produto-seta--next" data-gallery-step="1" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>` : ''}
          </div>
          ${fotos.length > 1 ? `
          <div class="produto-miniaturas d-flex gap-2 flex-wrap" role="group" aria-label="Fotos do produto">
            ${fotos.map((foto, index) => `
            <button type="button" class="produto-miniatura${index === 0 ? ' active' : ''}" data-index="${index}" aria-label="Ver foto ${index + 1}" aria-pressed="${index === 0}">
              <img src="${escapar(foto)}" alt="${nome}, foto ${index + 1}" loading="lazy">
            </button>`).join('')}
          </div>` : ''}
        </div>
      </div>

      <!-- Coluna da Direita: Detalhes, Preço, Quantidade e Checkout -->
      <div class="col-lg-6 col-md-12 mb-4">
        <div class="dz-product-detail style-2 bg-transparent produto-info ps-lg-4">
          <div class="dz-content">
            <span class="badge bg-secondary mb-2 text-uppercase font-12">${escapar(produto.badge || 'PRODUÇÃO ARTESANAL')}</span>
            <h1 class="title mb-2 text-dark" style="font-size: clamp(1.8rem, 2.5vw, 2.4rem); font-weight: 600;">${nome}</h1>

            ${produto.rating ? `
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="font-14" aria-hidden="true">${ESTRELAS}</span>
              <span class="font-14 text-muted"><strong>${produto.rating}</strong> (${produto.reviews_count} avaliações de clientes)</span>
            </div>` : ''}

            <p class="para-text text-muted mb-4" style="line-height: 1.6; font-size: 15px;">${produto.descricao}</p>

            <div class="meta-content mb-4 d-flex align-items-baseline gap-3 flex-wrap">
              <div>
                <span class="price text-primary font-weight-bold" style="font-size: 2.2rem; font-family: var(--font-accent);" id="modal-display-price">${produto.preco_formatado}</span>
                ${produto.preco_original_formatado ? `<s class="text-muted ms-2 font-18" id="modal-display-original">${produto.preco_original_formatado}</s>` : ''}
              </div>
              ${produto.desconto_badge ? `<span class="badge bg-primary" id="modal-display-discount">${produto.desconto_badge}</span>` : ''}
              <p class="produto-preco-unidade text-muted font-13 w-100 mt-1 m-0" id="modal-unit-price" hidden></p>
            </div>

            ${faixas.length > 1 ? `
            <div class="mb-4 p-3 rounded-3" style="background: var(--bg-card);">
              <span class="font-13 font-weight-bold text-dark d-block mb-2">Descontos progressivos por quantidade:</span>
              <ul class="d-flex gap-2 flex-wrap list-unstyled m-0 p-0 font-13 text-muted" aria-label="Preços por quantidade">
                ${faixas.map(f => `<li class="p-2 bg-white rounded border"><span>${f.rotulo}: </span><strong class="text-primary">${f.valor}</strong></li>`).join('')}
              </ul>
            </div>` : ''}

            <div class="product-num mb-4">
              <label class="form-label font-14 font-weight-bold text-dark d-block mb-2">Quantidade</label>
              <div class="d-flex align-items-center gap-3">
                <div class="produto-qtd d-flex align-items-center border rounded-3 bg-white p-1" style="width: fit-content;">
                  <button type="button" id="btn-qty-minus" class="btn btn-sm btn-light border-0" aria-label="Diminuir quantidade" style="width: 36px; height: 36px; font-size: 18px; font-weight: bold;">−</button>
                  <input type="text" id="input-product-qty" value="1 ${escapar(produto.unidade_label || 'un.')}" readonly aria-label="Quantidade" class="form-control text-center border-0 bg-transparent" style="width: 90px; font-weight: 600;">
                  <button type="button" id="btn-qty-plus" class="btn btn-sm btn-light border-0" aria-label="Aumentar quantidade" style="width: 36px; height: 36px; font-size: 18px; font-weight: bold;">+</button>
                </div>
                ${produto.detalhe_kit ? `<span class="text-muted font-13"><i class="fa-regular fa-images me-1"></i> ${produto.detalhe_kit}</span>` : ''}
              </div>
            </div>

            <div class="btn-group-buy d-flex flex-wrap gap-3 mb-4">
              <button type="button" class="btn btn-secondary btn-lg" id="btn-modal-add-cart">
                <i class="fa-solid fa-cart-shopping me-2"></i> Adicionar ao carrinho
              </button>
              <a href="#" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-lg header-wa-link" id="btn-modal-buy-wpp" style="background-color: var(--accent-wa); border-color: var(--accent-wa); color: #fff;">
                <i class="fa-brands fa-whatsapp me-2"></i> Comprar no WhatsApp
              </a>
            </div>

            ${selos.length ? `
            <ul class="produto-selos d-flex flex-column gap-2 list-unstyled pt-3 border-top mb-0" style="font-size: 14px;">
              ${selos.map(selo => `<li class="d-flex align-items-center gap-2"><i class="${selo.icon} text-primary" aria-hidden="true"></i> <span>${selo.texto}</span></li>`).join('')}
            </ul>` : ''}

          </div>
        </div>
      </div>`;
}
