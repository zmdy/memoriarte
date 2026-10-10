/**
 * Memoriarte — Parser dos posts do blog (blog/<slug>.md)
 * Módulo puro: usado pelo build (Node) e pelo navegador (blog.js).
 *
 * Formato do arquivo:
 *   ---
 *   titulo: ...
 *   resumo: ...
 *   categoria: ...
 *   imagem: assets/foto.jpg
 *   tags: a, b, c
 *   data: 2026-09-15
 *   leitura_min: 5
 *   titulo_destaque: trecho do título realçado na hero
 *   formato / tamanho: (arquivos gratuitos) ex.: "PDF, PSD" e "12 MB"
 *   seo_titulo / seo_descricao / atualizado (AAAA-MM-DD): opcionais, para <title>, meta description e dateModified
 *   indexar: false → noindex e fora do sitemap/llms.txt
 *   sitemap_frequencia (daily|weekly|monthly...) / sitemap_prioridade (0.1–1.0): opcionais
 *   llms: frase própria para o llms.txt (padrão: resumo)
 *   destaque: true
 *   cta_eyebrow / cta_titulo (use *destaque*) / cta_texto / cta_botao / cta_link / cta_icone (opcionais)
 *   ---
 *   Parágrafos separados por linha em branco.
 */

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];

export function formatDate(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${ano}`;
}

export function parsePost(raw, slug) {
  const text = raw.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`Post "${slug}": front-matter ausente`);

  const meta = {};
  for (const line of match[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }

  for (const campo of ['titulo', 'resumo', 'categoria', 'data']) {
    if (!meta[campo]) throw new Error(`Post "${slug}": campo "${campo}" obrigatório`);
  }

  const conteudo = match[2].trim();
  const palavras = conteudo.split(/\s+/).length;

  return {
    slug,
    titulo: meta.titulo,
    resumo: meta.resumo,
    conteudo,
    categoria: meta.categoria,
    imagem: meta.imagem || '',
    tags: (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean),
    data: meta.data,
    data_formatada: formatDate(meta.data),
    leitura_min: Number(meta.leitura_min) || Math.max(1, Math.ceil(palavras / 200)),
    formato: meta.formato || '',
    tamanho: meta.tamanho || '',
    titulo_destaque: meta.titulo_destaque || '',
    seo_titulo: meta.seo_titulo || '',
    seo_descricao: meta.seo_descricao || '',
    atualizado: meta.atualizado || '',
    indexar: meta.indexar !== 'false',
    sitemap_frequencia: meta.sitemap_frequencia || '',
    sitemap_prioridade: Number(meta.sitemap_prioridade) || 0,
    llms: meta.llms || '',
    destaque: meta.destaque === 'true',
    cta: {
      eyebrow: meta.cta_eyebrow || 'Ateliê Memoriarte',
      titulo: meta.cta_titulo || 'Suas memórias merecem um *lugar especial.*',
      texto: meta.cta_texto || 'Dê vida às fotografias do seu celular com peças artesanais feitas para a sua casa.',
      botao: meta.cta_botao || 'Ver nossos produtos',
      link: meta.cta_link || 'produtos',
      icone: meta.cta_icone || 'fa-regular fa-images'
    }
  };
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => b.data.localeCompare(a.data));
}

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const escapeAttr = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const inline = t => t
  .replace(LINK, (m, texto, url) => {
    const externo = /^https?:/.test(url);
    return `<a href="${escapeAttr(url)}"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${texto}</a>`;
  })
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>');

/** Converte o corpo do post em HTML: parágrafos, listas (1. / -) e subtítulos (##). */
export function renderPostBody(conteudo) {
  return conteudo
    .split(/\n{2,}/)
    .map(bloco => bloco.trim())
    .filter(Boolean)
    .map(bloco => {
      const linhas = bloco.split('\n').map(l => l.trim());
      if (linhas.every(l => /^\d+\.\s+/.test(l))) {
        return `<ol>${linhas.map(l => `<li>${inline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`;
      }
      if (linhas.every(l => /^[-*]\s+/.test(l))) {
        return `<ul>${linhas.map(l => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      if (/^##\s+/.test(bloco)) return `<h2>${inline(bloco.replace(/^##\s+/, ''))}</h2>`;
      // Parágrafo só com um link ([Baixar PDF](url)) vira botão de download
      const soLink = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(bloco);
      if (soLink) {
        const externo = /^https?:/.test(soLink[2]);
        return `<p class="post-download"><a class="btn btn-primary" href="${escapeAttr(soLink[2])}"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''} download><i class="fa-solid fa-download" aria-hidden="true"></i> ${soLink[1]}</a></p>`;
      }
      return `<p>${inline(bloco)}</p>`;
    })
    .join('\n');
}
