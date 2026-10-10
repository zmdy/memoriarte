/**
 * Memoriarte — Popup padrão
 * Todos os popups do site (produto, carrinho, identificação do WhatsApp) usam este módulo:
 * mesmo overlay, mesma caixa (.modal-box), mesmo botão de fechar e mesmas regras de fechamento
 * (X, clique fora e Esc). O visual fica em src/css/style.css, no bloco "Popups padronizados".
 *
 * createModal({ id, size, label | labelledby, className, html })
 *   id          identifica o popup: abrir de novo com o mesmo id substitui o anterior
 *   size        'sm' (formulário), 'md' (carrinho) ou 'lg' (produto)
 *   label       aria-label do diálogo (ou labelledby: id do título)
 *   className   classes extras na caixa
 *   html        conteúdo da caixa; fica em .modal-body, que é quem rola (a barra de rolagem
 *               fica dentro do popup, sem vazar pelos cantos arredondados)
 * Retorna { el, box, close }.
 */

export function createModal({ id, size = 'md', label, labelledby, className = '', html }) {
  const anterior = document.querySelector(`.modal-overlay[data-modal="${id}"]`);
  anterior?._destroy?.();

  const el = document.createElement('div');
  el.className = 'modal-overlay';
  el.dataset.modal = id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (labelledby) el.setAttribute('aria-labelledby', labelledby);
  else if (label) el.setAttribute('aria-label', label);

  el.innerHTML = `
    <div class="modal-box modal-box--${size} ${className}">
      <div class="modal-body">${html}</div>
      <button type="button" class="modal-close-corner" data-modal-close aria-label="Fechar">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
    </div>`;

  const onKey = e => { if (e.key === 'Escape') close(); };
  const destroy = () => {
    document.removeEventListener('keydown', onKey);
    el.remove();
  };
  const close = () => {
    document.removeEventListener('keydown', onKey);
    el.classList.remove('open');
    setTimeout(() => el.remove(), 300);
  };

  el._destroy = destroy;
  document.addEventListener('keydown', onKey);
  el.addEventListener('click', e => {
    if (e.target === el || e.target.closest('[data-modal-close]')) close();
  });

  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('open'));

  return { el, box: el.querySelector('.modal-box'), close };
}
