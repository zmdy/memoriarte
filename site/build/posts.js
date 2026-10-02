import fs from 'node:fs';
import { resolve, basename } from 'node:path';
import { parsePost, sortPosts, renderPostBody } from '../src/js/postParser.js';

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
  const externo = /^https?:/.test(cta.link);
  const titulo = escapeHtml(cta.titulo).replace(/\*(.+?)\*/g, '<span class="accent-text">$1</span>');
  return `<aside class="post-cta" aria-label="Chamada do Ateliê">
        <span class="post-cta-icon" aria-hidden="true"><i class="${escapeHtml(cta.icone)}"></i></span>
        <div class="post-cta-text">
          <p class="post-cta-eyebrow">${escapeHtml(cta.eyebrow)}</p>
          <h3 class="post-cta-title">${titulo}</h3>
          <p>${escapeHtml(cta.texto)}</p>
        </div>
        <a href="${escapeHtml(cta.link)}" class="btn btn-primary"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(cta.botao)} <i class="fa-solid fa-arrow-right"></i></a>
      </aside>`;
}

export function renderPostPage(template, post, relatedHtml) {
  const capa = post.imagem
    ? `<figure class="post-cover"><img src="${escapeHtml(post.imagem)}" alt="${escapeHtml(post.titulo)}"></figure>`
    : '';
  const destaque = post.titulo_destaque ? escapeHtml(post.titulo_destaque) : escapeHtml(post.titulo.split(' ').slice(-1)[0]);
  const tituloHtml = escapeHtml(post.titulo).replace(destaque, `<span class="accent-text">${destaque}</span>`);
  const html = {
    titulo_html: tituloHtml,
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
