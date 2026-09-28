/**
 * Memoriarte — Módulo de Blog
 * Renderiza cards de posts a partir do JSON
 */

import postsData from '../data/posts.json';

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
          <a href="post.html?slug=${post.slug}">${post.titulo}</a>
        </h3>
        <p class="post-card-excerpt">${post.resumo}</p>
        <a href="post.html?slug=${post.slug}" class="post-card-link">
          Ler artigo →
        </a>
      </div>
    </article>
  `;
}

// ─── Renderizar single post ───────────────────────────────────────────────────
export function renderSinglePost(slug) {
  // Se não encontrar pelo slug, usa o primeiro post como padrão amigável
  const post = postsData.find(p => p.slug === slug) || postsData[0];
  if (!post) return;

  // Atualiza título da aba
  document.title = `${post.titulo} — Blog Memoriarte`;

  // Hero do Post
  const heroMeta = document.querySelector('.post-hero-meta');
  const heroTitle = document.querySelector('.post-hero-title');

  if (heroMeta) {
    heroMeta.innerHTML = `
      <span class="tag-pill">${post.categoria}</span>
      <span>${post.leitura_min} min de leitura</span>
      <span>·</span>
      <time datetime="${post.data}">${post.data_formatada}</time>
    `;
  }

  if (heroTitle) {
    heroTitle.textContent = post.titulo;
  }

  // Conteúdo do Post
  const bodyEl = document.querySelector('.post-body-content');
  if (bodyEl) {
    const paragraphs = post.conteudo
      .split('\n\n')
      .filter(p => p.trim())
      .map(p => `<p>${p.trim()}</p>`)
      .join('\n');
    bodyEl.innerHTML = paragraphs;
  }
}

export { postsData };
