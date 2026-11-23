import { defineConfig } from 'vite';
import { resolve, basename } from 'path';
import fs from 'fs';
import { htmlPartialsPlugin } from './build/html-partials.js';
import { loadPosts, renderPostPage, BLOG_SECTION, ARQUIVOS_SECTION } from './build/posts.js';
import { prepararProduto } from './src/js/pricing.js';
import { renderProdutoPage } from './build/produtos.js';
import { headTags, organizationSchema, websiteSchema, breadcrumbSchema, productListSchema, blogSchema, arquivosSchema, faqSchemaFromHtml, aboutPageSchema, sitemapXml, robotsTxt, llmsTxt, loadPages } from './build/seo.js';
import { aplicarTokens, DOCS_DIR, loadSite } from './build/site-data.js';
import { itensPorPagina, paginar, buildPagination } from './src/js/pagination.js';
import { buildFeatured, buildBlogCard, buildArquivoCard, buildFilters } from './src/js/postCards.js';

const POSTS_DIR = resolve(__dirname, 'blog');
const POST_TEMPLATE = resolve(__dirname, 'post-template.html');
const ARQUIVOS_DIR = resolve(__dirname, 'arquivos');
const ARQUIVO_TEMPLATE = resolve(__dirname, 'arquivo-template.html');
const PRODUTO_TEMPLATE = resolve(__dirname, 'produto-template.html');

// Função auxiliar para cards de produtos padrão (Shop Grid)
function generateProductCardHtml(p) {
  const imgTag = p.imagem
    ? `<img src="${p.imagem}" alt="${p.nome}" loading="lazy">`
    : `<span aria-hidden="true">${p.emoji}</span>`;
  const segunda = p.imagem && p.galeria && p.galeria[1];
  const altTag = segunda && segunda !== p.imagem
    ? `<img class="product-card-img-alt" src="${segunda}" alt="" loading="lazy" aria-hidden="true">`
    : '';
  const badgeHtml = p.badge
    ? `<div class="product-tag"><span class="badge bg-secondary">${p.badge}</span></div>`
    : (p.desconto_pct ? `<div class="product-tag"><span class="badge bg-primary">${p.desconto_pct}% OFF</span></div>` : '');

  const waText = encodeURIComponent(`Olá! Gostaria de saber mais sobre o produto ${p.nome}.`);

  return `
    <div class="col-6 col-xl-4 col-lg-4 col-md-6 col-sm-6 m-b30">
      <div class="shop-card style-1" data-id="${p.id}">
        <div class="dz-media">
          <a href="produtos/${p.slug}" aria-label="Ver detalhes de ${p.nome}">
            ${imgTag}${altTag}
          </a>
          <div class="shop-meta">
            <a href="produtos/${p.slug}" class="btn btn-secondary btn-md btn-rounded" aria-label="Ver detalhes de ${p.nome}">
              <i class="fa-solid fa-eye d-md-none d-block"></i>
              <span class="d-md-block d-none">Ver detalhes</span>
            </a>
            <a href="https://wa.me/5531988888888?text=${waText}" class="btn btn-primary meta-icon header-wa-link" target="_blank" rel="noopener noreferrer" title="Comprar pelo WhatsApp" aria-label="Comprar ${p.nome} pelo WhatsApp">
              <i class="fa-brands fa-whatsapp"></i>
            </a>
          </div>
        </div>
        <div class="dz-content">
          <span class="product-category text-muted text-uppercase font-12">${p.categoria}</span>
          <h5 class="title"><a href="produtos/${p.slug}">${p.nome}</a></h5>
          <h5 class="price text-primary">${p.preco_formatado}</h5>
        </div>
        ${badgeHtml}
      </div>
    </div>`;
}

