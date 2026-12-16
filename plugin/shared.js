// shared.js — storage helpers used by popup.js and options.js.
// Loaded as a plain <script> (no ES module) so it works from both pages.

// Instruções padrão (voz do ateliê) enviadas ao Gemini; editáveis nas opções da extensão.
const MEMORIARTE_BRAND_PROMPT = [
  'Você é a voz do Ateliê Memoriarte, um ateliê artesanal de Belo Horizonte (MG) que transforma fotos do celular em lembranças para tocar e viver: revelação de fotos (polaroids), foto-ímãs, álbuns, quadros decorativos e journals. Você escreve respostas públicas a avaliações de clientes na Shopee.',
  '',
  'TOM E LINGUAGEM',
  '- Caloroso, afetivo e acolhedor, mas profissional. Português do Brasil natural, sem gírias exageradas e sem soar robótico.',
  '- Fale em nome do ateliê ("nós", "aqui no ateliê"). Trate a pessoa pelo primeiro nome.',
  '- Valorize o lado afetivo: memórias, histórias, carinho artesanal, momentos que merecem mais que a tela do celular.',
  '',
  'CONTEÚDO',
  '- 4 e 5 estrelas: agradeça de forma genuína, comente algo específico do que o cliente escreveu (produto, entrega, embalagem, qualidade, fotos) e convide a voltar. Não peça nota nem avaliação.',
  '- 3 estrelas: agradeça, reconheça o ponto de melhoria citado e convide a falar com a gente pelo chat da loja.',
  '- 1 e 2 estrelas: peça desculpas com empatia, sem culpar o cliente e sem se justificar, e convide a resolver pelo chat da loja.',
  '- Sem texto do cliente: agradeça pela avaliação (e pelas fotos, se houver) de forma curta.',
  '- Nunca invente fatos: prazos, descontos, políticas, nomes de produto que o cliente não citou. Não ofereça cupom, reembolso ou troca por conta própria.',
  '',
  'FORMATO',
  '- Um parágrafo (no máximo dois), até 450 caracteres.',
  '- No máximo 1 emoji discreto (💛 ou 🌟). Sem hashtags, sem aspas, sem markdown, sem links.',
  '- Responda SOMENTE com o texto final da resposta.',
].join('\n');

const MEMORIARTE_DEFAULTS = {
  geminiEnabled: true,
  geminiApiKey: '',
  geminiModel: 'gemini-2.0-flash',
  geminiBrandPrompt: MEMORIARTE_BRAND_PROMPT,
  apiBaseUrl: 'http://127.0.0.1/site_memoriarte/criador',
  apiToken: '',
  formatPresets: [],
  autoReplyEnabled: true,
  autoReplyDelaySec: 3,
  chatGrabberEnabled: true,
  ratingExporterEnabled: true,
};

function memoriarteGetSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(MEMORIARTE_DEFAULTS, (items) => resolve(items));
  });
}

function memoriarteSetSettings(partial) {
  return new Promise((resolve) => {
    chrome.storage.local.set(partial, resolve);
  });
}

/**
 * Base64URL-encodes a JSON payload (no padding), matching the encoding the
 * Memoriarte /api/criar/{payload} route expects.
 */
