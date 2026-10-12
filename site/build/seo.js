/**
 * Memoriarte — SEO: tags de <head>, dados estruturados (JSON-LD), sitemap, robots e llms.txt.
 * Módulo Node usado pelo vite.config.js e por build/posts.js (build e `npm run dev`).
 *
 * Domínio, nome e imagem padrão vêm de src/docs/site.json (SITE_URL no ambiente sobrescreve);
 * telefone, e-mail, endereço e redes vêm de src/docs/contato.json.
 */
import fs from 'node:fs';
import { resolve, basename } from 'node:path';
import { loadSite, loadContato, whatsappUrl, enderecoTexto } from './site-data.js';

export const SITE_NAME = loadSite().nome;

export const escapeAttr = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const absUrl = path => {
  if (/^https?:/.test(path)) return path;
  const base = loadSite().url;
  const limpo = String(path).replace(/^\.?\//, '');
  return limpo ? `${base}/${limpo}` : `${base}/`;
};

/** Corta no limite sem quebrar palavra (descrições ficam até ~160 caracteres). */
export function truncate(texto, limite = 160) {
  const t = String(texto).replace(/\s+/g, ' ').trim();
  if (t.length <= limite) return t;
  return t.slice(0, limite - 1).replace(/\s+\S*$/, '') + '…';
}

const jsonLdTag = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** Tags de <head> para uma página. `path`: '' (home), 'produtos', 'blog/slug'. */
export function headTags({ title, description, path, image, imageAlt, type = 'website', extra = '', jsonLd = [], noindex = false }) {
  const site = loadSite();
  const url = absUrl(path);
  const img = absUrl(image || site.imagem_padrao);
  return [
    `<link rel="canonical" href="${url}">`,
    noindex
      ? `<meta name="robots" content="noindex, follow">`
      : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">`,
    `<meta name="theme-color" content="#c97c54">`,
    `<meta property="og:locale" content="${site.idioma.replace('-', '_')}">`,
    `<meta property="og:site_name" content="${escapeAttr(site.nome)}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    `<meta property="og:description" content="${escapeAttr(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:alt" content="${escapeAttr(imageAlt || site.nome)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(description)}">`,
    `<meta name="twitter:image" content="${img}">`,
    extra,
    ...jsonLd.map(jsonLdTag)
  ].filter(Boolean).join('\n  ');
}

// ─── Schema.org ────────────────────────────────────────────────────────────────
export function organizationSchema() {
  const site = loadSite();
  const c = loadContato();
  const redes = Object.values(c.redes || {}).filter(Boolean);
  const e = c.endereco;
  const telefone = c.telefone || (c.whatsapp ? `+${c.whatsapp}` : '');
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'Store'],
    '@id': `${site.url}/#organization`,
    name: site.nome,
    url: `${site.url}/`,
    logo: absUrl(site.logo),
    image: absUrl(site.imagem_padrao),
    description: site.descricao,
    ...(c.email && { email: c.email }),
    ...(telefone && { telephone: telefone }),
    ...(redes.length && { sameAs: redes }),
    ...(c.horario_atendimento && { openingHours: c.horario_atendimento }),
    address: {
      '@type': 'PostalAddress',
      ...(e.rua && { streetAddress: [e.rua, e.bairro].filter(Boolean).join(', ') }),
      addressLocality: e.cidade,
      addressRegion: e.estado,
      ...(e.cep && { postalCode: e.cep }),
      addressCountry: e.pais || 'BR'
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      url: whatsappUrl(c),
      availableLanguage: 'pt-BR',
      ...(c.email && { email: c.email })
    },
    areaServed: 'BR',
    priceRange: '$$'
  };
}

export const websiteSchema = () => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${site.url}/#website`,
    name: site.nome,
    url: `${site.url}/`,
    inLanguage: site.idioma,
    publisher: { '@id': `${site.url}/#organization` }
  };
};

export const breadcrumbSchema = itens => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: itens.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: absUrl(path)
  }))
});

/** FAQPage a partir dos blocos <details class="faq-item"> do HTML (o texto visível é a fonte única). */
export function faqSchemaFromHtml(html) {
  const limpar = s => s.replace(/<[^>]+>/g, '').replace(/&ldquo;|&rdquo;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const itens = [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>\s*<div class="faq-answer">([\s\S]*?)<\/div>\s*<\/details>/g)]
    .map(m => ({ '@type': 'Question', name: limpar(m[1]), acceptedAnswer: { '@type': 'Answer', text: limpar(m[2]) } }));
  if (!itens.length) return null;
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: itens };
}

