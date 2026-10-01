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
