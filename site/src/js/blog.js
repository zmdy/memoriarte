/**
 * Memoriarte — Módulo de Blog
 * Renderiza cards de posts a partir do JSON com URLs amigáveis
 */

import { parsePost, sortPosts } from './postParser.js';
import { buildFeatured, buildBlogCard, buildFilters } from './postCards.js';

// Um arquivo por post em /blog/<slug>.md
const arquivos = import.meta.glob('../../blog/*.md', { query: '?raw', import: 'default', eager: true });
const postsData = sortPosts(
  Object.entries(arquivos).map(([caminho, raw]) =>
    parsePost(raw, caminho.split('/').pop().replace(/\.md$/, ''))
  )
);

// ─── Renderizar grid de posts ─────────────────────────────────────────────────
export function renderPosts(containerSelector, options = {}) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  const { limite = null } = options;

  let posts = postsData;
  if (limite) posts = posts.slice(0, limite);

  if (container.children.length === 0) {
    container.innerHTML = posts.map(post => buildPostCard(post)).join('');
  }
}

// ─── Card HTML ────────────────────────────────────────────────────────────────
function buildPostCard(post) {
  const imgTag = post.imagem
    ? `<img src="${post.imagem}" alt="${post.titulo}" loading="lazy">`
    : `<span aria-hidden="true">📷</span>`;

  return `
    <article class="post-card reveal visible">
      <div class="post-card-img">
        ${imgTag}
      </div>
      <div class="post-card-body">
        <div class="post-card-meta">
          <span class="post-card-cat">${post.categoria}</span>
          <span>·</span>
          <span>${post.leitura_min} min de leitura</span>
          <span>·</span>
          <time datetime="${post.data}">${post.data_formatada}</time>
        </div>
        <h3 class="post-card-title">
          <a href="blog/${post.slug}">${post.titulo}</a>
        </h3>
        <p class="post-card-excerpt">${post.resumo}</p>
        <a href="blog/${post.slug}" class="post-card-link">
          Ler artigo <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    </article>
  `;
}

// ─── Arquivo do blog: destaques + masonry com filtro por categoria e busca ───────
const normalizar = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function initBlogArchive() {
  const filtros = document.querySelector('#blog-filters');
  const busca = document.querySelector('#blog-search');
  const destaque = document.querySelector('#blog-featured');
  const grid = document.querySelector('#blog-grid');
  const cabecalho = document.querySelector('#blog-more-head');
  const vazio = document.querySelector('#blog-empty');
  if (!grid) return;

  const estado = { categoria: 'Todos', termo: '' };

  function render() {
    const filtrando = estado.categoria !== 'Todos' || estado.termo !== '';
    const termo = normalizar(estado.termo);
    const lista = !filtrando ? postsData.slice(3) : postsData.filter(p =>
      (estado.categoria === 'Todos' || p.categoria === estado.categoria) &&
      (!termo || normalizar([p.titulo, p.resumo, p.categoria, ...p.tags].join(' ')).includes(termo))
    );

    // Sem filtro: 3 posts em destaque e o restante no masonry. Com filtro: só os resultados.
    destaque.innerHTML = filtrando ? '' : buildFeatured(postsData);
    destaque.hidden = filtrando;
    grid.innerHTML = lista.map(buildBlogCard).join('');
    cabecalho.hidden = filtrando || lista.length === 0;
    vazio.hidden = lista.length > 0 || !filtrando;
    filtros.innerHTML = buildFilters(postsData, estado.categoria);
  }

  filtros.addEventListener('click', e => {
    const botao = e.target.closest('[data-categoria]');
    if (!botao) return;
    estado.categoria = botao.dataset.categoria;
    render();
  });
  busca.addEventListener('input', () => {
    estado.termo = busca.value.trim();
    render();
  });

  render();
}

export { postsData };