// Função auxiliar para cards da Home no padrão Ecommex (fashion-card)
function generateFashionCardHtml(p) {
  const badgeHtml = p.badge
    ? `<span class="fashion-card__badge position-absolute rounded-pill bg-orange-600 text-white">${p.badge}</span>`
    : (p.desconto_pct ? `<span class="fashion-card__badge position-absolute rounded-pill bg-orange-600 text-white">-${p.desconto_pct}%</span>` : '');
  const waText = encodeURIComponent(`Olá! Gostaria de pedir o produto ${p.nome}.`);

  return `
    <div class="fashion-card fashion-card--furniture fashion-card--jewel" data-id="${p.id}">
      <div class="fashion-card__thumb position-relative overflow-hidden tw-rounded-xl bg-slate-25">
        <a href="produtos/${p.slug}" class="d-block w-100 h-100" aria-label="Ver detalhes de ${p.nome}">
          <img src="${p.imagem}" alt="${p.nome}" class="w-100 h-100 object-fit-cover" loading="lazy">
        </a>
        ${badgeHtml}
        <div class="fashion-card__actions position-absolute d-flex flex-column">
          <a href="produtos/${p.slug}" class="fashion-card__action" aria-label="Ver detalhes de ${p.nome}"><i class="ph ph-eye"></i></a>
          <a href="https://wa.me/5531988888888?text=${waText}" class="fashion-card__action header-wa-link" target="_blank" rel="noopener noreferrer" aria-label="Pedir ${p.nome} no WhatsApp"><i class="ph ph-whatsapp-logo"></i></a>
        </div>
        <a href="produtos/${p.slug}" class="fashion-card__cart position-absolute d-inline-flex align-items-center justify-content-center tw-gap-2 bg-white rounded-pill text-main-600 font-heading fw-semibold">
          <i class="ph ph-eye tw-text-base"></i>
          Ver Detalhes
        </a>
      </div>
      <div class="fashion-card__body text-center">
        <h2 class="fashion-card__name fw-semibold text-slate-800 line-clamp-1 h3">
          <a href="produtos/${p.slug}" class="hover-text-main-600">${p.nome}</a>
        </h2>
        <div class="d-flex align-items-center justify-content-center tw-gap-1">
          <span class="fashion-card__stars d-flex align-items-center text-yellow-600" role="img" aria-label="Avaliação 5.0">
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
            <i class="ph-fill ph-star"></i>
          </span>
          <span class="fashion-card__count text-slate-600">(${p.reviews_count || 82})</span>
        </div>
        <div class="fashion-card__meta d-flex align-items-center justify-content-center">
          <span class="d-inline-flex align-items-center tw-gap-2 text-slate-800">
            <span class="fashion-card__stock bg-green-600"></span>
            Em estoque
          </span>
          <span class="fashion-card__dot"></span>
          <span class="d-inline-flex align-items-baseline tw-gap-1">
            ${p.precos?.preco_original ? `<del class="text-slate-500">${p.precos.preco_original}</del>` : ''}
            <span class="text-orange-600 fw-bold price-val">${p.preco_formatado}</span>
          </span>
        </div>
      </div>
    </div>`;
}

// Função auxiliar que gera o HTML do card do post idêntico ao JS do cliente com URL amigável
// Cards do blog na home: o mesmo card da página do blog (src/js/postCards.js)
const generatePostCardHtml = buildBlogCard;

