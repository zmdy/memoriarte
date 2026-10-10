/**
 * Memoriarte — Arquivos gratuitos (/arquivos)
 * Lê arquivos/*.md, mostra em masonry e filtra por tipo (categoria) e busca.
 */

import { parsePost, sortPosts } from './postParser.js';
import { buildArquivoCard, buildFilters } from './postCards.js';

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
  if (!grid) return;

  const estado = { categoria: 'Todos', termo: '' };

  function render() {
    const termo = normalizar(estado.termo);
    const lista = arquivosData.filter(p =>
      (estado.categoria === 'Todos' || p.categoria === estado.categoria) &&
      (!termo || normalizar([p.titulo, p.resumo, p.categoria, p.formato, ...p.tags].join(' ')).includes(termo))
    );
    grid.innerHTML = lista.map(buildArquivoCard).join('');
    vazio.hidden = lista.length > 0;
    filtros.innerHTML = buildFilters(arquivosData, estado.categoria);
  }

  filtros.addEventListener('click', e => {
    const botao = e.target.closest('[data-categoria]');
    if (!botao) return;
    estado.categoria = botao.dataset.categoria;
    render();
  });
  busca.addEventListener('input', () => {
    estado.termo = busca.value.trim();
    render();
  });

  render();
}
