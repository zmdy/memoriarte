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
 * {{leitura_min}} {{slug}} {{imagem}} (escapados) e {{capa}} {{conteudo}} {{relacionados}} (HTML).
 */
export function renderPostPage(template, post, relatedHtml) {
  const capa = post.imagem
    ? `<figure class="post-cover"><img src="${escapeHtml(post.imagem)}" alt="${escapeHtml(post.titulo)}"></figure>`
    : '';
  const html = {
    capa,
    conteudo: renderPostBody(post.conteudo),
    relacionados: relatedHtml,
  };
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in html) return html[key];
    if (key in post) return escapeHtml(post[key]);
    throw new Error(`Placeholder desconhecido no template do post: ${match}`);
  });
}