export const aboutPageSchema = ({ title, description, path }) => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: title,
    description,
    url: absUrl(path),
    inLanguage: site.idioma,
    isPartOf: { '@id': `${site.url}/#website` },
    about: { '@id': `${site.url}/#organization` }
  };
};

export const productListSchema = produtos => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: produtos.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: p.nome,
        description: p.descricao_curta || p.descricao,
        sku: p.sku,
        image: [p.imagem, ...(p.galeria || [])].filter(Boolean).map(absUrl),
        brand: { '@type': 'Brand', name: site.nome },
        category: p.categoria_label,
        offers: {
          '@type': 'Offer',
          url: absUrl('produtos'),
          priceCurrency: 'BRL',
          price: p.preco.toFixed(2),
          availability: 'https://schema.org/InStock',
          seller: { '@id': `${site.url}/#organization` }
        }
      }
    }))
  };
};

/** Product de uma página de produto (/produtos/<slug>). */
export const productSchema = p => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nome,
    description: p.descricao_curta || p.descricao,
    sku: p.sku,
    image: [p.imagem, ...(p.galeria || [])].filter(Boolean).map(absUrl),
    brand: { '@type': 'Brand', name: site.nome },
    category: p.categoria_label,
    offers: {
      '@type': 'Offer',
      url: absUrl(`produtos/${p.slug}`),
      priceCurrency: 'BRL',
      price: p.preco.toFixed(2),
      availability: 'https://schema.org/InStock',
      seller: { '@id': `${site.url}/#organization` }
    }
  };
};

export const blogSchema = posts => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${site.url}/blog#blog`,
    name: 'Blog Memoriarte',
    url: absUrl('blog'),
    inLanguage: site.idioma,
    publisher: { '@id': `${site.url}/#organization` },
    blogPost: posts.map(p => ({
      '@type': 'BlogPosting',
      headline: p.titulo,
      url: absUrl(`blog/${p.slug}`),
      datePublished: p.data,
      image: absUrl(p.imagem || site.imagem_padrao)
    }))
  };
};

export const postSchema = post => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.titulo,
    description: post.resumo,
    image: absUrl(post.imagem || site.imagem_padrao),
    datePublished: post.data,
    dateModified: post.atualizado || post.data,
    inLanguage: site.idioma,
    articleSection: post.categoria,
    keywords: post.tags.join(', '),
    wordCount: post.conteudo.split(/\s+/).length,
    mainEntityOfPage: { '@type': 'WebPage', '@id': absUrl(`blog/${post.slug}`) },
    author: { '@type': 'Organization', name: site.nome, url: `${site.url}/` },
    publisher: {
      '@type': 'Organization',
      name: site.nome,
      logo: { '@type': 'ImageObject', url: absUrl(site.logo) }
    }
  };
};

export const arquivoSchema = post => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: post.titulo,
    description: post.resumo,
    url: absUrl(`arquivos/${post.slug}`),
    image: absUrl(post.imagem || site.imagem_padrao),
    datePublished: post.data,
    dateModified: post.atualizado || post.data,
    inLanguage: site.idioma,
    isAccessibleForFree: true,
    genre: post.categoria,
    keywords: post.tags.join(', '),
    ...(post.formato && { encodingFormat: post.formato }),
    author: { '@type': 'Organization', name: site.nome, url: `${site.url}/` },
    publisher: { '@type': 'Organization', name: site.nome, logo: { '@type': 'ImageObject', url: absUrl(site.logo) } }
  };
};

