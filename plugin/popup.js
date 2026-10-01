// popup.js — scrapes the Shopee "Meus Pedidos" list from the active tab and
// lets the seller register each order as a Memoriarte client via /api/criar.

const ORDERS_URL_PATTERN = /^https:\/\/seller\.shopee\.com\.br\/portal\/sale\/order/;

const els = {
  toast: document.getElementById('mm-toast'),
  loading: document.getElementById('mm-state-loading'),
  wrongPage: document.getElementById('mm-state-wrong-page'),
  noConfig: document.getElementById('mm-state-no-config'),
  empty: document.getElementById('mm-state-empty'),
  list: document.getElementById('mm-order-list'),
};

function showToast(message, isSuccess) {
  els.toast.textContent = message;
  els.toast.className = 'mm-toast show' + (isSuccess ? ' success' : '');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { els.toast.className = 'mm-toast'; }, 3200);
}

function setState(name) {
  ['loading', 'wrongPage', 'noConfig', 'empty'].forEach((k) => { els[k].hidden = k !== name; });
  els.list.hidden = name !== 'list';
}

document.getElementById('btn-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('btn-open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('btn-refresh').addEventListener('click', () => init());
document.getElementById('btn-open-orders').addEventListener('click', () => {
  chrome.tabs.create({ url: 'https://seller.shopee.com.br/portal/sale/order' });
});

/**
 * Runs inside the Shopee page (via chrome.scripting.executeScript), so it
 * must be fully self-contained — no references to anything outside itself.
 */
function scrapeShopeeOrders() {
  const cards = Array.from(document.querySelectorAll('a.order-card[data-testid="order-item"]'));
  return cards.map((card) => {
    const orderSnRaw = card.querySelector('.order-sn')?.textContent || '';
    const orderId = orderSnRaw.replace(/ID do Pedido/i, '').trim();
    const buyerName = (card.querySelector('.buyer-username')?.textContent || '').trim();
    const avatar = card.querySelector('.buyer-portrait')?.getAttribute('src') || '';
    const status = (card.querySelector('.status-wrapper .status')?.textContent || '').trim();
    const items = Array.from(card.querySelectorAll('.item')).map((item) => ({
      name: (item.querySelector('.item-name')?.textContent || '').trim(),
      variation: (item.querySelector('.item-description')?.textContent || '').trim(),
    }));
    return { orderId, buyerName, avatar, status, items };
  }).filter((o) => o.orderId || o.buyerName);
}

function guessQuantity(items) {
  for (const item of items) {
    const m = (item.variation + ' ' + item.name).match(/(\d+)\s*(?:fotos?|un(?:idades?)?)/i);
    if (m) return Math.max(1, parseInt(m[1], 10));
  }
  return 1;
}

function buildFormatRow(presets, defaultQty) {
  const tpl = document.getElementById('tpl-format-row');
  const node = tpl.content.firstElementChild.cloneNode(true);
  const select = node.querySelector('.mm-fr-preset');
  if (presets.length) {
    select.innerHTML = presets.map((p) => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join('');
  } else {
    select.innerHTML = '<option value="">Cadastre formatos nas opções…</option>';
  }
  node.querySelector('.mm-fr-qty').value = defaultQty || 1;
  node.querySelector('.mm-fr-remove').addEventListener('click', () => node.remove());
  return node;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderOrder(order, settings) {
  const tpl = document.getElementById('tpl-order-item');
  const node = tpl.content.firstElementChild.cloneNode(true);

  const avatar = node.querySelector('.mm-avatar');
  avatar.src = order.avatar || 'icons/icon48.png';
  node.querySelector('.mm-buyer-name').textContent = order.buyerName || '(sem nome)';
  node.querySelector('.mm-order-sn').textContent = order.orderId ? `Pedido ${order.orderId}` : '';
  node.querySelector('.mm-item-name').textContent = order.items.map((i) => i.name).join(', ') || '';
  const statusBadge = node.querySelector('.mm-status-badge');
  statusBadge.textContent = order.status || '';
  if (!order.status) statusBadge.hidden = true;

  const btnRegister = node.querySelector('.mm-btn-register');
  const btnCopy = node.querySelector('.mm-btn-copy');
  const form = node.querySelector('.mm-register-form');
  const formatRows = node.querySelector('.mm-format-rows');
  const btnAddFormat = node.querySelector('.mm-btn-add-format');
  const btnCancel = node.querySelector('.mm-btn-cancel');

  formatRows.appendChild(buildFormatRow(settings.formatPresets, guessQuantity(order.items)));
  btnAddFormat.addEventListener('click', () => {
    formatRows.appendChild(buildFormatRow(settings.formatPresets, 1));
  });

  btnRegister.addEventListener('click', () => {
    form.querySelector('.mm-f-name').value = order.buyerName || '';
    form.querySelector('.mm-f-order-id').value = order.orderId || '';
    form.hidden = false;
    btnRegister.hidden = true;
  });
  btnCancel.addEventListener('click', () => {
    form.hidden = true;
    btnRegister.hidden = false;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('.mm-f-name').value.trim();
    const orderIdValue = form.querySelector('.mm-f-order-id').value.trim();
    const formats = Array.from(formatRows.querySelectorAll('.mm-format-row')).map((row) => ({
      format_template_id: parseInt(row.querySelector('.mm-fr-preset').value, 10),
      quantity: parseInt(row.querySelector('.mm-fr-qty').value, 10) || 0,
    })).filter((f) => f.format_template_id && f.quantity > 0);

    if (!name) { showToast('Informe o nome do cliente.'); return; }
    if (!formats.length) { showToast('Adicione ao menos um formato (configure em Opções).'); return; }

    const submitBtn = form.querySelector('.mm-btn-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Cadastrando…';
    try {
      const data = await memoriarteCreateClient({
        name, order_id: orderIdValue, order_source: 'Shopee', formats,
      });
      // Remembered by Shopee buyer username, so the chat-image-grabber
      // content script knows which client to send captured photos to.
      await memoriarteRememberClient(order.buyerName, data.client);
      form.hidden = true;
      btnCopy.hidden = false;
      btnCopy.dataset.link = data.client.link;
      showToast('Cliente cadastrado! Link pronto para copiar.', true);
    } catch (err) {
      showToast(err.message || 'Erro ao cadastrar cliente.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Cadastrar e gerar link';
    }
  });

  btnCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btnCopy.dataset.link);
      showToast('Link copiado! Envie para o cliente.', true);
    } catch {
      showToast('Não foi possível copiar automaticamente. Copie manualmente: ' + btnCopy.dataset.link);
    }
  });

  return node;
}

async function init() {
  setState('loading');
  els.list.innerHTML = '';

  const settings = await memoriarteGetSettings();
  if (!settings.apiBaseUrl || !settings.apiToken) {
    setState('noConfig');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !ORDERS_URL_PATTERN.test(tab.url || '')) {
    setState('wrongPage');
    return;
  }

  let orders = [];
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapeShopeeOrders,
    });
    orders = result || [];
  } catch (err) {
    showToast('Não foi possível ler os pedidos desta página.');
    setState('empty');
    return;
  }

  if (!orders.length) {
    setState('empty');
    return;
  }

  setState('list');
  const frag = document.createDocumentFragment();
  orders.forEach((order) => frag.appendChild(renderOrder(order, settings)));
  els.list.appendChild(frag);
}

init();
