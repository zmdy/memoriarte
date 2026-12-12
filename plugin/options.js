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
  const autoReplyDelaySec = Math.max(1, Math.min(120, parseInt(document.getElementById('auto-reply-delay').value, 10) || 3));
  const chatGrabberEnabled = document.getElementById('toggle-chat-grabber').checked;
  const ratingExporterEnabled = document.getElementById('toggle-rating-exporter').checked;

  const geminiEnabled = document.getElementById('toggle-gemini').checked;
  const geminiApiKey = document.getElementById('gemini-key').value.trim();
  const geminiModel = document.getElementById('gemini-model').value.trim() || 'gemini-2.0-flash';
  const geminiBrandPrompt = document.getElementById('gemini-prompt').value.trim() || MEMORIARTE_BRAND_PROMPT;

  await memoriarteSetSettings({
    apiBaseUrl, apiToken, formatPresets, autoReplyEnabled, autoReplyDelaySec, chatGrabberEnabled, ratingExporterEnabled,
    geminiEnabled, geminiApiKey, geminiModel, geminiBrandPrompt,
  });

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
  document.getElementById('auto-reply-delay').value = settings.autoReplyDelaySec || 3;
  document.getElementById('toggle-chat-grabber').checked = settings.chatGrabberEnabled;
  document.getElementById('toggle-rating-exporter').checked = settings.ratingExporterEnabled;
  document.getElementById('toggle-gemini').checked = settings.geminiEnabled;
  document.getElementById('gemini-key').value = settings.geminiApiKey;
  document.getElementById('gemini-model').value = settings.geminiModel;
  document.getElementById('gemini-prompt').value = settings.geminiBrandPrompt;
  if (settings.formatPresets.length) {
    settings.formatPresets.forEach((p) => addFormatRow(p.id, p.label));
  } else {
    addFormatRow('', '');
  }
})();

document.getElementById('btn-gemini-reset').addEventListener('click', () => {
  document.getElementById('gemini-prompt').value = MEMORIARTE_BRAND_PROMPT;
});

// Testa a chave/modelo/instruções que estão na tela (mesmo sem salvar).
document.getElementById('btn-gemini-test').addEventListener('click', async () => {
  const button = document.getElementById('btn-gemini-test');
  const out = document.getElementById('gemini-test-result');
  const original = button.textContent;
  button.disabled = true;
  button.textContent = 'Gerando…';
  out.style.display = 'none';
  try {
    await memoriarteSetSettings({
      geminiApiKey: document.getElementById('gemini-key').value.trim(),
      geminiModel: document.getElementById('gemini-model').value.trim() || 'gemini-2.0-flash',
      geminiBrandPrompt: document.getElementById('gemini-prompt').value.trim() || MEMORIARTE_BRAND_PROMPT,
    });
    const reply = await memoriarteGenerateReply({
      nome: 'Mariana', estrelas: 5, fotos: 1, produto: 'Foto-ímãs personalizados',
      texto: 'Chegou super rápido e as fotos ficaram lindas na minha geladeira! Amei o capricho na embalagem.',
    });
    out.style.color = '#2e7d32';
    out.textContent = reply;
  } catch (err) {
    out.style.color = '#c62828';
    out.textContent = err.message || 'Erro ao chamar o Gemini.';
  } finally {
    out.style.display = 'block';
    button.disabled = false;
    button.textContent = original;
  }
});
