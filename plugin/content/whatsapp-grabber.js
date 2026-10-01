// content/whatsapp-grabber.js — captures photos (and lists file attachments)
// from the currently open WhatsApp Web conversation and offers bulk local
// download plus "send to the system" for photos, mirroring the Shopee chat
// grabber. WhatsApp Web's own ids/classes are randomized per build (hashed
// utility classes), so everything here is anchored on the stable
// data-testid attributes WhatsApp itself uses for automated testing —
// matched with plain CSS attribute selectors, which do the same job as an
// XPath here without the extra verbosity.
(function () {
  'use strict';

  let enabled = true;
  let panel = null;
  let chatTitle = '';
  let images = []; // [{ src }]
  let documents = []; // [{ element, filename }]
  let panelObserver = null;
  let syncTimer = null;

  function getChatTitle() {
    const el = document.querySelector('[data-testid="conversation-info-header-chat-title"]');
    return el ? el.textContent.trim() : '';
  }

  function getMessagesRoot() {
    return document.querySelector('[data-testid="conversation-panel-messages"]');
  }

  function parseDocumentFilename(el) {
    const title = el.getAttribute('title') || '';
    const m = title.match(/"([^"]+)"/);
    return m ? m[1] : 'arquivo';
  }

  function scanConversation() {
    const root = getMessagesRoot();
    if (!root) { images = []; documents = []; updatePanel(); return; }

    images = Array.from(root.querySelectorAll('[data-testid="image-thumb"] img[src^="blob:"]'))
      .map((img) => ({ src: img.src }));

    documents = Array.from(root.querySelectorAll('[data-testid="document-thumb"]'))
      .map((el) => ({ element: el, filename: parseDocumentFilename(el) }));

    updatePanel();
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mm-wa-grabber-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      display: 'none', flexDirection: 'column', gap: '6px',
      fontFamily: 'system-ui, sans-serif', fontSize: '13px',
      background: '#fff', border: '1px solid #ece3d8', borderRadius: '12px',
      padding: '10px', boxShadow: '0 4px 14px rgba(0,0,0,.2)', width: '250px',
    });

    const title = document.createElement('div');
    title.className = 'mm-wa-title';
    Object.assign(title.style, { fontWeight: '600', color: '#2b2118' });

    const counts = document.createElement('div');
    counts.className = 'mm-wa-counts';
    Object.assign(counts.style, { fontSize: '11.5px', color: '#8a7c6d' });

    const btnSend = document.createElement('button');
    btnSend.type = 'button';
    btnSend.className = 'mm-wa-send';
    btnSend.textContent = '⬆ Enviar fotos para o sistema';
    styleButton(btnSend, '#b3673e', '#fff');
    btnSend.addEventListener('click', sendPhotosToSystem);

    const btnDownloadPhotos = document.createElement('button');
    btnDownloadPhotos.type = 'button';
    btnDownloadPhotos.className = 'mm-wa-download-photos';
    btnDownloadPhotos.textContent = '⬇ Baixar fotos localmente';
    styleButton(btnDownloadPhotos, '#fff', '#6b5744', '#ddcdb9');
    btnDownloadPhotos.addEventListener('click', downloadPhotosLocally);

    const btnDownloadDocs = document.createElement('button');
    btnDownloadDocs.type = 'button';
    btnDownloadDocs.className = 'mm-wa-download-docs';
    btnDownloadDocs.textContent = '⬇ Baixar arquivos anexados';
    styleButton(btnDownloadDocs, '#fff', '#6b5744', '#ddcdb9');
    btnDownloadDocs.addEventListener('click', downloadDocumentsLocally);

    const linkRow = document.createElement('div');
    linkRow.className = 'mm-wa-link-row';
    Object.assign(linkRow.style, { display: 'none', gap: '4px' });
    const linkInput = document.createElement('input');
    linkInput.type = 'text';
    linkInput.placeholder = 'Token do cliente (link)';
    linkInput.className = 'mm-wa-link-input';
    Object.assign(linkInput.style, {
      flex: '1', minWidth: '0', border: '1px solid #ddcdb9', borderRadius: '6px',
      padding: '6px 7px', fontSize: '12px', fontFamily: 'inherit',
    });
    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.textContent = 'Vincular';
    styleButton(linkBtn, '#fff', '#6b5744', '#ddcdb9');
    linkBtn.style.flex = '0 0 auto';
    linkBtn.addEventListener('click', () => linkClientManually(linkInput.value.trim()));
    linkRow.append(linkInput, linkBtn);

    const status = document.createElement('div');
    status.className = 'mm-wa-status';
    Object.assign(status.style, { fontSize: '11px', color: '#8a7c6d', display: 'none' });

    panel.append(title, counts, btnSend, btnDownloadPhotos, btnDownloadDocs, linkRow, status);
    document.body.appendChild(panel);
    return panel;
  }

  function styleButton(el, bg, color, border) {
    Object.assign(el.style, {
      background: bg, color, border: border ? `1px solid ${border}` : 'none',
      borderRadius: '7px', padding: '8px 10px', fontSize: '12.5px', fontWeight: '600',
      cursor: 'pointer', fontFamily: 'inherit',
    });
  }

  function setStatus(message, isError) {
    const el = ensurePanel().querySelector('.mm-wa-status');
    el.textContent = message || '';
    el.style.color = isError ? '#c62828' : '#2e7d32';
    el.style.display = message ? 'block' : 'none';
  }

  function updatePanel() {
    const el = ensurePanel();
    if (!chatTitle || (images.length === 0 && documents.length === 0)) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'flex';
    el.querySelector('.mm-wa-title').textContent = `💬 ${chatTitle}`;
    el.querySelector('.mm-wa-counts').textContent =
      `${images.length} foto(s) · ${documents.length} arquivo(s) visíveis na conversa`;
    el.querySelector('.mm-wa-send').style.display = images.length ? 'block' : 'none';
    el.querySelector('.mm-wa-download-photos').style.display = images.length ? 'block' : 'none';
    el.querySelector('.mm-wa-download-docs').style.display = documents.length ? 'block' : 'none';
  }

  function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  async function downloadPhotosLocally() {
    if (images.length === 0) return;
    const btn = ensurePanel().querySelector('.mm-wa-download-photos');
    btn.disabled = true;
    for (let i = 0; i < images.length; i++) {
      setStatus(`Baixando foto ${i + 1}/${images.length}…`);
      try {
        const blob = await (await fetch(images[i].src)).blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${safeName(chatTitle)}_${i + 1}.jpg`;
        document.body.appendChild(a); a.click();
        URL.revokeObjectURL(url); a.remove();
        await delay(500);
      } catch (e) { /* keep going */ }
    }
    setStatus(`✅ ${images.length} foto(s) baixada(s).`);
    btn.disabled = false;
  }

  /**
   * document-thumb is WhatsApp's own "click to decrypt and download" button
   * — there's no blob URL available ahead of time like with images, so bulk
   * download here just triggers that native flow for each file in sequence
   * instead of reading the bytes ourselves (which WhatsApp never exposes to
   * the page for these attachments until the moment you click to save one).
   */
  async function downloadDocumentsLocally() {
    if (documents.length === 0) return;
    const btn = ensurePanel().querySelector('.mm-wa-download-docs');
    btn.disabled = true;
    for (let i = 0; i < documents.length; i++) {
      setStatus(`Baixando arquivo ${i + 1}/${documents.length}: ${documents[i].filename}…`);
      documents[i].element.click();
      await delay(1200);
    }
    setStatus(`✅ ${documents.length} arquivo(s) enviado(s) para a pasta de downloads do navegador.`);
    btn.disabled = false;
  }

  function safeName(name) {
    return (name || 'whatsapp').replace(/\s+/g, '_').replace(/[^\w-]/g, '');
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function sendPhotosToSystem() {
    if (images.length === 0) return;
    const btn = ensurePanel().querySelector('.mm-wa-send');

    const match = await memoriarteFindRegisteredClient(chatTitle);
    if (!match) {
      setStatus('Nenhum cliente vinculado a esta conversa. Cole o token do link abaixo.', true);
      ensurePanel().querySelector('.mm-wa-link-row').style.display = 'flex';
      return;
    }

    btn.disabled = true;
    setStatus(`Preparando ${images.length} foto(s)…`);
    try {
      const items = [];
      for (let i = 0; i < images.length; i++) {
        setStatus(`Lendo foto ${i + 1}/${images.length}…`);
        const blob = await (await fetch(images[i].src)).blob();
        const dataUri = await blobToBase64(blob);
        items.push({ filename: `${safeName(chatTitle)}_${i + 1}.jpg`, data: dataUri });
      }
      setStatus(`Enviando ${items.length} foto(s) para o sistema…`);
      chrome.runtime.sendMessage(
        { type: 'MM_IMPORT_PHOTOS', clientToken: match.token, items },
        (response) => {
          btn.disabled = false;
          if (chrome.runtime.lastError) { setStatus(chrome.runtime.lastError.message, true); return; }
          if (!response?.ok) { setStatus(response?.error || 'Erro ao enviar fotos.', true); return; }
          const { imported, results } = response.data;
          const skipped = results.filter((r) => r.status !== 'ok').length;
          setStatus(`✅ ${imported} foto(s) enviada(s) para ${match.name}.` + (skipped ? ` ${skipped} não enviada(s).` : ''));
        },
      );
    } catch (err) {
      btn.disabled = false;
      setStatus(err.message || 'Erro ao preparar as fotos.', true);
    }
  }

  async function linkClientManually(token) {
    if (!token) { setStatus('Cole o token do link do cliente.', true); return; }
    await memoriarteRememberClient(chatTitle, { id: null, token, name: chatTitle, link: '' });
    ensurePanel().querySelector('.mm-wa-link-row').style.display = 'none';
    setStatus('Cliente vinculado a esta conversa. Clique em "Enviar fotos" novamente.');
  }

  function syncChat() {
    if (!enabled) return;
    const title = getChatTitle();
    if (title !== chatTitle) {
      chatTitle = title;
      ensurePanel().querySelector('.mm-wa-link-row').style.display = 'none';
    }
    scanConversation();

    const root = getMessagesRoot();
    if (root && panelObserver?.target !== root) {
      panelObserver?.disconnect?.();
      const obs = new MutationObserver(() => scanConversation());
      obs.observe(root, { childList: true, subtree: true });
      obs.target = root;
      panelObserver = obs;
    }
  }

  function applyEnabled(nextEnabled) {
    enabled = nextEnabled;
    clearInterval(syncTimer);
    if (!enabled) {
      if (panel) panel.style.display = 'none';
      return;
    }
    syncTimer = setInterval(syncChat, 1500);
    syncChat();
  }

  chrome.storage.local.get({ chatGrabberEnabled: true }, (items) => applyEnabled(items.chatGrabberEnabled));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.chatGrabberEnabled) applyEnabled(changes.chatGrabberEnabled.newValue);
  });
})();