export const arquivosSchema = arquivos => {
  const site = loadSite();
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Arquivos gratuitos para gráficas e ateliês',
    url: absUrl('arquivos'),
    inLanguage: site.idioma,
    isPartOf: { '@id': `${site.url}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: arquivos.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: absUrl(`arquivos/${a.slug}`), name: a.titulo }))
    }
  };
};

// ─── Páginas do site (descobertas nos HTMLs da raiz) ───────────────────────────
// Prioridade e frequência padrão; páginas novas entram automaticamente com os valores genéricos.
const PADROES = {
  index: { prioridade: 1.0, frequencia: 'weekly' },
  produtos: { prioridade: 0.9, frequencia: 'weekly' },
  blog: { prioridade: 0.8, frequencia: 'weekly' },
  arquivos: { prioridade: 0.8, frequencia: 'weekly' },
  sobre: { prioridade: 0.7, frequencia: 'monthly' }
};

/** [{ arquivo, path, title, description, prioridade, frequencia }] a partir dos *.html da raiz. */
export function loadPages(root = process.cwd()) {
  return fs.readdirSync(root)
    .filter(f => f.endsWith('.html') && !f.endsWith('-template.html'))
    .map(arquivo => {
      const html = fs.readFileSync(resolve(root, arquivo), 'utf8');
      const nome = basename(arquivo, '.html');
      const padrao = PADROES[nome] || { prioridade: 0.5, frequencia: 'monthly' };
      const indexar = !/<meta name="robots" content="[^"]*noindex/i.test(html);
      return {
        arquivo,
        path: nome === 'index' ? '' : nome,
        title: (/<title>([^<]*)<\/title>/.exec(html)?.[1] || '').replace(/&amp;/g, '&'),
        description: (/<meta name="description" content="([^"]*)">/.exec(html)?.[1] || '').replace(/&amp;/g, '&'),
        indexar,
        ...padrao
      };
    })
    .sort((a, b) => b.prioridade - a.prioridade);
}

const indexaveis = posts => posts.filter(p => p.indexar);

// ─── Sitemap, robots e llms.txt (gerados no build e servidos no dev) ───────────
export function sitemapXml(pages, posts, arquivos = [], produtos = []) {
  const hoje = new Date().toISOString().slice(0, 10);
  const lista = indexaveis(posts);
  const maisRecente = lista.reduce((a, p) => (p.atualizado || p.data) > a ? (p.atualizado || p.data) : a, '');
  const urls = [
    ...pages.filter(p => p.indexar).map(p => [p.path, p.frequencia, p.prioridade.toFixed(1), p.path === 'blog' ? (maisRecente || hoje) : hoje]),
    ...produtos.map(p => [`produtos/${p.slug}`, 'weekly', '0.8', hoje]),
    ...lista.map(p => [`blog/${p.slug}`, p.sitemap_frequencia || 'monthly', (p.sitemap_prioridade || 0.7).toString(), p.atualizado || p.data]),
    ...indexaveis(arquivos).map(p => [`arquivos/${p.slug}`, p.sitemap_frequencia || 'monthly', (p.sitemap_prioridade || 0.6).toString(), p.atualizado || p.data])
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, freq, prio, lastmod]) => `  <url>
    <loc>${absUrl(path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${prio}</priority>
  </url>`).join('\n')}
</urlset>
`;
}

export const robotsTxt = () => `User-agent: *
Allow: /

Sitemap: ${absUrl('sitemap.xml')}
`;

/** llms.txt (https://llmstxt.org): resumo do site em Markdown para modelos de linguagem. */
export function llmsTxt(pages, posts, produtos = [], arquivos = []) {
  const site = loadSite();
  const c = loadContato();
  const item = (titulo, path, desc) => `- [${titulo}](${absUrl(path)})${desc ? `: ${desc}` : ''}`;
  const contato = [
    c.whatsapp && `- WhatsApp: ${whatsappUrl(c)}`,
    c.email && `- E-mail: ${c.email}`,
    c.telefone && `- Telefone: ${c.telefone}`,
    enderecoTexto(c) && `- Local: ${enderecoTexto(c)}`,
    c.horario_atendimento && `- Atendimento: ${c.horario_atendimento}`,
    ...Object.entries(c.redes || {}).filter(([, url]) => url).map(([rede, url]) => `- ${rede[0].toUpperCase()}${rede.slice(1)}: ${url}`)
  ].filter(Boolean);

  return `# ${site.nome}

> ${site.descricao}

## Páginas
${pages.filter(p => p.indexar).map(p => item(p.title, p.path, p.description)).join('\n')}

## Produtos
${produtos.map(p => item(p.nome, `produtos/${p.slug}`, `${p.descricao_curta} A partir de ${p.preco_formatado}.`)).join('\n')}

## Blog
${indexaveis(posts).map(p => item(p.titulo, `blog/${p.slug}`, p.llms || p.resumo)).join('\n')}
${indexaveis(arquivos).length ? `\n## Arquivos gratuitos\n${indexaveis(arquivos).map(p => item(p.titulo, `arquivos/${p.slug}`, p.llms || p.resumo)).join('\n')}\n` : ''}
## Contato
${contato.join('\n')}
`;
}
