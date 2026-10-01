// shared.js — storage helpers used by popup.js and options.js.
// Loaded as a plain <script> (no ES module) so it works from both pages.

const MEMORIARTE_DEFAULTS = {
  apiBaseUrl: 'http://127.0.0.1/site_memoriarte/criador',
  apiToken: '',
  formatPresets: [],
  autoReplyEnabled: true,
  chatGrabberEnabled: true,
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
