// content/auto-reply.js — watches the Shopee seller "Avaliações" page for
// the "Responder" modal and fills it with a random on-brand reply that
// mentions the customer by name and matches the star rating given.
// Adapted from a console snippet (CybernowAutoReplyShopee) into a content
// script gated by the "autoReplyEnabled" setting (toggle in the popup's
// options page instead of pasting into DevTools each time).
(function () {
  'use strict';

  let enabled = true;
  let geminiEnabled = true;
  let geminiKeySet = false;
  let delaySec = 3;
  const FILLED_FLAG = 'data-mm-filled';
  const PAGE_PATH = '/portal/settings/shop/rating';

  const messages = {
    5: [
      'Que alegria receber isso, {nome}! Saber que sua memória especial agora tem um lugar de destaque na sua casa é exatamente o que nos move aqui no Ateliê Memoriarte. Obrigado pela confiança! 🌟',
      '{nome}, muito obrigado pela nota máxima! Cada peça sai do nosso ateliê com muito carinho, e é lindo saber que essa memória chegou até você do jeitinho que merecia. Volte sempre!',
      'Ficamos radiantes, {nome}! No Ateliê Memoriarte, acreditamos que momentos felizes merecem mais que a tela do celular, e é exatamente isso que sua avaliação confirma. Obrigado! 💛',
      'Obrigado, {nome}! Transformar suas memórias digitais em algo para tocar e viver todos os dias é a nossa missão, e ver que deu tudo certo é a nossa maior recompensa.',
      '{nome}, sua avaliação fez o nosso dia! Cuidamos de cada detalhe com carinho artesanal para que sua história vire o destaque da sua decoração. Muito obrigado pela confiança!',
      'Nossa, {nome}, que presente ler isso! Ficamos muito felizes que sua lembrança tenha ganhado vida em casa exatamente como você imaginou. Esperamos te ver por aqui de novo em breve! 🌟',
      'Muito obrigado pela nota, {nome}! É por clientes como você que seguimos apaixonados pelo que fazemos aqui no ateliê. Sua memória está em boas mãos, sempre!',
      '{nome}, ficamos muito felizes com sua avaliação! Cada foto que chega até nós vira um pedacinho de história tratado com todo o cuidado — e saber que isso se refletiu no resultado final não tem preço.',
      'Obrigado, {nome}! Aqui no Ateliê Memoriarte a gente não vende só impressão, vende sorrisos entregues na porta — e o seu sorriso é a nossa maior conquista hoje! 😊',
      '{nome}, que alegria saber que sua lembrança especial já está decorando sua casa com afeto! Obrigado por confiar no nosso trabalho, volte sempre para eternizar mais momentos!',
      'Muito obrigado pela avaliação, {nome}! Ver suas memórias saindo da galeria do celular e ganhando vida na sua decoração é exatamente o motivo de existirmos. Até a próxima! 🌟',
      '{nome}, obrigado pelo carinho na avaliação! Colocamos alma em cada peça que sai daqui, e saber que ela chegou até você com todo esse capricho nos deixa muito felizes. Volte sempre!',
    ],
    4: [
      'Obrigado pela sua avaliação, {nome}! Ficamos felizes que sua memória especial tenha chegado bem até você. Se tiver alguma sugestão para acertarmos ainda mais na próxima, é só nos chamar por aqui!',
      '{nome}, muito obrigado pela nota! No Ateliê Memoriarte estamos sempre buscando aprimorar cada detalhe do nosso trabalho, e seu feedback é muito bem-vindo para chegarmos nas 5 estrelas da próxima vez.',
      'Ficamos felizes que tenha gostado, {nome}! Cuidamos de cada peça com carinho artesanal, e adoraríamos saber se notou algo que possamos melhorar — é só nos contar pelo chat.',
      'Obrigado, {nome}! Saber que sua lembrança ganhou um lugar especial na sua decoração já nos deixa muito contentes. Qualquer detalhe que possamos aprimorar, estamos por aqui para ouvir!',
      '{nome}, agradecemos muito pela avaliação! Trabalhamos com carinho em cada pedido para transformar memórias em decoração com alma, e ficamos felizes que isso tenha chegado até você.',
      'Muito obrigado, {nome}! Ficamos satisfeitos que sua memória especial tenha ganhado vida do jeito que planejamos. Se quiser compartilhar mais sobre sua experiência, estamos à disposição!',
      'Obrigado pela nota, {nome}! No ateliê, cada foto é tratada como um pedacinho de história — é ótimo saber que o resultado te agradou. Continue nos acompanhando!',
      '{nome}, obrigado pelo carinho na avaliação! Ficamos felizes com o resultado e, se houver algo que possamos aperfeiçoar da próxima vez, será um prazer ouvir pelo chat.',
      'Ficamos contentes, {nome}! Transformar sua memória digital em algo para tocar e viver todos os dias é a nossa missão, e saber que deu tudo certo nos deixa muito felizes.',
      '{nome}, muito obrigado pela avaliação! Adoramos saber que sua lembrança já está decorando sua casa. Ficamos à disposição para deixar sua próxima experiência ainda mais especial.',
      'Obrigado, {nome}! Cada peça sai do Ateliê Memoriarte com bastante cuidado, e ficamos felizes que isso tenha refletido na sua experiência. Qualquer sugestão, estamos por aqui!',
      '{nome}, agradecemos pela nota! Ficamos felizes que sua memória tenha chegado bonita até você. Se notou algum ponto para melhorarmos, adoraríamos ouvir pelo chat da loja.',
    ],
    3: [
      'Obrigado pelo seu feedback, {nome}! No Ateliê Memoriarte levamos cada avaliação a sério, pois sua memória merece todo o cuidado. Se puder nos contar mais detalhes pelo chat, ficaremos felizes em ajudar!',
      '{nome}, agradecemos por avaliar sua compra. Percebemos que algo pode ter ficado a desejar no cuidado que sua memória merecia — ficamos à disposição no chat para entender melhor e resolver.',
      'Obrigado pela avaliação, {nome}. Sua opinião nos ajuda a aprimorar cada detalhe do nosso trabalho artesanal. Qualquer dúvida ou problema, é só nos chamar por aqui que vamos te ajudar!',
      '{nome}, obrigado por compartilhar sua experiência. Queremos que cada lembrança chegue com o mesmo capricho que colocamos em todas as peças — fique à vontade para nos chamar no chat.',
      'Agradecemos seu feedback, {nome}. Sabemos que ainda há espaço para melhorar e sua avaliação nos ajuda muito nesse processo de cuidar melhor de cada memória que chega até nós.',
      '{nome}, obrigado pela sinceridade na avaliação. Queremos sempre entregar suas memórias com o carinho que elas merecem — se quiser nos contar mais, é só chamar no chat!',
      'Obrigado, {nome}! Vamos usar seu feedback para melhorar cada vez mais o nosso trabalho artesanal. Se tiver algum ponto específico que gostaria de destacar, adoraríamos ouvir pelo chat.',
      '{nome}, agradecemos por avaliar. Percebemos que a experiência pode ter ficado abaixo do que você esperava dessa lembrança tão especial — conte com a gente pelo chat para ajudar a melhorar isso.',
      'Obrigado pela avaliação, {nome}. Toda opinião é muito valiosa para o nosso ateliê. Caso tenha alguma sugestão ou queira relatar algo específico sobre sua peça, estamos à disposição!',
      '{nome}, obrigado por dividir sua experiência conosco. Estamos sempre em busca de aprimorar o cuidado com cada memória, e feedbacks como o seu são essenciais nesse caminho.',
      'Agradecemos sua avaliação, {nome}. Ficaremos felizes em conversar mais sobre sua experiência pelo chat, caso queira nos contar detalhes que possam nos ajudar a melhorar.',
      '{nome}, obrigado pelo retorno! Vamos analisar com cuidado o que pode ser aprimorado no nosso trabalho. Se precisar de qualquer ajuda, nossa equipe está sempre disponível no chat.',
    ],
    2: [
      '{nome}, sentimos muito que sua memória especial não tenha chegado como você esperava. Ficamos à disposição no chat para entender o que aconteceu e resolver da melhor forma possível — sua satisfação é prioridade para nós!',
      'Obrigado por nos contar sobre sua experiência, {nome}. Lamentamos que não tenha sido como esperado, pois cada peça deveria chegar com todo o cuidado do nosso ateliê. Por favor, entre em contato pelo chat para resolvermos isso o quanto antes.',
      '{nome}, pedimos desculpas pelo ocorrido. Sua lembrança merecia mais cuidado do que recebeu — fale com a gente pelo chat da loja para que possamos ajudar a resolver o problema.',
      'Sentimos muito, {nome}. Não era essa a experiência que queríamos proporcionar com uma memória tão especial. Por favor, nos procure pelo chat para que possamos entender e corrigir o que for necessário.',
      '{nome}, lamentamos que sua avaliação não tenha sido positiva. Queremos muito reverter essa situação e cuidar melhor da sua memória — fique à vontade para nos chamar no chat a qualquer momento.',
      'Pedimos desculpas pelo transtorno, {nome}. Sua experiência com o Ateliê Memoriarte é muito importante para nós, e queremos entender melhor o que houve. Conte com a gente pelo chat da loja!',
      '{nome}, sentimos muito que algo tenha saído diferente do esperado. Estamos à disposição no chat para buscar uma solução justa e rápida para você e para sua memória.',
      'Lamentamos o ocorrido, {nome}. Queremos reverter essa impressão e garantir que sua lembrança receba o cuidado que merece — por favor, entre em contato conosco pelo chat para resolvermos juntos.',
      '{nome}, obrigado por relatar sua experiência. Vamos verificar o que houve com atenção e ficamos à disposição pelo chat para ajudar a resolver o quanto antes.',
      'Sentimos muito por isso, {nome}. Nosso objetivo é sempre transformar suas memórias em algo especial, então por favor nos procure no chat para que possamos entender e ajudar a resolver.',
      '{nome}, pedimos desculpas pela experiência abaixo do esperado. Estamos aqui para ajudar — é só nos chamar no chat que vamos buscar a melhor solução para você.',
      'Lamentamos muito, {nome}. Queremos entender o que aconteceu e corrigir isso o quanto antes, pois sua memória merece todo o nosso cuidado. Fique à vontade para nos procurar pelo chat da loja.',
    ],
    1: [
      '{nome}, sentimos muito pela sua experiência. Isso não reflete o padrão de cuidado que buscamos entregar aqui no Ateliê Memoriarte. Por favor, entre em contato com a gente pelo chat da loja para que possamos resolver o problema o quanto antes.',
      'Pedimos desculpas pelo transtorno, {nome}. Queremos entender o que houve com sua memória e corrigir o quanto antes — fale com a gente pelo chat, estamos à disposição para resolver isso da melhor forma.',
      '{nome}, lamentamos muito que sua experiência tenha sido essa. Sua satisfação e o cuidado com suas lembranças são prioridade para nós, então por favor nos procure pelo chat para que possamos reverter essa situação.',
      'Sentimos muito, {nome}. Não é assim que queremos que você se sinta em relação a uma memória tão especial. Por favor, nos chame pelo chat para que possamos resolver isso com urgência.',
      '{nome}, pedimos sinceras desculpas pelo ocorrido. Vamos analisar com atenção o que aconteceu e fazemos questão de resolver — entre em contato pelo chat, por favor.',
      'Lamentamos profundamente, {nome}. Sua memória merecia todo o carinho do nosso ateliê e queremos corrigir isso o quanto antes. Fique à vontade para nos procurar pelo chat da loja.',
      '{nome}, sentimos muito que sua experiência tenha sido tão negativa. Isso não é o que buscamos para nenhum cliente do Ateliê Memoriarte. Por favor, entre em contato conosco pelo chat para resolvermos juntos.',
      'Pedimos desculpas, {nome}. Levamos sua avaliação muito a sério e queremos entender exatamente o que aconteceu para evitar que se repita. Conte com a gente pelo chat!',
      '{nome}, lamentamos muito o ocorrido e queremos reverter essa situação o quanto antes. Por favor, nos procure pelo chat da loja para buscarmos uma solução justa para você e para sua memória.',
      'Sentimos muito por essa experiência, {nome}. Nosso compromisso é transformar suas memórias em algo especial, então por favor entre em contato conosco pelo chat para que possamos ajudar a resolver.',
      '{nome}, pedimos desculpas pelo ocorrido e agradecemos por nos avisar. Vamos apurar o que aconteceu com atenção — por favor, fale com a gente pelo chat para resolvermos isso.',
      'Lamentamos muito, {nome}. Queremos muito corrigir essa situação e garantir que sua próxima memória com a gente receba todo o cuidado que merece. Por favor, entre em contato pelo chat da loja assim que possível.',
    ],
  };

  function safeText(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function buildMessage(rating, name) {
    const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
    const pool = messages[safeRating] || messages[5];
    return pickRandom(pool).replace(/\{nome\}/g, name || 'cliente');
  }
  function extractCustomerName(modal) {
    const nameEl = modal.querySelector('span[class*="ml-[6px]"]');
    return safeText(nameEl);
  }
  function extractRating(modal) {
    const stars = modal.querySelectorAll('.eds-react-rate-star__front');
    let filled = 0;
    stars.forEach((star) => { if ((star.getAttribute('style') || '').includes('100%')) filled++; });
    return filled || 5;
  }
  function setNativeValue(element, value) {
    const prototype = Object.getPrototypeOf(element);
    const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    const ownValueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
    if (prototypeValueSetter && ownValueSetter !== prototypeValueSetter) {
      prototypeValueSetter.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  /**
   * Levanta o que dá para saber da avaliação a partir do modal "Responder":
   * nome, estrelas, o texto do cliente (maior bloco de texto fora do campo de
   * resposta), quantidade de fotos e o texto bruto da tela como contexto extra.
   */
  function collectReview(modal) {
    const clone = modal.cloneNode(true);
    clone.querySelectorAll('textarea, button, script, style, .mm-ai-bar').forEach((el) => el.remove());
    const contexto = (clone.innerText || clone.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim().slice(0, 1800);

    const nome = extractCustomerName(modal);
    const estrelas = extractRating(modal);
    const fotos = Array.from(modal.querySelectorAll('img')).filter((img) => {
      const w = img.naturalWidth || img.width || 0;
      return w >= 48 && !/avatar|logo|icon/i.test(img.className + ' ' + img.src);
    }).length;

    // Texto do cliente: maior bloco de texto sem ser o nome, rótulos curtos ou o título do modal.
    const blocos = contexto.split('\n').map((t) => t.trim()).filter((t) => t.length >= 12 && t !== nome);
    const texto = blocos.sort((a, b) => b.length - a.length)[0] || '';

    return { nome, estrelas, texto, fotos, contexto };
  }

  function requestAiReply(review) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'MM_GEMINI_REPLY', review }, (response) => {
        if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message)); return; }
        if (!response?.ok) { reject(new Error(response?.error || 'Falha ao gerar resposta.')); return; }
        resolve(response.reply);
      });
    });
  }

  function buildAiBar(textarea) {
    const bar = document.createElement('div');
    bar.className = 'mm-ai-bar';
    Object.assign(bar.style, {
      display: 'flex', alignItems: 'center', gap: '8px', margin: '6px 0',
      fontSize: '12.5px', color: '#6b5744', fontFamily: 'inherit',
    });
    const status = document.createElement('span');
    status.className = 'mm-ai-status';
    const regenerate = document.createElement('button');
    regenerate.type = 'button';
    regenerate.textContent = '✨ Gerar com IA';
    Object.assign(regenerate.style, {
      border: '1px solid #ddcdb9', background: '#fff', color: '#6b5744', borderRadius: '6px',
      padding: '3px 9px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
    });
    bar.append(regenerate, status);
    textarea.parentElement.insertBefore(bar, textarea);
    return { bar, status, regenerate };
  }

  async function generateInto(modal, textarea, ui) {
    modal._mmFillState = 'generating';
    const review = collectReview(modal);
    ui.regenerate.disabled = true;
    ui.status.style.color = '#6b5744';
    ui.status.textContent = 'Gerando resposta personalizada…';
    try {
      const reply = await requestAiReply(review);
      setNativeValue(textarea, reply);
      ui.status.style.color = '#2e7d32';
      ui.status.textContent = 'Resposta gerada com IA — revise antes de enviar.';
    } catch (err) {
      ui.status.style.color = '#c62828';
      ui.status.textContent = (err.message || 'Falha ao gerar') + ' — mantida a mensagem do banco.';
    } finally {
      ui.regenerate.disabled = false;
      modal._mmFillState = 'done';
    }
  }

  function fillModal(modal) {
    const textarea = modal.querySelector('textarea[name="comment"]');
    if (!textarea) return false;
    const name = extractCustomerName(modal);
    const rating = extractRating(modal);
    // Resposta do banco entra na hora (fallback); com o Gemini ligado ela é substituída pela personalizada.
    setNativeValue(textarea, buildMessage(rating, name));
    modal.setAttribute(FILLED_FLAG, '1');

    if (geminiEnabled && geminiKeySet) {
      const ui = buildAiBar(textarea);
      ui.regenerate.addEventListener('click', () => generateInto(modal, textarea, ui));
      modal._mmFillState = 'generating';
      modal._mmFillPromise = generateInto(modal, textarea, ui);
    } else {
      modal._mmFillState = 'done';
      modal._mmFillPromise = Promise.resolve();
    }
    return true;
  }
  function checkForModal(root) {
    if (!enabled) return;
    const list = [];
    if (root.matches && root.matches('form[data-testid="reply-modal"]')) list.push(root);
    if (root.querySelectorAll) list.push(...root.querySelectorAll('form[data-testid="reply-modal"]'));
    list.forEach((form) => {
      const modal = form.closest('.eds-react-modal__box') || form;
      if (modal.getAttribute(FILLED_FLAG)) return;
      fillModal(modal);
    });
  }

  // ───────────────────────── Painel Flutuante & Lote Automático ─────────────────────────

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let panel = null;
  let batchRunning = false;
  let batchStopRequested = false;

  function isRatingPage() {
    return location.pathname.includes(PAGE_PATH);
  }

  function findPendingReplyButtons() {
    const byTestId = Array.from(document.querySelectorAll('button[data-testid="reply-button"]'));
    const candidates = byTestId.length
      ? byTestId
      : Array.from(document.querySelectorAll('button')).filter((b) => /^responder$/i.test(safeText(b)));
    return candidates.filter((btn) => {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return false;
      if (btn.offsetParent === null) return false;
      const label = safeText(btn);
      if (/visualizar|editar|ver resposta/i.test(label)) return false;
      return true;
    });
  }

  function findSubmitButton(modal) {
    const form = modal.matches('form') ? modal : modal.querySelector('form[data-testid="reply-modal"]') || modal.querySelector('form');
    const root = form || modal;
    const byType = root.querySelector('button[type="submit"]:not([disabled])');
    if (byType) return byType;
    const buttons = Array.from(modal.querySelectorAll('button:not([disabled])'));
    return buttons.find((b) => !/cancelar|fechar|gerar com ia/i.test(safeText(b)) && /enviar|responder|confirmar|submit|reply/i.test(safeText(b))) || null;
  }

  async function waitForModal(timeoutMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (batchStopRequested) return null;
      const form = document.querySelector('form[data-testid="reply-modal"]');
      if (form && form.querySelector('textarea[name="comment"]')) {
        return form.closest('.eds-react-modal__box') || form;
      }
      await sleep(120);
    }
    return null;
  }

  async function waitForModalClose(timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (!document.querySelector('form[data-testid="reply-modal"]')) return true;
      await sleep(150);
    }
    return false;
  }

  function setStatus(text, color) {
    if (!panel) return;
    const st = panel.querySelector('.mm-ar-status');
    if (!st) return;
    st.textContent = text || '';
    st.style.color = color || '#6b5744';
  }

  function updatePanelCount() {
    if (!panel) return;
    const badge = panel.querySelector('.mm-ar-count');
    const runBtn = panel.querySelector('.mm-ar-run');
    const count = findPendingReplyButtons().length;
    if (badge) badge.textContent = count === 1 ? '1 pendente' : count + ' pendentes';
    if (runBtn && !batchRunning) {
      runBtn.disabled = count === 0;
      runBtn.style.opacity = count === 0 ? '0.55' : '1';
    }
  }

  async function runBatch() {
    if (batchRunning) {
      batchStopRequested = true;
      setStatus('Parando após a avaliação atual…', '#a06a3a');
      return;
    }

    const runBtn = panel.querySelector('.mm-ar-run');
    const delayInput = panel.querySelector('.mm-ar-delay');
    const configuredDelay = Math.max(1, Math.min(120, parseInt(delayInput?.value, 10) || delaySec || 3));
    delaySec = configuredDelay;
    chrome.storage.local.set({ autoReplyDelaySec: delaySec });

    const initialTotal = findPendingReplyButtons().length;
    if (!initialTotal) {
      setStatus('Nenhuma avaliação pendente encontrada na tela.', '#8a7c6d');
      return;
    }

    const stored = await new Promise((resolve) =>
      chrome.storage.local.get({ geminiEnabled: true, geminiApiKey: '' }, resolve)
    );
    geminiEnabled = stored.geminiEnabled;
    geminiKeySet = Boolean(stored.geminiApiKey);

    batchRunning = true;
    batchStopRequested = false;
    runBtn.textContent = '⏹ Parar';
    runBtn.style.background = '#a06a3a';

    let sent = 0;
    try {
      while (!batchStopRequested) {
        const buttons = findPendingReplyButtons();
        if (!buttons.length) break;

        const targetBtn = buttons[0];
        setStatus(`Respondendo ${sent + 1} de ${sent + buttons.length}…`, '#6b5744');
        targetBtn.scrollIntoView({ block: 'center', behavior: 'smooth' });
        await sleep(250);
        if (batchStopRequested) break;

        targetBtn.click();
        const modal = await waitForModal(5000);
        if (!modal) {
          setStatus(`Modal não abriu (${sent} enviadas).`, '#c62828');
          break;
        }

        if (!modal.getAttribute(FILLED_FLAG)) fillModal(modal);
        if (modal._mmFillPromise || modal._mmFillState === 'generating') {
          setStatus(`Aguardando IA gerar resposta ${sent + 1}…`, '#6b5744');
          if (modal._mmFillPromise) await modal._mmFillPromise;
          while (!batchStopRequested && (modal._mmFillState === 'generating' || modal.querySelector('.mm-ai-bar button')?.disabled)) {
            await sleep(100);
          }
        }
        if (batchStopRequested) break;

        await sleep(350);
        const submitBtn = findSubmitButton(modal);
        if (!submitBtn) {
          setStatus(`Botão Enviar não encontrado (${sent} enviadas).`, '#c62828');
          break;
        }
        submitBtn.click();
        const closed = await waitForModalClose(8000);
        if (!closed) {
          setStatus(`Modal não fechou após enviar (${sent} enviadas).`, '#c62828');
          break;
        }
        sent++;
        updatePanelCount();

        if (!findPendingReplyButtons().length || batchStopRequested) break;
        for (let s = delaySec; s > 0 && !batchStopRequested; s--) {
          setStatus(`${sent} enviada(s). Próxima em ${s}s…`, '#2e7d32');
          await sleep(1000);
        }
      }

      if (batchStopRequested) {
        setStatus(`Interrompido (${sent} respondida(s)).`, '#a06a3a');
      } else if (sent > 0) {
        setStatus(`Concluído! ${sent} avaliação(ões) respondida(s).`, '#2e7d32');
      }
    } finally {
      batchRunning = false;
      batchStopRequested = false;
      if (runBtn) {
        runBtn.textContent = '▶ Responder e enviar todas';
        runBtn.style.background = '#b3673e';
      }
      updatePanelCount();
    }
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mm-auto-reply-panel';
    Object.assign(panel.style, {
      position: 'fixed', left: '18px', bottom: '18px', zIndex: '999998',
      width: '268px', background: '#fdfbf8', border: '1px solid #ddcdb9',
      borderRadius: '12px', padding: '10px 12px', boxShadow: '0 8px 24px rgba(43,33,24,.16)',
      fontFamily: '-apple-system, Segoe UI, Roboto, Arial, sans-serif', color: '#2b2118', fontSize: '12.5px',
    });

    panel.innerHTML = `
      <div class="mm-ar-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <strong style="font-size:13px;color:#6b5744;">💬 Auto-Resposta</strong>
        <span class="mm-ar-count" style="font-size:11px;background:#f4ece1;color:#8a5230;padding:2px 7px;border-radius:99px;font-weight:600;">0 pendentes</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <label for="mm-ar-delay-input" style="font-size:12px;color:#6b5744;font-weight:600;">Tempo entre respostas (s):</label>
        <input id="mm-ar-delay-input" class="mm-ar-delay" type="number" min="1" max="120" step="1" value="${delaySec}"
          style="width:64px;padding:4px 6px;border:1px solid #ddcdb9;border-radius:6px;font-size:12.5px;text-align:center;background:#fff;color:#2b2118;">
      </div>
      <button type="button" class="mm-ar-run"
        style="width:100%;border:0;border-radius:8px;padding:8px 10px;background:#b3673e;color:#fff;font-size:12.5px;font-weight:600;cursor:pointer;">
        ▶ Responder e enviar todas
      </button>
      <div class="mm-ar-status" style="margin-top:7px;font-size:11.5px;color:#6b5744;min-height:16px;line-height:1.35;"></div>
    `;

    document.body.appendChild(panel);
    if (typeof memoriarteMakePanelFloating === 'function') {
      memoriarteMakePanelFloating(panel, { id: 'auto-reply', keep: '.mm-ar-title' });
    }

    const delayInput = panel.querySelector('.mm-ar-delay');
    delayInput.addEventListener('change', () => {
      delaySec = Math.max(1, Math.min(120, parseInt(delayInput.value, 10) || 3));
      delayInput.value = delaySec;
      chrome.storage.local.set({ autoReplyDelaySec: delaySec });
    });
    panel.querySelector('.mm-ar-run').addEventListener('click', runBatch);
    updatePanelCount();
    return panel;
  }

  function syncRoute() {
    const show = enabled && isRatingPage();
    if (show) {
      ensurePanel();
      panel.style.display = 'block';
      updatePanelCount();
    } else if (panel) {
      panel.style.display = 'none';
    }
  }

  let observer = null;
  let countTimer = null;
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          checkForModal(node);
        });
      }
      clearTimeout(countTimer);
      countTimer = setTimeout(syncRoute, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  checkForModal(document.body);
  startObserver();
  syncRoute();

  chrome.storage.local.get({ autoReplyEnabled: true, autoReplyDelaySec: 3, geminiEnabled: true, geminiApiKey: '' }, (items) => {
    enabled = items.autoReplyEnabled;
    delaySec = Math.max(1, Math.min(120, parseInt(items.autoReplyDelaySec, 10) || 3));
    geminiEnabled = items.geminiEnabled;
    geminiKeySet = Boolean(items.geminiApiKey);
    if (panel) {
      const inp = panel.querySelector('.mm-ar-delay');
      if (inp) inp.value = delaySec;
    }
    syncRoute();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.autoReplyEnabled) { enabled = changes.autoReplyEnabled.newValue; syncRoute(); }
    if (changes.autoReplyDelaySec) {
      delaySec = Math.max(1, Math.min(120, parseInt(changes.autoReplyDelaySec.newValue, 10) || 3));
      if (panel) {
        const inp = panel.querySelector('.mm-ar-delay');
        if (inp) inp.value = delaySec;
      }
    }
    if (changes.geminiEnabled) geminiEnabled = changes.geminiEnabled.newValue;
    if (changes.geminiApiKey) geminiKeySet = Boolean(changes.geminiApiKey.newValue);
  });
})();
