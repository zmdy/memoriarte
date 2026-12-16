// content/chat-image-grabber.js — captures full-resolution photos shown in
// the Shopee seller chat (and its image-preview popup) and offers a small
// floating button to download everything as separate files, so the seller
// doesn't need to save each photo by hand before sending it to Memoriarte.
// Adapted from a console snippet (CybernowChatShopee) into an always-on
// content script gated by the "chatGrabberEnabled" setting.
(function () {
  'use strict';

  const messageSectionSelector = '#messageSection';
  const chatImageSelector = `${messageSectionSelector} .ReactVirtualized__Grid__innerScrollContainer img`;
  const faqId = 'faqMessageSection';
  const popperContainerId = 'sidebar-panel-chat-popper-container';
  const IMAGE_MODIFIER_REGEX = /(@resize|@crop|@quality|@webp|@avif).*$/i;

  let enabled = true;
  let images = []; // apenas URLs em alta resolução (capturadas do popper)
  let clientName = 'Pedido_Shopee';
  let chatElement = null;
  let faqElement = null;
  let processedHighResUrls = new Set();
  let thumbToHighRes = new Map(); // thumbCleanUrl -> highResUrl
  let pendingThumbElements = new Map(); // thumbCleanUrl -> <img> element no #messageSection
  let grabbingHighRes = false;
  let badge = null;
  let initTimer = null;
  let msgObserver = null;
  let observedMsgSection = null;
  let syncTimer = null;

  function getElementByXpath(path) {
    return document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
  }
  function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
  function getCleanImageUrl(url) {
    if (!url) return '';
    return url.replace('_tn', '').replace(IMAGE_MODIFIER_REGEX, '');
  }

  function ensureBadge() {
    if (badge) return badge;
    badge = document.createElement('div');
    badge.id = 'mm-chat-grabber-badge';
    Object.assign(badge.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      display: 'none', flexDirection: 'column', gap: '6px',
      fontFamily: 'system-ui, sans-serif', fontSize: '13px',
      background: '#fff', border: '1px solid #ece3d8', borderRadius: '12px',
      padding: '10px', boxShadow: '0 4px 14px rgba(0,0,0,.2)', width: '230px',
    });

    const count = document.createElement('div');
    count.className = 'mm-badge-count';
    Object.assign(count.style, { fontWeight: '600', color: '#2b2118' });

    const btnLoadHighRes = document.createElement('button');
    btnLoadHighRes.type = 'button';
    btnLoadHighRes.className = 'mm-badge-load-hd';
    btnLoadHighRes.textContent = '🔍 Carregar alta resolução';
    styleBadgeButton(btnLoadHighRes, '#f7efe5', '#6b5744', '#ddcdb9');
    btnLoadHighRes.addEventListener('click', loadAllHighRes);

    const btnSend = document.createElement('button');
    btnSend.type = 'button';
    btnSend.className = 'mm-badge-send';
    btnSend.textContent = '⬆ Enviar para o sistema';
    styleBadgeButton(btnSend, '#b3673e', '#fff');
    btnSend.addEventListener('click', sendToSystem);

    const btnDownload = document.createElement('button');
    btnDownload.type = 'button';
    btnDownload.className = 'mm-badge-download';
    btnDownload.textContent = '⬇ Baixar localmente';
    styleBadgeButton(btnDownload, '#fff', '#6b5744', '#ddcdb9');
    btnDownload.addEventListener('click', startDownload);

    const status = document.createElement('div');
    status.className = 'mm-badge-status';
    Object.assign(status.style, { fontSize: '11px', color: '#8a7c6d', display: 'none' });

    badge.append(count, btnLoadHighRes, btnSend, btnDownload, status);
    document.body.appendChild(badge);
    memoriarteMakePanelFloating(badge, { id: 'shopee-chat', keep: '.mm-badge-count' });
    return badge;
  }

  function styleBadgeButton(el, bg, color, border) {
    Object.assign(el.style, {
      background: bg, color, border: border ? `1px solid ${border}` : 'none',
      borderRadius: '7px', padding: '8px 10px', fontSize: '12.5px', fontWeight: '600',
      cursor: 'pointer', fontFamily: 'inherit',
    });
  }

  function setBadgeStatus(message, isError) {
    const el = ensureBadge().querySelector('.mm-badge-status');
    el.textContent = message;
    el.style.color = isError ? '#c62828' : '#2e7d32';
    el.style.display = message ? 'block' : 'none';
  }

  function pendingThumbsCount() {
    let pending = 0;
    for (const [thumbUrl, imgEl] of pendingThumbElements.entries()) {
      if (!thumbToHighRes.has(thumbUrl) && imgEl && imgEl.isConnected) pending++;
    }
    return pending;
  }

  function updateBadge() {
    const el = ensureBadge();
    const pending = pendingThumbsCount();
    if (images.length === 0 && pending === 0) { el.style.display = 'none'; return; }
    el.style.display = 'flex';
    const total = images.length + pending;
    const countText = pending > 0
      ? `📸 ${images.length}/${total} foto${total > 1 ? 's' : ''} (alta res.)`
      : `📸 ${images.length} foto${images.length > 1 ? 's' : ''} (alta res.)`;
    el.querySelector('.mm-badge-count').textContent = `${countText}${clientName ? ' - ' + clientName : ''}`;
    const btnLoad = el.querySelector('.mm-badge-load-hd');
    if (btnLoad) btnLoad.style.display = pending > 0 ? 'block' : 'none';
  }

  function isChatPhotoThumb(img) {
    if (!img) return false;
    const rawUrl = img.src || img.getAttribute('data-src');
    if (!rawUrl || !/^https?:/i.test(rawUrl)) return false;
    if (/avatar|icon|logo|emoji|sticker/i.test((img.className || '') + ' ' + rawUrl)) return false;
    if (img.closest('[class*="avatar"], [class*="portrait"]')) return false;
    // Ignora miniaturas minúsculas (ícones de UI < 36px)
    const w = img.naturalWidth || img.clientWidth || img.width || 0;
    const h = img.naturalHeight || img.clientHeight || img.height || 0;
    if (w > 0 && h > 0 && Math.max(w, h) < 36) return false;
    return /shopee|susercontent/i.test(rawUrl);
  }

  function addHighResUrl(rawUrl, thumbUrl, imgEl) {
    const cleanUrl = getCleanImageUrl(rawUrl);
    if (!cleanUrl || !/^https?:/i.test(cleanUrl)) return false;
    // Nunca coloca na fila uma URL conhecida apenas como miniatura do chat se já temos a versão em alta resolução
    if (thumbUrl) thumbToHighRes.set(thumbUrl, cleanUrl);
    if (!processedHighResUrls.has(cleanUrl)) {
      const width = imgEl?.naturalWidth || 0;
      const height = imgEl?.naturalHeight || 0;
      images.push({ element: imgEl || null, url: cleanUrl, width, height });
      processedHighResUrls.add(cleanUrl);
      updateBadge();
      return true;
    }
    updateBadge();
    return false;
  }

  function fullScan() {
    const messageSection = chatElement?.querySelector(messageSectionSelector);
    if (messageSection) {
      messageSection.querySelectorAll(chatImageSelector.replace(`${messageSectionSelector} `, ''))
        .forEach((img) => {
          if (!isChatPhotoThumb(img)) return;
          const thumbClean = getCleanImageUrl(img.src || img.getAttribute('data-src'));
          if (thumbClean) pendingThumbElements.set(thumbClean, img);
        });
    }
    if (faqElement) {
      faqElement.querySelectorAll('img').forEach((img) => {
        if (!isChatPhotoThumb(img)) return;
        const thumbClean = getCleanImageUrl(img.src || img.getAttribute('data-src'));
        if (thumbClean) pendingThumbElements.set(thumbClean, img);
      });
    }
    updateBadge();
  }

  function getPopperImageEl() {
    const container = document.getElementById(popperContainerId);
    if (!container) return null;
    const imgs = Array.from(container.querySelectorAll('img'));
    return imgs.find((img) => {
      const src = img.src || '';
      return /^https?:/i.test(src) && !/avatar|icon|logo/i.test((img.className || '') + ' ' + src);
    }) || null;
  }

  async function waitForPopperHighRes(prevSrc, timeoutMs = 6000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const img = getPopperImageEl();
      if (img) {
        const clean = getCleanImageUrl(img.src);
        if (clean && clean !== prevSrc && img.complete && img.naturalWidth > 0) {
          return img;
        }
      }
      await delay(100);
    }
    const fallbackImg = getPopperImageEl();
    if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) return fallbackImg;
    return null;
  }

  function closePopper() {
    const container = document.getElementById(popperContainerId);
    if (!container) return;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    const closeBtn = container.querySelector('[class*="close"], button[aria-label*="close" i], button[aria-label*="fechar" i]');
    if (closeBtn) closeBtn.click();
  }

  async function loadAllHighRes() {
    if (grabbingHighRes) return false;
    fullScan();
    const queue = Array.from(pendingThumbElements.entries())
      .filter(([thumbUrl, imgEl]) => !thumbToHighRes.has(thumbUrl) && imgEl && imgEl.isConnected);
    if (!queue.length) {
      updateBadge();
      return true;
    }

    grabbingHighRes = true;
    const el = ensureBadge();
    const btnLoad = el.querySelector('.mm-badge-load-hd');
    const btnSend = el.querySelector('.mm-badge-send');
    const btnDownload = el.querySelector('.mm-badge-download');
    if (btnLoad) btnLoad.disabled = true;
    if (btnSend) btnSend.disabled = true;
    if (btnDownload) btnDownload.disabled = true;

    try {
      for (let i = 0; i < queue.length; i++) {
        const [thumbUrl, thumbEl] = queue[i];
        setBadgeStatus(`Carregando foto ${i + 1}/${queue.length} em alta res.…`);
        const currentPopper = getPopperImageEl();
        const prevSrc = currentPopper ? getCleanImageUrl(currentPopper.src) : '';

        thumbEl.scrollIntoView({ block: 'center', behavior: 'instant' });
        await delay(80);
        const clickTarget = thumbEl.closest('[role="button"], button, a') || thumbEl;
        clickTarget.click();

        const loadedImg = await waitForPopperHighRes(prevSrc, 6500);
        if (loadedImg) {
          addHighResUrl(loadedImg.src, thumbUrl, loadedImg);
        }
        await delay(150);
      }
      closePopper();
      setBadgeStatus(`✅ ${images.length} foto(s) em alta resolução pronta(s).`);
      return true;
    } finally {
      grabbingHighRes = false;
      if (btnLoad) btnLoad.disabled = false;
      if (btnSend) btnSend.disabled = false;
      if (btnDownload) btnDownload.disabled = false;
      updateBadge();
    }
  }

  function startPopperObserver() {
    const targetNode = document.getElementById(popperContainerId);
    if (!targetNode) { setTimeout(startPopperObserver, 2000); return; }

    const observer = new MutationObserver(() => {
      if (grabbingHighRes) return; // durante o lote, loadAllHighRes controla a captura pareada
      const img = getPopperImageEl();
      if (!img) return;
      const tryCapture = () => {
        if (img.naturalWidth > 0) addHighResUrl(img.src, null, img);
      };
      if (img.complete && img.naturalWidth > 0) tryCapture();
      else img.addEventListener('load', tryCapture, { once: true });
    });
    observer.observe(targetNode, { attributes: true, childList: true, subtree: true, attributeFilter: ['src'] });
  }

  function startFaqObserver() {
    new MutationObserver(() => {
      const currentFaq = document.querySelector(`#${faqId}`);
      if (currentFaq && currentFaq !== faqElement) {
        faqElement = currentFaq;
        fullScan();
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  function bindMsgSectionObserver(msgSection) {
    if (msgObserver) msgObserver.disconnect();
    msgObserver = new MutationObserver(() => fullScan());
    msgObserver.observe(msgSection, { childList: true, subtree: true });
    observedMsgSection = msgSection;
  }

  function getCurrentChatName() {
    const nameEl = document.querySelector('._1Koxjpjhfs .UcYjICexD_') || chatElement?.querySelectorAll('div')[8];
    return nameEl ? (nameEl.innerText || nameEl.innerHTML).trim() : '';
  }

  /**
   * Re-checks which conversation is open. Switching chats in Shopee's SPA
   * doesn't reliably re-fire the existing observers (the chat widget often
   * reuses/replaces nodes instead of emitting the mutations we watch for),
   * so this polls instead of relying only on MutationObserver callbacks —
   * it resets captured images when the buyer name changes, and rebinds the
   * observer whenever the #messageSection node itself gets swapped out.
   */
  function syncActiveChat() {
    if (!enabled) return;
    const el = getElementByXpath('//*[@id="sidebar-minichat-list"]/div[3]');
    if (!el) return;
    chatElement = el;

    const name = getCurrentChatName();
    if (name && name !== clientName) {
      clientName = name;
      images = [];
      processedHighResUrls = new Set();
      thumbToHighRes = new Map();
      pendingThumbElements = new Map();
      updateBadge();
    }

    const msgSection = chatElement.querySelector(messageSectionSelector);
    if (msgSection && msgSection !== observedMsgSection) {
      bindMsgSectionObserver(msgSection);
    }

    fullScan();
  }

  function tryInitialize() {
    if (!enabled) return;
    chatElement = getElementByXpath('//*[@id="sidebar-minichat-list"]/div[3]');
    if (!chatElement) {
      // The chat panel is a lazily-mounted SPA widget — keep polling quietly
      // instead of failing once at document_idle like the original script did.
      initTimer = setTimeout(tryInitialize, 3000);
      return;
    }
    clientName = getCurrentChatName() || 'Pedido_Shopee';

    const msgSection = chatElement.querySelector(messageSectionSelector);
    if (msgSection) bindMsgSectionObserver(msgSection);
    startFaqObserver();
    startPopperObserver();
    fullScan();

    clearInterval(syncTimer);
    syncTimer = setInterval(syncActiveChat, 1500);
  }

  async function startDownload() {
    if (pendingThumbsCount() > 0) {
      await loadAllHighRes();
    }
    if (images.length === 0) return;
    const btn = ensureBadge().querySelector('.mm-badge-download');
    btn.disabled = true;
    for (let i = 0; i < images.length; i++) {
      const fileName = `${clientName.replace(/\s+/g, '_')}_${i + 1}.jpg`;
      setBadgeStatus(`Baixando ${i + 1}/${images.length}…`);
      try {
        const response = await fetch(images[i].url);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = fileName;
        document.body.appendChild(a); a.click();
        URL.revokeObjectURL(url); a.remove();
        await delay(800);
      } catch (e) { /* keep going — one failed image shouldn't stop the batch */ }
    }
    setBadgeStatus(`✅ ${images.length} foto(s) em alta resolução baixada(s).`);
    btn.disabled = false;
  }

  /**
   * Sends every captured high-res chat image URL to the Memoriarte API, which
   * downloads and saves them against the client registered (via the
   * popup) for this chat's buyer username — no local save/upload needed.
   */
  async function sendToSystem() {
    if (pendingThumbsCount() > 0) {
      await loadAllHighRes();
    }
    if (images.length === 0) return;
    const btn = ensureBadge().querySelector('.mm-badge-send');

    memoriarteFindRegisteredClient(clientName).then((match) => {
      if (!match) {
        setBadgeStatus('Cadastre este cliente pelo popup da extensão primeiro.', true);
        return;
      }
      btn.disabled = true;
      setBadgeStatus(`Enviando ${images.length} foto(s)…`);
      chrome.runtime.sendMessage(
        { type: 'MM_IMPORT_PHOTOS', clientToken: match.token, urls: images.map((i) => i.url) },
        (response) => {
          btn.disabled = false;
          if (chrome.runtime.lastError) {
            setBadgeStatus(chrome.runtime.lastError.message, true);
            return;
          }
          if (!response?.ok) {
            setBadgeStatus(response?.error || 'Erro ao enviar fotos.', true);
            return;
          }
          const { imported, results } = response.data;
          const skipped = results.filter((r) => r.status !== 'ok').length;
          setBadgeStatus(
            `✅ ${imported} foto(s) enviada(s) para ${match.name}.` + (skipped ? ` ${skipped} não enviada(s).` : ''),
          );
        },
      );
    });
  }

  function applyEnabled(nextEnabled) {
    enabled = nextEnabled;
    if (!enabled) {
      clearTimeout(initTimer);
      clearInterval(syncTimer);
      if (badge) badge.style.display = 'none';
      return;
    }
    if (!chatElement) {
      tryInitialize();
      return;
    }
    clearInterval(syncTimer);
    syncTimer = setInterval(syncActiveChat, 1500);
  }

  chrome.storage.local.get({ chatGrabberEnabled: true }, (items) => applyEnabled(items.chatGrabberEnabled));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.chatGrabberEnabled) applyEnabled(changes.chatGrabberEnabled.newValue);
  });
})();
