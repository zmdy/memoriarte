/**
 * Memoriarte — FAQ (componente: marcador <!-- faq:grupo --> no HTML, perguntas em src/data/faq.json)
 * Acordeão sobre <details class="faq-item">: só uma pergunta fica aberta por vez e a resposta
 * abre/fecha com uma pequena transição de altura. Sem JS, os <details> nativos continuam funcionando.
 */

const DURACAO = 320;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

const reduzMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function animar(item, abrindo) {
  const resposta = item.querySelector('.faq-answer');
  item._anim?.cancel();

  if (!resposta || reduzMovimento()) {
    item.open = abrindo;
    return;
  }

  if (abrindo) item.open = true;
  const altura = resposta.scrollHeight;
  const frames = abrindo
    ? [{ height: '0px', opacity: 0 }, { height: `${altura}px`, opacity: 1 }]
    : [{ height: `${altura}px`, opacity: 1 }, { height: '0px', opacity: 0 }];

  // marca o estado visual já na largada (seta/borda); o atributo `open` só sai ao fim do fechamento
  item.classList.toggle('is-open', abrindo);
  resposta.style.overflow = 'hidden';
  const anim = resposta.animate(frames, { duration: DURACAO, easing: EASING });
  item._anim = anim;

  // onfinish + timer: o timer garante o estado final mesmo se a aba estiver oculta (animações pausam)
  let concluida = false;
  const concluir = () => {
    if (concluida || item._anim !== anim) return;
    concluida = true;
    item._anim = null;
    resposta.style.overflow = '';
    if (!abrindo) item.open = false;
  };
  anim.onfinish = concluir;
  setTimeout(concluir, DURACAO + 60);
}

export function initFaq() {
  document.querySelectorAll('.faq-list').forEach(lista => {
    const itens = Array.from(lista.querySelectorAll('.faq-item'));
    itens.forEach(item => item.classList.toggle('is-open', item.open));

    lista.addEventListener('click', e => {
      const resumo = e.target.closest('.faq-question');
      if (!resumo || !lista.contains(resumo)) return;
      e.preventDefault();

      const item = resumo.closest('.faq-item');
      const abrir = !item.classList.contains('is-open');
      if (abrir) {
        itens.filter(outro => outro !== item && outro.classList.contains('is-open'))
          .forEach(outro => animar(outro, false));
      }
      animar(item, abrir);
    });
  });
}
