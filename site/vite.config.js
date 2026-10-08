import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import { htmlPartialsPlugin } from './build/html-partials.js';
import { loadPosts, renderPostPage } from './build/posts.js';
import { prepararProduto } from './src/js/pricing.js';
import { headTags, organizationSchema, websiteSchema, breadcrumbSchema, productListSchema, blogSchema, sitemapXml, robotsTxt, llmsTxt, loadPages } from './build/seo.js';
import { aplicarTokens, DOCS_DIR } from './build/site-data.js';
import { buildFeatured, buildBlogCard, buildFilters } from './src/js/postCards.js';

const POSTS_DIR = resolve(__dirname, 'blog');
const POST_TEMPLATE = resolve(__dirname, 'post-template.html');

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
          <a href="blog/${post.slug}">${post.titulo}</a>
        </h3>
        <p class="post-card-excerpt">${post.resumo}</p>
        <a href="blog/${post.slug}" class="post-card-link">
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

      const produtos = JSON.parse(fs.readFileSync(produtosPath, 'utf-8')).map(prepararProduto);
      const posts = loadPosts(POSTS_DIR);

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

      // 4. Renderiza o arquivo do blog (filtros, destaques e masonry)
      if (output.includes('id="blog-grid"')) {
        const slot = (id, content) => {
          output = output.replace(
            new RegExp(`(<div id="${id}"[^>]*>)[\\s\\S]*?(</div>)`),
            (match, open, close) => `${open}\n${content}\n${close}`
          );
        };
        slot('blog-filters', buildFilters(posts));
        slot('blog-featured', buildFeatured(posts));
        slot('blog-grid', posts.slice(3).map(buildBlogCard).join('\n'));
      }

      return output;
    }
  };
}


// Substitui {{contato.*}} e {{site.*}} (src/docs/*.json) nos HTMLs, no build e no dev
function memoriarteSiteDataPlugin() {
  return {
    name: 'memoriarte-site-data',
    buildStart() {
      for (const nome of fs.readdirSync(DOCS_DIR)) this.addWatchFile(resolve(DOCS_DIR, nome));
    },
    configureServer(server) {
      server.watcher.add(DOCS_DIR);
      server.watcher.on('change', file => {
        if (file.startsWith(DOCS_DIR)) server.ws.send({ type: 'full-reload', path: '*' });
      });
    },
    transformIndexHtml: { order: 'pre', handler: html => aplicarTokens(html) }
  };
}

// sitemap.xml, robots.txt e llms.txt: gerados a partir das páginas (*.html), dos posts (blog/*.md) e dos produtos
function memoriarteSiteFilesPlugin() {
  const gerar = () => {
    const pages = loadPages(__dirname);
    const posts = loadPosts(POSTS_DIR);
    const produtos = JSON.parse(fs.readFileSync(resolve(__dirname, 'src/data/produtos.json'), 'utf-8')).map(prepararProduto);
    return {
      'sitemap.xml': { type: 'application/xml', body: sitemapXml(pages, posts) },
      'robots.txt': { type: 'text/plain', body: robotsTxt() },
      'llms.txt': { type: 'text/plain', body: llmsTxt(pages, posts, produtos) }
    };
  };
  let config;
  return {
    name: 'memoriarte-site-files',
    configResolved(resolved) { config = resolved; },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const arquivo = gerar()[(req.url || '').split('?')[0].replace(/^\//, '')];
        if (!arquivo) return next();
        res.setHeader('Content-Type', arquivo.type + '; charset=utf-8');
        res.end(arquivo.body);
      });
    },
    closeBundle() {
      if (config.command !== 'build') return;
      const outDir = resolve(config.root, config.build.outDir);
      for (const [nome, { body }] of Object.entries(gerar())) fs.writeFileSync(resolve(outDir, nome), body);
      console.log('[memoriarte-site-files] sitemap.xml, robots.txt e llms.txt gerados');
    }
  };
}

