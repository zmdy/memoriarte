/**
 * Memoriarte — Bloco de compra da página de produto (HTML)
 * Módulo puro: usado no build (build/produtos.js, para o HTML estático e SEO) e no navegador
 * (produtos.js liga galeria, quantidade e botões sobre este mesmo HTML).
 * Usa os componentes padrão do site: .tag-pill, .btn, .btn-primary, .btn-wa e .highlight-icon.
 */
import { faixasParaExibir } from './pricing.js';

const escapar = valor => String(valor)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function fotosDoProduto(produto) {
  const fotos = produto.galeria && produto.galeria.length ? produto.galeria : [produto.imagem];
  return fotos.filter(Boolean);
}

const ESTRELAS = '<i class="fa-solid fa-star" aria-hidden="true"></i>'.repeat(5);

/** Galeria + informações de compra (preço, quantidade, carrinho e WhatsApp). */
export function buildProdutoCompraHtml(produto) {
  const fotos = fotosDoProduto(produto);
  const nome = escapar(produto.nome);
  const faixas = faixasParaExibir(produto);
  const selos = produto.selos || [];

  return `
      <div class="produto-galeria">
        <div class="produto-foto">
          <img src="${escapar(fotos[0] || '')}" alt="${nome}" id="produto-imagem-ativa">
          ${fotos.length > 1 ? `
          <button type="button" class="produto-seta produto-seta--prev" data-gallery-step="-1" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
          <button type="button" class="produto-seta produto-seta--next" data-gallery-step="1" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>` : ''}
        </div>
        ${fotos.length > 1 ? `
        <div class="produto-miniaturas" role="group" aria-label="Fotos do produto">
          ${fotos.map((foto, index) => `
          <button type="button" class="produto-miniatura${index === 0 ? ' active' : ''}" data-index="${index}" aria-label="Ver foto ${index + 1}" aria-pressed="${index === 0}">
            <img src="${escapar(foto)}" alt="${nome}, foto ${index + 1}" loading="lazy">
          </button>`).join('')}
        </div>` : ''}
      </div>

      <div class="produto-info">
        <p class="tag-pill tag-pill--blue"><i class="fh fh-pictures-folder-memories" aria-hidden="true"></i> ${escapar(produto.badge || 'Produção artesanal')}</p>

        ${produto.rating ? `
        <p class="produto-avaliacao">
          <span class="produto-estrelas" aria-hidden="true">${ESTRELAS}</span>
          <span><strong>${produto.rating}</strong> · ${produto.reviews_count} avaliações de clientes</span>
        </p>` : ''}

        <p class="produto-descricao">${produto.descricao}</p>

        <div class="produto-preco">
          <div class="produto-preco-linha">
            <strong class="produto-preco-atual" id="modal-display-price">${produto.preco_formatado}</strong>
            ${produto.preco_original_formatado ? `<s class="produto-preco-original" id="modal-display-original">${produto.preco_original_formatado}</s>` : ''}
            ${produto.desconto_badge ? `<span class="produto-desconto" id="modal-display-discount">${produto.desconto_badge}</span>` : ''}
          </div>
          <p class="produto-preco-unidade" id="modal-unit-price" hidden></p>
          ${faixas.length > 1 ? `
          <ul class="produto-faixas" aria-label="Preços por quantidade">
            ${faixas.map(f => `<li><span>${f.rotulo}</span><strong>${f.valor}</strong></li>`).join('')}
          </ul>` : ''}
        </div>

        <div class="produto-quantidade">
          <span class="produto-rotulo">Quantidade</span>
          <div class="produto-quantidade-linha">
            <div class="produto-qtd">
              <button type="button" id="btn-qty-minus" aria-label="Diminuir quantidade">−</button>
              <input type="text" id="input-product-qty" value="1 ${escapar(produto.unidade_label || 'un.')}" readonly aria-label="Quantidade">
              <button type="button" id="btn-qty-plus" aria-label="Aumentar quantidade">+</button>
            </div>
            ${produto.detalhe_kit ? `<p class="produto-kit"><i class="fa-regular fa-images" aria-hidden="true"></i> ${produto.detalhe_kit}</p>` : ''}
          </div>
        </div>

        <div class="produto-acoes">
          <button type="button" class="btn btn-primary" id="btn-modal-add-cart">
            <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i> Adicionar ao carrinho
          </button>
          <a href="#" target="_blank" rel="noopener noreferrer" class="btn btn-wa" id="btn-modal-buy-wpp">
            <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Comprar no WhatsApp
          </a>
        </div>

        ${selos.length ? `
        <ul class="produto-selos">
          ${selos.map(selo => `<li><span class="highlight-icon"><i class="${selo.icon}" aria-hidden="true"></i></span><span>${selo.texto}</span></li>`).join('')}
        </ul>` : ''}

        <ul class="produto-servicos">
          <li><i class="fa-solid fa-truck" aria-hidden="true"></i><div><strong>Envio para todo o Brasil</strong><small>Com carinho e segurança</small></div></li>
          <li><i class="fa-regular fa-credit-card" aria-hidden="true"></i><div><strong>Pagamento seguro</strong><small>Opções confirmadas via WhatsApp</small></div></li>
          <li><i class="fa-regular fa-heart" aria-hidden="true"></i><div><strong>Feito com carinho em BH</strong><small>Produção artesanal</small></div></li>
        </ul>
      </div>`;
}
