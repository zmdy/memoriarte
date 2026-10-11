// content/whatsapp-grabber.js — captures photos (and lists file attachments)
// from the currently open WhatsApp Web conversation and offers bulk local
// download plus "send to the system" for photos, mirroring the Shopee chat
// grabber. WhatsApp Web's own ids/classes are randomized per build (hashed
// utility classes), so everything here is anchored on the stable
// data-testid attributes WhatsApp itself uses for automated testing —
// matched with plain CSS attribute selectors, which do the same job as an
// XPath here without the extra verbosity.
//
// WhatsApp virtualizes the message list: only messages currently scrolled
// into view exist in the DOM at all, older ones are unmounted completely.
// A plain querySelectorAll() scan therefore only ever sees a handful of
// messages and loses track of earlier ones as you scroll — what's captured
// is persisted per-conversation (chrome.storage.local) so the count only
// grows and survives reloads, instead of flickering with scroll position.
(function () {
  'use strict';

  const STORAGE_KEY = 'mmWaCapture';

  let enabled = true;
  let panel = null;
  let chatTitle = '';
  let capture = { images: [], docKeys: [], expandedAlbumIds: [] }; // persisted accumulator for the active chat
  let visibleDocByKey = new Map(); // key -> live element, rebuilt every scan (not persisted)
  let panelObserver = null;
  let syncTimer = null;
  let busy = false; // true while an auto-scroll action is running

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

  function getDocKey(el) {
    const wrapper = el.closest('[data-testid^="conv-msg-"]');
    if (wrapper) return wrapper.getAttribute('data-testid');
    // Fallback for markup without a conv-msg wrapper: filename + on-screen
    // position is stable enough to dedupe within a single scan pass.
    return parseDocumentFilename(el) + '|' + Math.round(el.getBoundingClientRect().top);
  }

  // ---------------------------------------------------------------------
  // Persistence (per chat title)
  // ---------------------------------------------------------------------
  function loadCapture(title) {
    return new Promise((resolve) => {
      chrome.storage.local.get({ [STORAGE_KEY]: {} }, (items) => {
        const saved = items[STORAGE_KEY][title];
        resolve(saved
          ? { images: saved.images || [], docKeys: saved.docKeys || [], expandedAlbumIds: saved.expandedAlbumIds || [] }
          : { images: [], docKeys: [], expandedAlbumIds: [] });
      });
    });
  }
  function saveCapture(title, data) {
    return new Promise((resolve) => {
      chrome.storage.local.get({ [STORAGE_KEY]: {} }, (items) => {
        const all = items[STORAGE_KEY];
        all[title] = data;
        chrome.storage.local.set({ [STORAGE_KEY]: all }, resolve);
      });
    });
  }
  function clearCapture(title) {
    return new Promise((resolve) => {
      chrome.storage.local.get({ [STORAGE_KEY]: {} }, (items) => {
        const all = items[STORAGE_KEY];
        delete all[title];
        chrome.storage.local.set({ [STORAGE_KEY]: all }, resolve);
      });
    });
  }

  /** Merges whatever's currently rendered into the persisted accumulator. Returns true if anything new was found. */
  function mergeVisibleIntoCapture() {
    const root = getMessagesRoot();
    if (!root) return false;
    let changed = false;

    const knownImages = new Set(capture.images);
    root.querySelectorAll('[data-testid="image-thumb"] img[src^="blob:"]').forEach((img) => {
      if (!knownImages.has(img.src)) { knownImages.add(img.src); capture.images.push(img.src); changed = true; }
    });

    visibleDocByKey = new Map();
    const knownDocs = new Set(capture.docKeys);
    root.querySelectorAll('[data-testid="document-thumb"]').forEach((el) => {
      const key = getDocKey(el);
      visibleDocByKey.set(key, el);
      if (!knownDocs.has(key)) { knownDocs.add(key); capture.docKeys.push(key); changed = true; }
    });

    return changed;
  }

  /**
   * Finds image-thumb tiles inside an album that are the last visible one
   * and carry a "+N" overlay (collapsed items WhatsApp didn't render
   * individually, e.g. "+11" over a 14-photo album). Each is keyed by the
   * stable conv-msg id of its message so an album is only ever expanded
   * once, even though the overlay stays in the DOM after expansion.
   */
  function findOverflowThumbs(root) {
    const found = [];
    root.querySelectorAll('[data-testid="media-album"]').forEach((album) => {
      const overlay = Array.from(album.querySelectorAll('span')).find((s) => /^\+\d+$/.test((s.textContent || '').trim()));
      if (!overlay) return;
      const thumb = overlay.closest('div')?.querySelector('[data-testid="image-thumb"]')
        || overlay.parentElement?.querySelector('[data-testid="image-thumb"]');
      if (!thumb) return;
      const wrapper = album.closest('[data-testid^="conv-msg-"]');
      const msgId = wrapper ? wrapper.getAttribute('data-testid') : null;
      if (!msgId || capture.expandedAlbumIds.includes(msgId)) return;
      found.push({ thumb, msgId });
    });
    return found;
  }

  /**
   * Assumes a media-viewer-modal is already open (positioned on the last
   * photo of the album, which is what clicking the "+N" overlay opens).
   * Walks backward via "Anterior" capturing every frame's blob src until
   * that button is disabled (meaning we're at photo 1), then closes the
   * modal via "Fechar".
   */
  async function collectFromOpenViewer() {
    await delay(500); // let the first frame load
    let added = 0;
    for (let i = 0; i < 100; i++) {
      const modal = document.querySelector('[data-testid="media-viewer-modal"]');
      if (!modal) break;
      const img = modal.querySelector('[data-testid="media-image"] img[src^="blob:"]');
      if (img && img.src && !capture.images.includes(img.src)) {
        capture.images.push(img.src);
        added++;
      }
      const prevBtn = modal.querySelector('button[aria-label="Anterior"]');
      if (!prevBtn || prevBtn.getAttribute('aria-disabled') === 'true' || prevBtn.disabled) break;
      prevBtn.click();
      await delay(550);
    }
    const closeBtn = document.querySelector('[data-testid="media-viewer-modal"] button[aria-label="Fechar"]');
    if (closeBtn) closeBtn.click();
    await delay(300);
    return added;
  }

  /** Opens and walks every not-yet-expanded "+N" album overflow currently on screen. */
  async function expandOverflowAlbums() {
    const root = getMessagesRoot();
    if (!root) return false;
    let changed = false;
    let overflow = findOverflowThumbs(root);
    while (overflow.length) {
      const { thumb, msgId } = overflow[0];
      thumb.click();
      await delay(600);
      if (document.querySelector('[data-testid="media-viewer-modal"]')) {
        const added = await collectFromOpenViewer();
        if (added) changed = true;
      }
      capture.expandedAlbumIds.push(msgId);
      changed = true;
      overflow = findOverflowThumbs(root);
    }
    return changed;
  }

  function scanConversation() {
    if (busy) return; // an auto-scroll action already owns the scroll position
    if (mergeVisibleIntoCapture()) saveCapture(chatTitle, capture);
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

    const btnScroll = document.createElement('button');
    btnScroll.type = 'button';
    btnScroll.className = 'mm-wa-scroll-load';
    btnScroll.textContent = '⟳ Rolar conversa e carregar tudo';
    styleButton(btnScroll, '#fff', '#6b5744', '#ddcdb9');
    btnScroll.addEventListener('click', () => runScrollPass());

    const btnDownloadDocs = document.createElement('button');
    btnDownloadDocs.type = 'button';
    btnDownloadDocs.className = 'mm-wa-download-docs';
    btnDownloadDocs.textContent = '⬇ Baixar arquivos anexados';
    styleButton(btnDownloadDocs, '#fff', '#6b5744', '#ddcdb9');
    btnDownloadDocs.addEventListener('click', downloadDocumentsLocally);

    const btnClear = document.createElement('button');
    btnClear.type = 'button';
    btnClear.className = 'mm-wa-clear';
    btnClear.textContent = '🗑 Esquecer capturados desta conversa';
    styleButton(btnClear, '#fff', '#a06a3a', '#ece3d8');
    btnClear.style.fontSize = '11px';
    btnClear.addEventListener('click', clearThisChatCapture);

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

    panel.append(title, counts, btnSend, btnDownloadPhotos, btnScroll, btnDownloadDocs, btnClear, linkRow, status);
    document.body.appendChild(panel);
    memoriarteMakePanelFloating(panel, { id: 'whatsapp', keep: '.mm-wa-title' });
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
    if (!chatTitle || (capture.images.length === 0 && capture.docKeys.length === 0)) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'flex';
    el.querySelector('.mm-wa-title').textContent = `💬 ${chatTitle}`;
    el.querySelector('.mm-wa-counts').textContent =
      `${capture.images.length} foto(s) · ${capture.docKeys.length} arquivo(s) capturados até agora`;
    el.querySelector('.mm-wa-send').style.display = capture.images.length ? 'block' : 'none';
    el.querySelector('.mm-wa-download-photos').style.display = capture.images.length ? 'block' : 'none';
    el.querySelector('.mm-wa-download-docs').style.display = capture.docKeys.length ? 'block' : 'none';
  }

  function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  /**
   * Scrolls the conversation from the newest message all the way up to the
   * top, merging newly-rendered messages into the persisted accumulator at
   * every step — this is what actually finds messages beyond whatever
   * happened to be on screen when the panel opened. `onDocument`, if given,
   * is awaited on every new document-thumb found (used to click-download
   * attachments as they appear, since WhatsApp only decrypts those on click
   * and we can't hold onto a reference from an earlier, now-unmounted scan).
   */
  async function runScrollPass(onDocument) {
    const root = getMessagesRoot();
    if (!root) return;
    busy = true;
    setStatus('Rolando a conversa para carregar o histórico…');
    try {
      root.scrollTop = root.scrollHeight;
      await delay(400);

      let stable = 0;
      for (let step = 0; step < 120; step++) {
        let changed = mergeVisibleIntoCapture();
        const albumChanged = await expandOverflowAlbums();
        if (albumChanged) changed = true;
        if (changed) await saveCapture(chatTitle, capture);
        if (onDocument) {
          // visibleDocByKey only ever holds this tick's on-screen elements —
          // dedupe by key (not by DOM node identity: WhatsApp's virtualized
          // list can recycle the same node for a different file as you
          // scroll, so a flag stored on the element would be unreliable).
          for (const [key, el] of visibleDocByKey) {
            await onDocument(key, el);
          }
        }
        updatePanel();
        setStatus(`Rolando… ${capture.images.length} foto(s), ${capture.docKeys.length} arquivo(s) encontrados.`);

        if (root.scrollTop <= 0) { stable++; if (stable >= 2) break; } else { stable = 0; }
        const before = root.scrollTop;
        root.scrollTop = Math.max(0, root.scrollTop - 1100);
        await delay(550);
        if (root.scrollTop === before) { stable++; if (stable >= 3) break; }
      }
      mergeVisibleIntoCapture();
      await saveCapture(chatTitle, capture);
      updatePanel();
    } finally {
      busy = false;
    }
  }

  async function downloadPhotosLocally() {
    if (capture.images.length === 0) return;
    const btn = ensurePanel().querySelector('.mm-wa-download-photos');
    btn.disabled = true;
    for (let i = 0; i < capture.images.length; i++) {
      setStatus(`Baixando foto ${i + 1}/${capture.images.length}…`);
      try {
        const blob = await (await fetch(capture.images[i])).blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${safeName(chatTitle)}_${i + 1}.jpg`;
        document.body.appendChild(a); a.click();
        URL.revokeObjectURL(url); a.remove();
        await delay(500);
      } catch (e) { /* keep going */ }
    }
    setStatus(`✅ ${capture.images.length} foto(s) baixada(s).`);
    btn.disabled = false;
  }

  /**
   * document-thumb is WhatsApp's own "click to decrypt and download" button
   * — there's no blob URL available ahead of time like with images, so bulk
   * download here scrolls the whole history, clicking each new attachment
   * the moment it's found (we can't store the element for later: it gets
   * unmounted again as soon as you scroll past it).
   */
  async function downloadDocumentsLocally() {
    const btn = ensurePanel().querySelector('.mm-wa-download-docs');
    btn.disabled = true;
    const clicked = new Set();
    let count = 0;
    await runScrollPass(async (key, el) => {
      if (clicked.has(key)) return;
      clicked.add(key);
      count++;
      setStatus(`Baixando arquivo ${count}: ${parseDocumentFilename(el)}…`);
      el.click();
      await delay(1200);
    });
    setStatus(`✅ ${count} arquivo(s) enviado(s) para a pasta de downloads do navegador.`);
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
    if (capture.images.length === 0) return;
    const btn = ensurePanel().querySelector('.mm-wa-send');

    const match = await memoriarteFindRegisteredClient(chatTitle);
    if (!match) {
      setStatus('Nenhum cliente vinculado a esta conversa. Cole o token do link abaixo.', true);
      ensurePanel().querySelector('.mm-wa-link-row').style.display = 'flex';
      return;
    }

    btn.disabled = true;
    setStatus(`Preparando ${capture.images.length} foto(s)…`);
    try {
      const items = [];
      for (let i = 0; i < capture.images.length; i++) {
        setStatus(`Lendo foto ${i + 1}/${capture.images.length}…`);
        const blob = await (await fetch(capture.images[i])).blob();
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

  async function clearThisChatCapture() {
    if (!chatTitle) return;
    if (!confirm('Esquecer as fotos e arquivos já capturados nesta conversa? Role a conversa de novo para recapturar.')) return;
    await clearCapture(chatTitle);
    capture = { images: [], docKeys: [], expandedAlbumIds: [] };
    updatePanel();
    setStatus('Captura desta conversa reiniciada.');
  }

  async function syncChat() {
    if (!enabled || busy) return;
    const title = getChatTitle();
    if (title !== chatTitle) {
      chatTitle = title;
      capture = chatTitle ? await loadCapture(chatTitle) : { images: [], docKeys: [], expandedAlbumIds: [] };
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
