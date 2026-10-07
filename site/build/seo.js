/**
 * Memoriarte — SEO: tags de <head>, dados estruturados (JSON-LD), sitemap e robots.
 * Módulo Node usado pelo vite.config.js e por build/posts.js.
 *
 * Domínio de produção: defina SITE_URL no ambiente ao gerar o build
 * (ex.: SITE_URL=https://www.seudominio.com.br npm run build).
 */

export const SITE_URL = (process.env.SITE_URL || 'https://www.memoriarte.com.br').replace(/\/+$/, '');
export const SITE_NAME = 'Ateliê Memoriarte';
export const DEFAULT_IMAGE = 'assets/friends.jpg';
export const LOGO = 'logo-horizontal.svg';

export const escapeAttr = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const absUrl = path => {
  if (/^https?:/.test(path)) return path;
  const limpo = String(path).replace(/^\.?\//, '');
  return limpo ? `${SITE_URL}/${limpo}` : `${SITE_URL}/`;
};

/** Corta no limite sem quebrar palavra (descrições ficam até ~160 caracteres). */
export function truncate(texto, limite = 160) {
  const t = String(texto).replace(/\s+/g, ' ').trim();
  if (t.length <= limite) return t;
  return t.slice(0, limite - 1).replace(/\s+\S*$/, '') + '…';
}

const jsonLdTag = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** Tags de <head> para uma página. `path`: '' (home), 'produtos', 'blog/slug'. */
export function headTags({ title, description, path, image = DEFAULT_IMAGE, imageAlt = SITE_NAME, type = 'website', extra = '', jsonLd = [] }) {
  const url = absUrl(path);
  const img = absUrl(image);
  return [
    `<link rel="canonical" href="${url}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">`,
    `<meta name="theme-color" content="#c97c54">`,
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    `<meta property="og:description" content="${escapeAttr(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:alt" content="${escapeAttr(imageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(description)}">`,
    `<meta name="twitter:image" content="${img}">`,
    extra,
    ...jsonLd.map(jsonLdTag)
  ].filter(Boolean).join('\n  ');
}

// ─── Schema.org ────────────────────────────────────────────────────────────────
export const organizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'Store'],
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: absUrl(LOGO),
  image: absUrl(DEFAULT_IMAGE),
  description: 'Ateliê de decorações afetivas em Belo Horizonte: revelação de fotos, polaroids, foto-ímãs, álbuns, quadros e journals personalizados.',
  address: { '@type': 'PostalAddress', addressLocality: 'Belo Horizonte', addressRegion: 'MG', addressCountry: 'BR' },
  areaServed: 'BR',
  priceRange: '$$'
});

export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: 'pt-BR',
  publisher: { '@id': `${SITE_URL}/#organization` }
});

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

export const productListSchema = produtos => ({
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
      brand: { '@type': 'Brand', name: SITE_NAME },
      category: p.categoria_label,
      offers: {
        '@type': 'Offer',
        url: absUrl('produtos'),
        priceCurrency: 'BRL',
        price: p.preco.toFixed(2),
        availability: 'https://schema.org/InStock',
        seller: { '@id': `${SITE_URL}/#organization` }
      }
    }
  }))
});

export const blogSchema = posts => ({
  '@context': 'https://schema.org',
  '@type': 'Blog',
  '@id': `${SITE_URL}/blog#blog`,
  name: 'Blog Memoriarte',
  url: absUrl('blog'),
  inLanguage: 'pt-BR',
  publisher: { '@id': `${SITE_URL}/#organization` },
  blogPost: posts.map(p => ({
    '@type': 'BlogPosting',
    headline: p.titulo,
    url: absUrl(`blog/${p.slug}`),
    datePublished: p.data,
    image: absUrl(p.imagem || DEFAULT_IMAGE)
  }))
});

export const postSchema = post => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.titulo,
  description: post.resumo,
  image: absUrl(post.imagem || DEFAULT_IMAGE),
  datePublished: post.data,
  dateModified: post.atualizado || post.data,
  inLanguage: 'pt-BR',
  articleSection: post.categoria,
  keywords: post.tags.join(', '),
  wordCount: post.conteudo.split(/\s+/).length,
  mainEntityOfPage: { '@type': 'WebPage', '@id': absUrl(`blog/${post.slug}`) },
  author: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
  publisher: {
    '@type': 'Organization',
    name: SITE_NAME,
    logo: { '@type': 'ImageObject', url: absUrl(LOGO) }
  }
});

// ─── Sitemap e robots ──────────────────────────────────────────────────────────
export function sitemapXml(posts) {
  const hoje = new Date().toISOString().slice(0, 10);
  const maisRecente = posts.reduce((a, p) => (p.atualizado || p.data) > a ? (p.atualizado || p.data) : a, '');
  const urls = [
    ['', 'weekly', '1.0', hoje],
    ['produtos', 'weekly', '0.9', hoje],
    ['blog', 'weekly', '0.8', maisRecente || hoje],
    ...posts.map(p => [`blog/${p.slug}`, 'monthly', '0.7', p.atualizado || p.data])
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

Sitemap: ${SITE_URL}/sitemap.xml
`;
