import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import { htmlPartialsPlugin } from './build/html-partials.js';

// Função auxiliar que gera o HTML do card de produto idêntico ao JS do cliente
function generateProductCardHtml(p) {
  const imgTag = p.imagem
    ? `<img src="${p.imagem}" alt="${p.nome}" loading="lazy">`
    : `<span aria-hidden="true">${p.emoji}</span>`;

  return `
    <article class="product-card reveal" data-id="${p.id}" role="button" tabindex="0" aria-label="Ver detalhes de ${p.nome}">
      <div class="product-card-img">
        ${imgTag}
      </div>
      <div class="product-card-body">
        <p class="product-card-cat">${p.categoria}</p>
        <h3 class="product-card-name">${p.nome}</h3>
        <p class="product-card-desc">${p.descricao_curta}</p>
        <div class="product-card-footer">
          <div class="product-price">
            <span>${p.preco_label}</span>
            <strong>${p.preco_formatado}</strong>
          </div>
          <button class="product-card-btn" aria-label="Ver detalhes de ${p.nome}">
            Ver mais <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </article>`;
}

// Função auxiliar que gera o HTML do card do post idêntico ao JS do cliente com URL amigável
function generatePostCardHtml(post) {
  const imgTag = post.imagem
    ? `<img src="${post.imagem}" alt="${post.titulo}" loading="lazy">`
    : `<span aria-hidden="true">📷</span>`;

  return `
    <article class="post-card reveal">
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
          <a href="post?slug=${post.slug}">${post.titulo}</a>
        </h3>
        <p class="post-card-excerpt">${post.resumo}</p>
        <a href="post?slug=${post.slug}" class="post-card-link">
          Ler artigo <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    </article>`;
}

// Plugin Vite para Renderização Estática (SSG) no momento do build
function memoriarteStaticBuildPlugin() {
  return {
    name: 'memoriarte-static-build',
    transformIndexHtml(html) {
      const produtosPath = resolve(__dirname, 'src/data/produtos.json');
      const postsPath = resolve(__dirname, 'src/data/posts.json');

      const produtos = JSON.parse(fs.readFileSync(produtosPath, 'utf-8'));
      const posts = JSON.parse(fs.readFileSync(postsPath, 'utf-8'));

      let output = html;

      // 1. Renderiza produtos na Home
      if (output.includes('id="home-products-grid"')) {
        const homeCards = produtos.slice(0, 6).map(generateProductCardHtml).join('\n');
        output = output.replace(
          /(<div id="home-products-grid"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${homeCards}\n$2`
        );
      }

      // 2. Renderiza produtos na página de Produtos
      if (output.includes('id="produtos-grid"')) {
        const allCards = produtos.map(generateProductCardHtml).join('\n');
        output = output.replace(
          /(<div id="produtos-grid"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${allCards}\n$2`
        );
      }

      // 3. Renderiza posts na Home
      if (output.includes('id="home-blog-grid"')) {
        const homePosts = posts.slice(0, 3).map(generatePostCardHtml).join('\n');
        output = output.replace(
          /(<div id="home-blog-grid"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${homePosts}\n$2`
        );
      }

      // 4. Renderiza posts na página Blog
      if (output.includes('id="blog-grid"')) {
        const allPosts = posts.map(generatePostCardHtml).join('\n');
        output = output.replace(
          /(<div id="blog-grid"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${allPosts}\n$2`
        );
      }

      // 5. Renderiza posts relacionados na página Post
      if (output.includes('id="related-posts"')) {
        const related = posts.slice(0, 3).map(generatePostCardHtml).join('\n');
        output = output.replace(
          /(<div id="related-posts"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${related}\n$2`
        );
      }

      return output;
    }
  };
}

export default defineConfig({
  root: '.',
  base: './',
  plugins: [htmlPartialsPlugin(resolve(__dirname, 'src/partials')), memoriarteStaticBuildPlugin()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        produtos: resolve(__dirname, 'produtos.html'),
        blog: resolve(__dirname, 'blog.html'),
        post: resolve(__dirname, 'post.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
