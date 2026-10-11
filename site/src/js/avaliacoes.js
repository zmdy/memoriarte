/**
 * Memoriarte — Avaliações de clientes (home)
 * Carrossel com rolagem horizontal (setas) e ampliação das fotos enviadas pelos clientes
 * no popup padrão. O HTML das avaliações fica em index.html (#avaliacoes).
 */

import { createModal } from './modal.js';

function abrirFotos(card, indice) {
  let fotos = [];
  try { fotos = JSON.parse(card.dataset.reviewFotos || '[]'); } catch { /* sem fotos */ }
  if (!fotos.length) return;
  const autor = card.dataset.reviewAutor || 'cliente';

  const miniaturas = fotos.length > 1
    ? `<div class="review-lightbox-thumbs">${fotos.map((f, i) => `
        <button type="button" data-i="${i}" aria-label="Ver foto ${i + 1}"><img src="${f}" alt="" referrerpolicy="no-referrer"></button>`).join('')}
      </div>`
    : '';

  const { box } = createModal({
    id: 'review-fotos',
    size: 'lg',
    className: 'review-lightbox',
    label: `Fotos enviadas por ${autor}`,
    html: `
      <figure class="review-lightbox-stage">
        <img src="" alt="Foto enviada por ${autor}" referrerpolicy="no-referrer">
        <figcaption>Foto enviada por <strong>${autor}</strong> na avaliação</figcaption>
      </figure>
      ${miniaturas}`
  });

  const img = box.querySelector('.review-lightbox-stage img');
  const mostrar = i => {
    img.src = fotos[i];
    box.querySelectorAll('.review-lightbox-thumbs button').forEach((b, k) => b.classList.toggle('active', k === i));
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('.review-lightbox-thumbs button');
    if (b) mostrar(Number(b.dataset.i));
  });
  mostrar(indice);
}

export function initAvaliacoes() {
  const secao = document.querySelector('#avaliacoes');
  if (!secao) return;
  const track = secao.querySelector('[data-reviews-track]');
  const prev = secao.querySelector('[data-reviews-prev]');
  const next = secao.querySelector('[data-reviews-next]');
  if (!track) return;

  const passo = () => {
    const card = track.querySelector('.review-card');
    return card ? card.getBoundingClientRect().width + 20 : track.clientWidth * 0.8;
  };
  const atualizar = () => {
    const max = track.scrollWidth - track.clientWidth - 4;
    if (prev) prev.disabled = track.scrollLeft <= 4;
    if (next) next.disabled = track.scrollLeft >= max;
  };

  prev?.addEventListener('click', () => track.scrollBy({ left: -passo(), behavior: 'smooth' }));
  next?.addEventListener('click', () => track.scrollBy({ left: passo(), behavior: 'smooth' }));
  track.addEventListener('scroll', atualizar, { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();

  track.addEventListener('click', e => {
    const foto = e.target.closest('[data-review-photo]');
    if (!foto) return;
    abrirFotos(foto.closest('.review-card'), Number(foto.dataset.reviewPhoto));
  });
}
