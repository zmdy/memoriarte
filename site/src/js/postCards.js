/**
 * Memoriarte — HTML dos cards do arquivo do blog (/blog)
 * Módulo puro: usado no build (SSG) e no navegador (filtros).
 */

const img = post => post.imagem
  ? `<img src="${post.imagem}" alt="${post.titulo}" loading="lazy">`
  : '';

const meta = post => `
  <span><i class="fa-regular fa-clock" aria-hidden="true"></i> ${post.leitura_min} min de leitura</span>
  <span><i class="fa-regular fa-calendar" aria-hidden="true"></i> <time datetime="${post.data}">${post.data_formatada}</time></span>`;

/** Card com imagem de fundo. `large` mostra resumo e "Ler artigo". */
function buildFeatureCard(post, large) {
  return `
    <a class="feature-card${large ? ' feature-card--lg' : ''}" href="blog/${post.slug}">
      ${img(post)}
      <div class="feature-card-body">
        <span class="blog-pill">${post.categoria}</span>
        <h3 class="feature-card-title">${post.titulo}</h3>
        ${large
          ? `<p class="feature-card-excerpt">${post.resumo}</p>
        <span class="feature-card-more">Ler artigo <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>`
          : `<div class="feature-card-meta">${meta(post)}</div>`}
      </div>
    </a>`;
}

/** Destaque: 1 card grande + até 2 menores empilhados. */
export function buildFeatured(posts) {
  if (!posts.length) return '';
  const [first, ...side] = posts.slice(0, 3);
  return `
    <div class="blog-featured${side.length ? '' : ' blog-featured--single'}">
      ${buildFeatureCard(first, true)}
      ${side.length ? `<div class="blog-featured-side">${side.map(p => buildFeatureCard(p, false)).join('')}</div>` : ''}
    </div>`;
}

/** Card do grid masonry: imagem com categoria, título e metadados. */
export function buildBlogCard(post) {
  return `
    <article class="blog-card">
      <a class="blog-card-img" href="blog/${post.slug}" tabindex="-1" aria-hidden="true">
        ${img(post)}
        <span class="blog-pill">${post.categoria}</span>
      </a>
      <div class="blog-card-body">
        <h3 class="blog-card-title"><a href="blog/${post.slug}">${post.titulo}</a></h3>
        <div class="blog-card-meta">${meta(post)}</div>
      </div>
    </article>`;
}

/** Card de um arquivo gratuito (grid masonry de /arquivos). */
export function buildArquivoCard(post) {
  const formato = post.formato ? `<span><i class="fa-regular fa-file" aria-hidden="true"></i> ${post.formato}</span>` : '';
  return `
    <article class="blog-card arquivo-card">
      <a class="blog-card-img" href="arquivos/${post.slug}" tabindex="-1" aria-hidden="true">
        ${img(post)}
        <span class="blog-pill">${post.categoria}</span>
      </a>
      <div class="blog-card-body">
        <h3 class="blog-card-title"><a href="arquivos/${post.slug}">${post.titulo}</a></h3>
        <p class="blog-card-excerpt">${post.resumo}</p>
        <div class="blog-card-meta">${formato}<span><i class="fa-regular fa-calendar" aria-hidden="true"></i> <time datetime="${post.data}">${post.data_formatada}</time></span></div>
      </div>
    </article>`;
}

/** Botões de categoria (Todos + categorias existentes, na ordem de aparição). */
export function buildFilters(posts, ativa = 'Todos') {
  const categorias = ['Todos', ...new Set(posts.map(p => p.categoria))];
  return categorias
    .map(c => `<button type="button" class="blog-filter${c === ativa ? ' is-active' : ''}" data-categoria="${c}" aria-pressed="${c === ativa}">${c}</button>`)
    .join('');
}