// Injeta canonical, Open Graph, Twitter Cards e JSON-LD nas páginas principais (título e descrição vêm do próprio HTML)
function memoriarteSeoPlugin() {
  const pegar = (html, re) => (re.exec(html)?.[1] || '').replace(/&amp;/g, '&');
  return {
    name: 'memoriarte-seo',
    transformIndexHtml(html, ctx) {
      const pagina = (ctx.filename || '').split(/[\\/]/).pop();
      const title = pegar(html, /<title>([^<]*)<\/title>/);
      const description = pegar(html, /<meta name="description" content="([^"]*)">/);
      const posts = loadPosts(POSTS_DIR);
      const produtos = JSON.parse(fs.readFileSync(resolve(__dirname, 'src/data/produtos.json'), 'utf-8')).map(prepararProduto);

      const paginas = {
        'index.html': { path: '', jsonLd: [organizationSchema(), websiteSchema()] },
        'produtos.html': {
          path: 'produtos',
          jsonLd: [productListSchema(produtos), breadcrumbSchema([['Início', ''], ['Produtos', 'produtos']])]
        },
        'blog.html': {
          path: 'blog',
          jsonLd: [blogSchema(posts), breadcrumbSchema([['Início', ''], ['Blog', 'blog']])]
        }
      };
      const cfg = paginas[pagina];
      if (!cfg || !title) return html;
      return html.replace('</head>', `  ${headTags({ title, description, ...cfg })}\n</head>`);
    }
  };
}

// Gera uma página estática por post (dist/blog/<slug>.html) a partir de post-template.html + blog/*.md
function memoriartePostsPlugin() {
  let config;
  const relatedFor = (post, posts) =>
    posts.filter(p => p.slug !== post.slug).slice(0, 3).map(buildBlogCard).join('\n');

  return {
    name: 'memoriarte-posts',
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      this.addWatchFile(POST_TEMPLATE);
      for (const name of fs.readdirSync(POSTS_DIR)) this.addWatchFile(resolve(POSTS_DIR, name));
    },
    // Dev: /blog/<slug> renderiza o template na hora
    configureServer(server) {
      server.watcher.add(POSTS_DIR);
      const reload = file => {
        if (file.startsWith(POSTS_DIR) || file === POST_TEMPLATE) server.ws.send({ type: 'full-reload', path: '*' });
      };
      server.watcher.on('change', reload);
      server.watcher.on('add', reload);
      server.middlewares.use(async (req, res, next) => {
        const match = (req.url || '').split('?')[0].match(/^\/blog\/([a-z0-9-]+)\/?$/);
        if (!match) return next();
        try {
          const posts = loadPosts(POSTS_DIR);
          const post = posts.find(p => p.slug === match[1]);
          if (!post) return next();
          const html = renderPostPage(fs.readFileSync(POST_TEMPLATE, 'utf8'), post, relatedFor(post, posts));
          res.setHeader('Content-Type', 'text/html');
          res.end(await server.transformIndexHtml(req.url, html));
        } catch (error) {
          next(error);
        }
      });
    },
    closeBundle() {
      if (config.command !== 'build') return;
      const outDir = resolve(config.root, config.build.outDir);
      const builtTemplate = resolve(outDir, 'post-template.html');
      const template = fs.readFileSync(builtTemplate, 'utf8');
      const posts = loadPosts(POSTS_DIR);
      fs.mkdirSync(resolve(outDir, 'blog'), { recursive: true });
      for (const post of posts) {
        fs.writeFileSync(resolve(outDir, 'blog', post.slug + '.html'), renderPostPage(template, post, relatedFor(post, posts)));
      }
      fs.rmSync(builtTemplate);
      console.log('[memoriarte-posts] ' + posts.length + ' postagens geradas em dist/blog/');
    },
  };
}

export default defineConfig({
  root: '.',
  base: './',
  plugins: [htmlPartialsPlugin(resolve(__dirname, 'src/partials')), memoriarteSiteDataPlugin(), memoriarteStaticBuildPlugin(), memoriarteSeoPlugin(), memoriartePostsPlugin(), memoriarteSiteFilesPlugin()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        produtos: resolve(__dirname, 'produtos.html'),
        blog: resolve(__dirname, 'blog.html'),
        'post-template': POST_TEMPLATE,
      },
    },
  },
  // O CSS importa imagens de ../assets (pasta do repositório): libera no dev server
  server: { fs: { allow: ['..'] } },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