// Plugin Vite para Renderização Estática (SSG) no momento do build
function memoriarteStaticBuildPlugin() {
  return {
    name: 'memoriarte-static-build',
    transformIndexHtml(html) {
      const produtosPath = resolve(__dirname, 'src/data/produtos.json');

      const produtos = JSON.parse(fs.readFileSync(produtosPath, 'utf-8')).map(prepararProduto);
      const posts = loadPosts(POSTS_DIR);

      let output = html;

      // 1. Renderiza produtos na Home no formato Ecommex fashion-card
      if (output.includes('id="home-products-grid"')) {
        const homeCards = produtos.slice(0, 6).map(generateFashionCardHtml).join('\n');
        output = output.replace(
          /(<div [^>]*id="home-products-grid"[^>]*>)[\s\S]*?(<\/div>)/,
          `$1\n${homeCards}\n$2`
        );
      }

      // 2. Renderiza produtos na página de Produtos
      if (output.includes('id="produtos-grid"')) {
        const allCards = produtos.map(generateProductCardHtml).join('\n');
        output = output.replace(
          /(<div [^>]*id="produtos-grid"[^>]*>)[\s\S]*?(<\/div>)/,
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
        const pagBlog = paginar(posts.slice(3), 1, itensPorPagina(loadSite()));
        slot('blog-grid', pagBlog.itens.map(buildBlogCard).join('\n'));
        slot('blog-pagination', buildPagination(pagBlog.totalPaginas, 1));
      }

      // 5. Renderiza o arquivo de downloads (filtros + masonry)
      if (output.includes('id="arquivos-grid"')) {
        const arquivos = loadPosts(ARQUIVOS_DIR);
        const slot = (id, content) => {
          output = output.replace(
            new RegExp(`(<div id="${id}"[^>]*>)[\\s\\S]*?(</div>)`),
            (match, open, close) => `${open}\n${content}\n${close}`
          );
        };
        slot('arquivos-filters', buildFilters(arquivos));
        const pagArq = paginar(arquivos, 1, itensPorPagina(loadSite()));
        slot('arquivos-grid', pagArq.itens.map(buildArquivoCard).join('\n'));
        slot('arquivos-pagination', buildPagination(pagArq.totalPaginas, 1));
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
    const arquivos = loadPosts(ARQUIVOS_DIR);
    const produtos = JSON.parse(fs.readFileSync(resolve(__dirname, 'src/data/produtos.json'), 'utf-8')).map(prepararProduto);
    return {
      'sitemap.xml': { type: 'application/xml', body: sitemapXml(pages, posts, arquivos, produtos) },
      'robots.txt': { type: 'text/plain', body: robotsTxt() },
      'llms.txt': { type: 'text/plain', body: llmsTxt(pages, posts, produtos, arquivos) }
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
          jsonLd: [productListSchema(produtos), faqSchemaFromHtml(html), breadcrumbSchema([['Início', ''], ['Produtos', 'produtos']])].filter(Boolean)
        },
        'arquivos.html': {
          path: 'arquivos',
          jsonLd: [arquivosSchema(loadPosts(ARQUIVOS_DIR)), faqSchemaFromHtml(html), breadcrumbSchema([['Início', ''], ['Arquivos gratuitos', 'arquivos']])].filter(Boolean)
        },
        'sobre.html': {
          path: 'sobre',
          jsonLd: [
            aboutPageSchema({ title, description, path: 'sobre' }),
            faqSchemaFromHtml(html),
            breadcrumbSchema([['Início', ''], ['Quem somos', 'sobre']])
          ].filter(Boolean)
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

// Gera uma página estática por item de uma coleção (pasta de .md + template HTML):
//   blog/*.md      + post-template.html    → dist/blog/<slug>.html
//   arquivos/*.md  + arquivo-template.html → dist/arquivos/<slug>.html
function memoriarteCollectionPlugin({ name, dir, template, base, section, card }) {
  let config;
  const templateName = basename(template);
  const relatedFor = (item, items) =>
    items.filter(p => p.slug !== item.slug).slice(0, 3).map(card).join('\n');

  return {
    name,
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      this.addWatchFile(template);
      for (const file of fs.readdirSync(dir)) this.addWatchFile(resolve(dir, file));
    },
    // Dev: /<base>/<slug> renderiza o template na hora
    configureServer(server) {
      server.watcher.add(dir);
      const reload = file => {
        if (file.startsWith(dir) || file === template) server.ws.send({ type: 'full-reload', path: '*' });
      };
      server.watcher.on('change', reload);
      server.watcher.on('add', reload);
      const rota = new RegExp(`^/${base}/([a-z0-9-]+)/?$`);
      server.middlewares.use(async (req, res, next) => {
        const match = (req.url || '').split('?')[0].match(rota);
        if (!match) return next();
        try {
          const items = loadPosts(dir);
          const item = items.find(p => p.slug === match[1]);
          if (!item) return next();
          const html = renderPostPage(fs.readFileSync(template, 'utf8'), item, relatedFor(item, items), section);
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
      const builtTemplate = resolve(outDir, templateName);
      const html = fs.readFileSync(builtTemplate, 'utf8');
      const items = loadPosts(dir);
      fs.mkdirSync(resolve(outDir, base), { recursive: true });
      for (const item of items) {
        fs.writeFileSync(resolve(outDir, base, item.slug + '.html'), renderPostPage(html, item, relatedFor(item, items), section));
      }
      fs.rmSync(builtTemplate);
      console.log(`[${name}] ${items.length} páginas geradas em dist/${base}/`);
    },
  };
}

// Gera uma página estática por produto: src/data/produtos.json + produto-template.html → dist/produtos/<slug>.html
function memoriarteProdutosPlugin() {
  const template = PRODUTO_TEMPLATE;
  const dataFile = resolve(__dirname, 'src/data/produtos.json');
  let config;
  const carregar = () => JSON.parse(fs.readFileSync(dataFile, 'utf-8')).map(prepararProduto);
  const cardHtml = p => generateProductCardHtml(p);

  return {
    name: 'memoriarte-produtos',
    configResolved(resolved) { config = resolved; },
    buildStart() {
      this.addWatchFile(template);
      this.addWatchFile(dataFile);
    },
    // Dev: /produtos/<slug> renderiza o template na hora
    configureServer(server) {
      server.watcher.add(dataFile);
      const reload = file => {
        if (file === dataFile || file === template) server.ws.send({ type: 'full-reload', path: '*' });
      };
      server.watcher.on('change', reload);
      server.middlewares.use(async (req, res, next) => {
        const match = (req.url || '').split('?')[0].match(/^\/produtos\/([a-z0-9-]+)\/?$/);
        if (!match) return next();
        try {
          const todos = carregar();
          const produto = todos.find(p => p.slug === match[1]);
          if (!produto) return next();
          const html = renderProdutoPage(fs.readFileSync(template, 'utf8'), produto, todos, cardHtml);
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
      const built = resolve(outDir, basename(template));
      const html = fs.readFileSync(built, 'utf8');
      const todos = carregar();
      fs.mkdirSync(resolve(outDir, 'produtos'), { recursive: true });
      for (const produto of todos) {
        fs.writeFileSync(resolve(outDir, 'produtos', produto.slug + '.html'), renderProdutoPage(html, produto, todos, cardHtml));
      }
      fs.rmSync(built);
      console.log(`[memoriarte-produtos] ${todos.length} páginas geradas em dist/produtos/`);
    }
  };
}

// Fallback sem configuração de servidor: cada página (sobre.html, blog.html...) também vira <pagina>/index.html.
// Assim /sobre → /sobre/ funciona em qualquer Apache ou nginx padrão (a URL sem barra é tratada por .htaccess/nginx.conf).
// O <base href="../"> mantém os caminhos relativos dos assets e dos links.
function memoriarteDirectoryIndexPlugin() {
  let config;
  return {
    name: 'memoriarte-directory-index',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) { config = resolved; },
    closeBundle: {
      order: 'post',
      handler() {
        const outDir = resolve(config.root, config.build.outDir);
        const paginas = fs.readdirSync(outDir).filter(nome => nome.endsWith('.html') && nome !== 'index.html');
        for (const nome of paginas) {
          const html = fs.readFileSync(resolve(outDir, nome), 'utf8');
          const pasta = resolve(outDir, basename(nome, '.html'));
          fs.mkdirSync(pasta, { recursive: true });
          const comBase = /<base\s/i.test(html) ? html : html.replace(/<head>/i, '<head>\n  <base href="../">');
          fs.writeFileSync(resolve(pasta, 'index.html'), comBase);
        }
        // páginas internas (blog/<slug>, arquivos/<slug>, produtos/<slug>): base dois níveis acima
        let internas = 0;
        for (const secao of ['blog', 'arquivos', 'produtos']) {
          const dir = resolve(outDir, secao);
          if (!fs.existsSync(dir)) continue;
          for (const nome of fs.readdirSync(dir).filter(n => n.endsWith('.html') && n !== 'index.html')) {
            const pasta = resolve(dir, basename(nome, '.html'));
            fs.mkdirSync(pasta, { recursive: true });
            fs.writeFileSync(resolve(pasta, 'index.html'), fs.readFileSync(resolve(dir, nome), 'utf8').replace('<base href="../">', '<base href="../../">'));
            internas++;
          }
        }
        console.log(`[memoriarte-directory-index] ${paginas.length} páginas e ${internas} páginas internas também em <pasta>/index.html`);
      }
    }
  };
}

export default defineConfig({
  root: '.',
  base: './',
  plugins: [htmlPartialsPlugin(resolve(__dirname, 'src/partials')), memoriarteSiteDataPlugin(), memoriarteStaticBuildPlugin(), memoriarteSeoPlugin(), memoriarteCollectionPlugin({ name: 'memoriarte-posts', dir: POSTS_DIR, template: POST_TEMPLATE, base: 'blog', section: BLOG_SECTION, card: buildBlogCard }),
    memoriarteCollectionPlugin({ name: 'memoriarte-arquivos', dir: ARQUIVOS_DIR, template: ARQUIVO_TEMPLATE, base: 'arquivos', section: ARQUIVOS_SECTION, card: buildArquivoCard }),
    memoriarteProdutosPlugin(),
    memoriarteSiteFilesPlugin(),
    memoriarteDirectoryIndexPlugin()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        produtos: resolve(__dirname, 'produtos.html'),
        blog: resolve(__dirname, 'blog.html'),
        arquivos: resolve(__dirname, 'arquivos.html'),
        sobre: resolve(__dirname, 'sobre.html'),
        'post-template': POST_TEMPLATE,
        'arquivo-template': ARQUIVO_TEMPLATE,
        'produto-template': PRODUTO_TEMPLATE,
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
