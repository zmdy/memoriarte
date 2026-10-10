/**
 * Memoriarte — Arquivos gratuitos (/arquivos)
 * Lê arquivos/*.md, mostra em masonry e filtra por tipo (categoria) e busca.
 */

import { parsePost, sortPosts } from './postParser.js';
import { buildArquivoCard, buildFilters } from './postCards.js';
import site from '../docs/site.json';
import { itensPorPagina, paginar, buildPagination, paginaDaUrl, atualizarUrl } from './pagination.js';

const arquivos = import.meta.glob('../../arquivos/*.md', { query: '?raw', import: 'default', eager: true });
export const arquivosData = sortPosts(
  Object.entries(arquivos).map(([caminho, raw]) =>
    parsePost(raw, caminho.split('/').pop().replace(/\.md$/, ''))
  )
);

const normalizar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function initArquivosArchive() {
  const filtros = document.querySelector('#arquivos-filters');
  const busca = document.querySelector('#arquivos-search');
  const grid = document.querySelector('#arquivos-grid');
  const vazio = document.querySelector('#arquivos-empty');
  const paginacao = document.querySelector('#arquivos-pagination');
  if (!grid) return;

  const porPagina = itensPorPagina(site);
  const estado = { categoria: 'Todos', termo: '', pagina: paginaDaUrl() };

  function render(rolar = false) {
    const termo = normalizar(estado.termo);
    const lista = arquivosData.filter(p =>
      (estado.categoria === 'Todos' || p.categoria === estado.categoria) &&
      (!termo || normalizar([p.titulo, p.resumo, p.categoria, p.formato, ...p.tags].join(' ')).includes(termo))
    );
    const pag = paginar(lista, estado.pagina, porPagina);
    estado.pagina = pag.pagina;
    grid.innerHTML = pag.itens.map(buildArquivoCard).join('');
    if (paginacao) paginacao.innerHTML = buildPagination(pag.totalPaginas, pag.pagina);
    atualizarUrl(pag.pagina);
    if (rolar) (filtros.closest('.blog-toolbar') || grid).scrollIntoView({ behavior: 'smooth', block: 'start' });
    vazio.hidden = lista.length > 0;
    filtros.innerHTML = buildFilters(arquivosData, estado.categoria);
  }

  filtros.addEventListener('click', e => {
    const botao = e.target.closest('[data-categoria]');
    if (!botao) return;
    estado.categoria = botao.dataset.categoria;
    estado.pagina = 1;
    render();
  });
  busca.addEventListener('input', () => {
    estado.termo = busca.value.trim();
    estado.pagina = 1;
    render();
  });
  paginacao?.addEventListener('click', e => {
    const link = e.target.closest('[data-pagina]');
    if (!link) return;
    e.preventDefault();
    estado.pagina = Number(link.dataset.pagina);
    render(true);
  });

  render();
}