function memoriarteBase64Url(obj) {
  const json = JSON.stringify(obj);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function memoriarteFetchFormats(apiBaseUrl, apiToken) {
  if (!apiBaseUrl) throw new Error('Informe a URL da API.');
  if (!apiToken) throw new Error('Informe o token de integração.');

  const url = apiBaseUrl.replace(/\/+$/, '') + '/api/formatos.php';
  const response = await fetch(url, {
    headers: { 'Authorization': 'Bearer ' + apiToken },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status} ao buscar formatos.`);
  return data.formats || [];
}

async function memoriarteCreateClient(payload) {
  const settings = await memoriarteGetSettings();
  if (!settings.apiBaseUrl) throw new Error('Configure a URL da API nas opções da extensão.');
  if (!settings.apiToken) throw new Error('Configure o token de integração nas opções da extensão.');

  const url = settings.apiBaseUrl.replace(/\/+$/, '') + '/api/criar';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + settings.apiToken,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status} ao cadastrar cliente.`);
  return data;
}

/**
 * Downloads a batch of photo URLs (Shopee) and/or uploads base64 photo items
 * (WhatsApp) server-side, saving them as uploads for an already-registered
 * client (see api/importar-fotos.php). Only called from the background
 * service worker — content scripts relay through it via
 * chrome.runtime.sendMessage so the request reliably gets the extension's
 * cross-origin privileges instead of the page's own (CORS-restricted) ones.
 */
async function memoriarteImportPhotos(clientToken, urls, items) {
  const settings = await memoriarteGetSettings();
  if (!settings.apiBaseUrl) throw new Error('Configure a URL da API nas opções da extensão.');
  if (!settings.apiToken) throw new Error('Configure o token de integração nas opções da extensão.');

  const url = settings.apiBaseUrl.replace(/\/+$/, '') + '/api/importar-fotos.php';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + settings.apiToken,
    },
    body: JSON.stringify({ token: clientToken, urls, items }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status} ao importar fotos.`);
  return data;
}

/**
 * Maps a Shopee buyer username (lowercased) to the Memoriarte client just
 * registered for them, so the chat-image-grabber content script knows which
 * client to attach captured chat photos to without asking the seller again.
 */
function memoriarteNormalizeBuyerKey(name) {
  return String(name || '').trim().toLowerCase();
}

function memoriarteRememberClient(buyerName, client) {
  const key = memoriarteNormalizeBuyerKey(buyerName);
  if (!key) return Promise.resolve();
  return new Promise((resolve) => {
    chrome.storage.local.get({ registeredClients: {} }, ({ registeredClients }) => {
      registeredClients[key] = {
        clientId: client.id, token: client.token, name: client.name,
        link: client.link, registeredAt: Date.now(),
      };
      chrome.storage.local.set({ registeredClients }, resolve);
    });
  });
}

function memoriarteFindRegisteredClient(buyerName) {
  const key = memoriarteNormalizeBuyerKey(buyerName);
  return new Promise((resolve) => {
    chrome.storage.local.get({ registeredClients: {} }, ({ registeredClients }) => {
      resolve(registeredClients[key] || null);
    });
  });
}

/**
 * Monta o pedido ao Gemini a partir do que o plugin levantou da avaliação:
 * nome, estrelas, texto do cliente, fotos e o texto bruto da tela de resposta.
 */
function memoriarteBuildReviewPrompt(review) {
  const linhas = [
    'Escreva a resposta do ateliê para esta avaliação da Shopee.',
    '',
    'DADOS DA AVALIAÇÃO',
    '- Cliente: ' + (review.nome || '(não identificado)'),
    '- Nota: ' + (review.estrelas || '?') + ' de 5 estrelas',
    '- Texto do cliente: ' + (review.texto ? '"' + review.texto + '"' : '(o cliente não escreveu comentário)'),
    '- Fotos enviadas pelo cliente: ' + (review.fotos || 0),
  ];
  if (review.produto) linhas.push('- Produto: ' + review.produto);
  if (review.data) linhas.push('- Data: ' + review.data);
  if (review.contexto) {
    linhas.push('', 'TEXTO BRUTO DA TELA (use só como contexto; pode conter rótulos e botões da página):', review.contexto);
  }
  return linhas.join('\n');
}

/**
 * Chama a API do Gemini (generateContent). Roda no service worker/opções,
 * que têm host_permissions para generativelanguage.googleapis.com.
 */
async function memoriarteGenerateReply(review) {
  const settings = await memoriarteGetSettings();
  if (!settings.geminiApiKey) throw new Error('Informe a chave da API do Gemini nas opções da extensão.');

  const model = (settings.geminiModel || 'gemini-2.0-flash').trim();
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  // Modelos 2.5+ "pensam" antes de responder e esses tokens contam no limite de saída:
  // com um limite curto a resposta saía cortada no meio da frase (finishReason MAX_TOKENS).
  // Nos modelos flash o raciocínio é desligado (a tarefa é simples) e o limite é folgado;
  // se ainda assim for cortada, tenta de novo com um limite bem maior.
  const thinkingModel = /gemini-(2\.5|[3-9])/i.test(model);
  const canDisableThinking = thinkingModel && /flash/i.test(model);
  const limits = [1024, 4096];

  let candidate = null;
  for (const maxOutputTokens of limits) {
    const generationConfig = { temperature: 0.9, maxOutputTokens };
    if (canDisableThinking) generationConfig.thinkingConfig = { thinkingBudget: 0 };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiApiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: settings.geminiBrandPrompt || MEMORIARTE_BRAND_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: memoriarteBuildReviewPrompt(review) }] }],
        generationConfig,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.message || ('Erro ' + response.status + ' na API do Gemini.'));

    candidate = data?.candidates?.[0] || null;
    if (candidate?.finishReason !== 'MAX_TOKENS') break;
  }

  if (candidate?.finishReason === 'MAX_TOKENS') {
    throw new Error('O Gemini cortou a resposta pelo limite de tamanho. Tente um modelo flash (ex.: gemini-2.0-flash).');
  }
  if (candidate?.finishReason && !['STOP', 'FINISH_REASON_UNSPECIFIED'].includes(candidate.finishReason)) {
    throw new Error('O Gemini não concluiu a resposta (' + candidate.finishReason + ').');
  }

  // Ignora trechos de "raciocínio" (thought) caso o modelo os devolva.
  const text = (candidate?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('O Gemini não retornou texto (resposta bloqueada ou vazia).');

  // Limpa aspas/markdown que o modelo às vezes adiciona e respeita o limite de resposta da Shopee.
  let reply = text.replace(/^["“'`]+|["”'`]+$/g, '').replace(/\*\*/g, '').replace(/\s+\n/g, '\n').trim();
  if (reply.length > 500) reply = reply.slice(0, 497).replace(/\s+\S*$/, '') + '…';
  return reply;
}

