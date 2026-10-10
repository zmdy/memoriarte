import fs from 'node:fs';
import { resolve, basename } from 'node:path';
import { parsePost, sortPosts, renderPostBody } from '../src/js/postParser.js';
import { loadContato, whatsappUrl } from './site-data.js';
import { headTags, postSchema, arquivoSchema, breadcrumbSchema, truncate, escapeAttr, SITE_NAME } from './seo.js';

/** Coleções renderizadas com o mesmo mecanismo: pasta .md → página estática por item. */
export const BLOG_SECTION = { base: 'blog', nome: 'Blog', schema: postSchema };
export const ARQUIVOS_SECTION = { base: 'arquivos', nome: 'Arquivos gratuitos', schema: arquivoSchema };

/** Lê todos os blog/*.md (um arquivo por post) e devolve os posts do mais novo ao mais antigo. */
export function loadPosts(directory) {
  const posts = fs.readdirSync(directory)
    .filter(name => name.endsWith('.md'))
    .map(name => parsePost(fs.readFileSync(resolve(directory, name), 'utf8'), basename(name, '.md')));
  return sortPosts(posts);
}

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Preenche post-template.html com os dados de um post.
 * Placeholders: {{titulo}} {{resumo}} {{categoria}} {{data}} {{data_formatada}}
 * {{leitura_min}} {{slug}} {{imagem}} (escapados) e {{capa}} {{conteudo}} {{cta}} {{relacionados}} (HTML).
 */
/** Card final de CTA, vindo do front-matter do post (cta_*). */
function renderCta(cta) {
  const link = cta.link === 'whatsapp' ? whatsappUrl(loadContato()) : cta.link;
  const externo = /^https?:/.test(link);
  const titulo = escapeHtml(cta.titulo).replace(/\*(.+?)\*/g, '<span class="accent-text">$1</span>');
  return `<aside class="post-cta" aria-label="Chamada do Ateliê">
        <span class="post-cta-icon" aria-hidden="true"><i class="${escapeHtml(cta.icone)}"></i></span>
        <div class="post-cta-text">
          <p class="post-cta-eyebrow">${escapeHtml(cta.eyebrow)}</p>
          <h3 class="post-cta-title">${titulo}</h3>
          <p>${escapeHtml(cta.texto)}</p>
        </div>
        <a href="${escapeHtml(link)}" class="btn btn-primary"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(cta.botao)} <i class="fa-solid fa-arrow-right"></i></a>
      </aside>`;
}

export function renderPostPage(template, post, relatedHtml, section = BLOG_SECTION) {
  const capa = post.imagem
    ? `<figure class="post-cover"><img src="${escapeHtml(post.imagem)}" alt="${escapeHtml(post.titulo)}"></figure>`
    : '';
  const destaque = post.titulo_destaque ? escapeHtml(post.titulo_destaque) : escapeHtml(post.titulo.split(' ').slice(-1)[0]);
  const tituloHtml = escapeHtml(post.titulo).replace(destaque, `<span class="accent-text">${destaque}</span>`);
  const titulo = post.seo_titulo || (`${post.titulo} | ${SITE_NAME}`.length <= 65 ? `${post.titulo} | ${SITE_NAME}` : post.titulo);
  const descricao = truncate(post.seo_descricao || post.resumo);
  const seoHead = headTags({
    title: titulo,
    description: descricao,
    path: `${section.base}/${post.slug}`,
    image: post.imagem || undefined,
    imageAlt: post.titulo,
    type: 'article',
    noindex: !post.indexar,
    extra: [
      `<meta property="article:published_time" content="${post.data}">`,
      `<meta property="article:modified_time" content="${post.atualizado || post.data}">`,
      `<meta property="article:section" content="${escapeAttr(post.categoria)}">`,
      ...post.tags.map(t => `<meta property="article:tag" content="${escapeAttr(t)}">`)
    ].join('\n  '),
    jsonLd: [
      section.schema(post),
      breadcrumbSchema([['Início', ''], [section.nome, section.base], [post.titulo, `${section.base}/${post.slug}`]])
    ]
  });
  const html = {
    seo_titulo: escapeHtml(titulo),
    seo_descricao: escapeHtml(descricao),
    seo_head: seoHead,
    titulo_html: tituloHtml,
    meta_extra: [
      post.formato && `<span><i class="fa-regular fa-file" aria-hidden="true"></i> ${escapeHtml(post.formato)}</span>`,
      post.tamanho && `<span><i class="fa-solid fa-weight-hanging" aria-hidden="true"></i> ${escapeHtml(post.tamanho)}</span>`
    ].filter(Boolean).join('\n        '),
    capa,
    cta: renderCta(post.cta),
    conteudo: renderPostBody(post.conteudo),
    relacionados: relatedHtml,
  };
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in html) return html[key];
    if (key in post) return escapeHtml(post[key]);
    throw new Error(`Placeholder desconhecido no template do post: ${match}`);
  });
}
