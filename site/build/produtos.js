/**
 * Memoriarte — Páginas de produto (/produtos/<slug>)
 * Uma página estática por produto de src/data/produtos.json, gerada a partir de produto-template.html.
 * Placeholders do template: {{seo_titulo}} {{seo_descricao}} {{seo_head}} {{nome_html}} {{descricao_curta}}
 * {{categoria}} {{imagem}} {{id}} {{compra}} {{associados}}
 */
import { buildProdutoCompraHtml } from '../src/js/produtoView.js';
import { headTags, productSchema, breadcrumbSchema, truncate, escapeAttr, SITE_NAME } from './seo.js';

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Produtos associados: os indicados em `relacionados` (ids) e, depois, os da mesma categoria e os demais. */
export function produtosAssociados(produto, todos, limite = 3) {
  const outros = todos.filter(p => p.id !== produto.id);
  const indicados = (produto.relacionados || []).map(id => outros.find(p => p.id === id)).filter(Boolean);
  const mesmaCategoria = outros.filter(p => p.categoria === produto.categoria && !indicados.includes(p));
  const demais = outros.filter(p => !indicados.includes(p) && !mesmaCategoria.includes(p));
  return [...indicados, ...mesmaCategoria, ...demais].slice(0, limite);
}

export function renderProdutoPage(template, produto, todos, cardHtml) {
  const categoria = (produto.categoria_label || produto.categoria || '').split(',')[0].trim();
  const palavras = produto.nome.split(' ');
  const destaque = palavras.length > 1 ? palavras.slice(-1)[0] : produto.nome;
  const nomeHtml = palavras.length > 1
    ? `${escapeHtml(palavras.slice(0, -1).join(' '))} <span class="accent-text">${escapeHtml(destaque)}</span>`
    : `<span class="accent-text">${escapeHtml(produto.nome)}</span>`;

  const titulo = `${produto.nome} | ${SITE_NAME}`.length <= 65 ? `${produto.nome} | ${SITE_NAME}` : produto.nome;
  const descricao = truncate(produto.descricao_curta ? `${produto.descricao_curta} ${produto.descricao}` : produto.descricao);
  const path = `produtos/${produto.slug}`;

  const seoHead = headTags({
    title: titulo,
    description: descricao,
    path,
    image: produto.imagem || undefined,
    imageAlt: produto.nome,
    type: 'website',
    jsonLd: [
      productSchema(produto),
      breadcrumbSchema([['Início', ''], ['Produtos', 'produtos'], [produto.nome, path]])
    ]
  });

  const html = {
    seo_titulo: escapeHtml(titulo),
    seo_descricao: escapeAttr(descricao),
    seo_head: seoHead,
    nome_html: nomeHtml,
    nome: escapeHtml(produto.nome),
    descricao_curta: escapeHtml(produto.descricao_curta || ''),
    categoria: escapeHtml(categoria),
    imagem: escapeAttr(produto.imagem || ''),
    id: escapeAttr(produto.id),
    compra: buildProdutoCompraHtml(produto),
    associados: produtosAssociados(produto, todos).map(cardHtml).join('\n')
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in html) return html[key];
    throw new Error(`Placeholder desconhecido no template do produto: ${match}`);
  });
}
