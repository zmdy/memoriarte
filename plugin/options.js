// options.js — API config, local format-template presets, and toggles for
// the two automation content scripts.

const formatRowsEl = document.getElementById('format-rows');

function addFormatRow(id, label) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `
    <input type="number" class="qty fr-id" min="1" placeholder="ID" value="${id ?? ''}">
    <input type="text" class="fr-label" placeholder="Nome (ex.: Polaroid 10x15)" value="${label ? escapeHtml(label) : ''}">
    <button type="button" class="btn-remove">×</button>
  `;
  row.querySelector('.btn-remove').addEventListener('click', () => row.remove());
  formatRowsEl.appendChild(row);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

document.getElementById('btn-add-format').addEventListener('click', () => addFormatRow('', ''));

document.getElementById('btn-fetch-formats').addEventListener('click', async () => {
  const button = document.getElementById('btn-fetch-formats');
  const status = document.getElementById('format-fetch-status');
  const apiBaseUrl = document.getElementById('api-base-url').value.trim().replace(/\/+$/, '');
  const apiToken = document.getElementById('api-token').value.trim();

  button.disabled = true;
  const originalLabel = button.textContent;
  button.textContent = 'Buscando…';
  status.style.display = 'none';
  try {
    const formats = await memoriarteFetchFormats(apiBaseUrl, apiToken);
    if (!formats.length) throw new Error('Nenhum formato cadastrado no dashboard ainda.');
    formatRowsEl.innerHTML = '';
    formats.forEach((f) => addFormatRow(f.id, f.name));
    status.style.color = '#2e7d32';
    status.textContent = `✅ ${formats.length} formato(s) importado(s). Clique em "Salvar configurações" para manter.`;
    status.style.display = 'block';
  } catch (err) {
    status.style.color = '#c62828';
    status.textContent = err.message || 'Erro ao buscar formatos.';
    status.style.display = 'block';
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
});

document.getElementById('btn-save').addEventListener('click', async () => {
  const apiBaseUrl = document.getElementById('api-base-url').value.trim().replace(/\/+$/, '');
  const apiToken = document.getElementById('api-token').value.trim();
  const formatPresets = Array.from(formatRowsEl.querySelectorAll('.row')).map((row) => ({
    id: parseInt(row.querySelector('.fr-id').value, 10),
    label: row.querySelector('.fr-label').value.trim(),
  })).filter((p) => p.id && p.label);
  const autoReplyEnabled = document.getElementById('toggle-auto-reply').checked;
  const chatGrabberEnabled = document.getElementById('toggle-chat-grabber').checked;

  await memoriarteSetSettings({ apiBaseUrl, apiToken, formatPresets, autoReplyEnabled, chatGrabberEnabled });

  const status = document.getElementById('status');
  status.style.display = 'block';
  clearTimeout(addFormatRow._t);
  addFormatRow._t = setTimeout(() => { status.style.display = 'none'; }, 2500);
});

(async function load() {
  const settings = await memoriarteGetSettings();
  document.getElementById('api-base-url').value = settings.apiBaseUrl;
  document.getElementById('api-token').value = settings.apiToken;
  document.getElementById('toggle-auto-reply').checked = settings.autoReplyEnabled;
  document.getElementById('toggle-chat-grabber').checked = settings.chatGrabberEnabled;
  if (settings.formatPresets.length) {
    settings.formatPresets.forEach((p) => addFormatRow(p.id, p.label));
  } else {
    addFormatRow('', '');
  }
})();
