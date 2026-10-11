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
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiApiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: settings.geminiBrandPrompt || MEMORIARTE_BRAND_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: memoriarteBuildReviewPrompt(review) }] }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 400 },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || ('Erro ' + response.status + ' na API do Gemini.'));

  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('O Gemini não retornou texto (resposta bloqueada ou vazia).');

  // Limpa aspas/markdown que o modelo às vezes adiciona e respeita o limite de resposta da Shopee.
  let reply = text.replace(/^["“'`]+|["”'`]+$/g, '').replace(/\*\*/g, '').replace(/\s+\n/g, '\n').trim();
  if (reply.length > 500) reply = reply.slice(0, 497).replace(/\s+\S*$/, '') + '…';
  return reply;
}
