/**
 * Memoriarte — Paginação do blog (/blog) e dos arquivos gratuitos (/arquivos)
 * Itens por página: "paginacao.itens_por_pagina" em src/docs/site.json (padrão 10).
 */

export const ITENS_PADRAO = 10;

export function itensPorPagina(site) {
  const n = Number(site?.paginacao?.itens_por_pagina);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : ITENS_PADRAO;
}

/** Fatia a lista: { itens, pagina, totalPaginas } com a página limitada ao intervalo válido. */
export function paginar(lista, pagina, porPagina) {
  const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const atual = Math.min(Math.max(1, Math.floor(pagina) || 1), totalPaginas);
  const inicio = (atual - 1) * porPagina;
  return { itens: lista.slice(inicio, inicio + porPagina), pagina: atual, totalPaginas };
}

/** Números a exibir: 1 … 4 5 6 … 12 (ellipsis como null). */
function janela(atual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const paginas = new Set([1, total, atual - 1, atual, atual + 1]);
  if (atual <= 3) [2, 3, 4].forEach(n => paginas.add(n));
  if (atual >= total - 2) [total - 3, total - 2, total - 1].forEach(n => paginas.add(n));
  const ordenadas = [...paginas].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const saida = [];
  ordenadas.forEach((n, i) => {
    if (i && n - ordenadas[i - 1] > 1) saida.push(null);
    saida.push(n);
  });
  return saida;
}

/** HTML da navegação (vazio quando há uma página só). Os links usam ?pagina=N e funcionam sem JS. */
export function buildPagination(totalPaginas, atual) {
  if (totalPaginas <= 1) return '';
  const link = (n, rotulo, extra = '', aria = '') =>
    `<li><a class="pagination-link${extra}" href="${n === 1 ? '?' : '?pagina=' + n}" data-pagina="${n}"${aria}>${rotulo}</a></li>`;
  const item = [];
  item.push(atual > 1
    ? link(atual - 1, '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>', ' pagination-nav', ' aria-label="Página anterior"')
    : '<li><span class="pagination-link pagination-nav is-disabled" aria-hidden="true"><i class="fa-solid fa-chevron-left"></i></span></li>');
  janela(atual, totalPaginas).forEach(n => {
    if (n === null) item.push('<li><span class="pagination-gap" aria-hidden="true">…</span></li>');
    else if (n === atual) item.push(`<li><span class="pagination-link is-active" aria-current="page">${n}</span></li>`);
    else item.push(link(n, n, '', ` aria-label="Página ${n}"`));
  });
  item.push(atual < totalPaginas
    ? link(atual + 1, '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>', ' pagination-nav', ' aria-label="Próxima página"')
    : '<li><span class="pagination-link pagination-nav is-disabled" aria-hidden="true"><i class="fa-solid fa-chevron-right"></i></span></li>');
  return `<nav aria-label="Paginação"><ul class="pagination-list">${item.join('')}</ul></nav>`;
}

/** Página inicial a partir de ?pagina=N e atualização da URL sem recarregar. */
export const paginaDaUrl = () => Number(new URLSearchParams(window.location.search).get('pagina')) || 1;

export function atualizarUrl(pagina) {
  const url = new URL(window.location.href);
  if (pagina > 1) url.searchParams.set('pagina', pagina);
  else url.searchParams.delete('pagina');
  window.history.replaceState(null, '', url);
}