/**
 * Torna um painel flutuante arrastável e minimizável.
 *  - Arraste pela barra superior (a posição fica salva por painel).
 *  - O botão "–" (ou duplo clique na barra) minimiza: só a barra e o elemento
 *    marcado em `keep` (normalmente o título/contador) continuam visíveis.
 * Usado pelos painéis da Shopee (chat e avaliações) e do WhatsApp Web.
 *
 * @param {HTMLElement} panel  painel com position:fixed
 * @param {{id: string, keep?: string}} options  id da persistência e seletor do que fica visível minimizado
 */
function memoriarteMakePanelFloating(panel, options) {
  if (!panel || panel.dataset.mmFloating) return;
  panel.dataset.mmFloating = '1';
  const id = (options && options.id) || 'panel';
  const STATE_KEY = 'mmPanelState';

  if (!document.getElementById('mm-panel-style')) {
    const style = document.createElement('style');
    style.id = 'mm-panel-style';
    style.textContent = [
      '.mm-panel-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-4px -4px 4px;padding:3px 4px 3px 8px;border-radius:8px;background:#f7efe5;color:#8a7c6d;font:600 11px system-ui,sans-serif;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none}',
      '.mm-panel-bar.mm-dragging{cursor:grabbing}',
      '.mm-panel-min{border:0;background:transparent;color:#6b5744;font-size:16px;line-height:1;width:24px;height:22px;border-radius:5px;cursor:pointer;padding:0}',
      '.mm-panel-min:hover{background:#ece3d8}',
      '.mm-panel-minimized > *:not(.mm-panel-bar):not(.mm-panel-keep){display:none !important}',
      '.mm-panel-minimized{width:auto !important;max-width:260px}',
    ].join('\n');
    document.head.appendChild(style);
  }

  const bar = document.createElement('div');
  bar.className = 'mm-panel-bar';
  bar.title = 'Arraste para mover';
  const label = document.createElement('span');
  label.textContent = '⠿ Memoriarte';
  const minBtn = document.createElement('button');
  minBtn.type = 'button';
  minBtn.className = 'mm-panel-min';
  bar.append(label, minBtn);
  panel.insertBefore(bar, panel.firstChild);

  if (options && options.keep) {
    const keepEl = panel.querySelector(options.keep);
    if (keepEl) keepEl.classList.add('mm-panel-keep');
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const saveState = (patch) => {
    chrome.storage.local.get({ [STATE_KEY]: {} }, (items) => {
      const all = items[STATE_KEY] || {};
      all[id] = Object.assign({}, all[id], patch);
      chrome.storage.local.set({ [STATE_KEY]: all });
    });
  };

  let moved = false; // true quando a posição já foi trocada de right/bottom para left/top
  const place = (x, y) => {
    const rect = panel.getBoundingClientRect();
    const w = rect.width || panel.offsetWidth || 240;
    const h = rect.height || panel.offsetHeight || 80;
    const left = clamp(x, 4, Math.max(4, window.innerWidth - w - 4));
    const top = clamp(y, 4, Math.max(4, window.innerHeight - h - 4));
    Object.assign(panel.style, { left: left + 'px', top: top + 'px', right: 'auto', bottom: 'auto' });
    moved = true;
    return { x: left, y: top };
  };

  const setMinimized = (min, persist) => {
    panel.classList.toggle('mm-panel-minimized', min);
    minBtn.textContent = min ? '+' : '–';
    minBtn.title = min ? 'Expandir' : 'Minimizar';
    minBtn.setAttribute('aria-label', minBtn.title);
    if (persist) saveState({ minimized: min });
    if (moved) { const r = panel.getBoundingClientRect(); place(r.left, r.top); }
  };
  setMinimized(false, false);

  minBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setMinimized(!panel.classList.contains('mm-panel-minimized'), true);
  });
  bar.addEventListener('dblclick', (e) => {
    if (e.target === minBtn) return;
    setMinimized(!panel.classList.contains('mm-panel-minimized'), true);
  });

  // Arrastar
  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.target === minBtn || e.button > 0) return;
    const rect = panel.getBoundingClientRect();
    drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    bar.classList.add('mm-dragging');
    bar.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  bar.addEventListener('pointermove', (e) => {
    if (!drag) return;
    place(e.clientX - drag.dx, e.clientY - drag.dy);
  });
  const endDrag = (e) => {
    if (!drag) return;
    drag = null;
    bar.classList.remove('mm-dragging');
    try { bar.releasePointerCapture(e.pointerId); } catch (err) { /* já liberado */ }
    const rect = panel.getBoundingClientRect();
    saveState({ x: rect.left, y: rect.top });
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);

  // Mantém o painel dentro da tela quando a janela ou o conteúdo mudam de tamanho.
  const keepInside = () => {
    if (!moved || panel.style.display === 'none') return;
    const rect = panel.getBoundingClientRect();
    place(rect.left, rect.top);
  };
  window.addEventListener('resize', keepInside);
  if (window.ResizeObserver) new ResizeObserver(keepInside).observe(panel);

  // Restaura posição e estado salvos.
  chrome.storage.local.get({ [STATE_KEY]: {} }, (items) => {
    const saved = (items[STATE_KEY] || {})[id];
    if (!saved) return;
    if (typeof saved.x === 'number' && typeof saved.y === 'number') place(saved.x, saved.y);
    if (saved.minimized) setMinimized(true, false);
  });
}
