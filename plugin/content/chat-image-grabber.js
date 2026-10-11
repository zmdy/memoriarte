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
  let images = [];
  let clientName = 'Pedido_Shopee';
  let chatElement = null;
  let faqElement = null;
  let processedImageUrls = new Set();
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

    badge.append(count, btnSend, btnDownload, status);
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

  function updateBadge() {
    const el = ensureBadge();
    if (images.length === 0) { el.style.display = 'none'; return; }
    el.style.display = 'flex';
    el.querySelector('.mm-badge-count').textContent =
      `📸 ${images.length} foto${images.length > 1 ? 's' : ''}${clientName ? ' - ' + clientName : ''}`;
  }

  function addImagesToList(imgElements) {
    let newFound = 0;
    imgElements.forEach((img) => {
      const rawUrl = img.src || img.getAttribute('data-src');
      if (!rawUrl) return;
      const cleanUrl = getCleanImageUrl(rawUrl);
      if (!processedImageUrls.has(cleanUrl)) {
        images.push({ element: img, url: cleanUrl });
        processedImageUrls.add(cleanUrl);
        newFound++;
      }
    });
    if (newFound > 0) updateBadge();
    return newFound;
  }

  function fullScan() {
    const found = [];
    const messageSection = chatElement?.querySelector(messageSectionSelector);
    if (messageSection) {
      messageSection.querySelectorAll(chatImageSelector.replace(`${messageSectionSelector} `, ''))
        .forEach((img) => found.push(img));
    }
    if (faqElement) {
      faqElement.querySelectorAll('img').forEach((img) => found.push(img));
    }
    addImagesToList(found);
  }

  function startPopperObserver() {
    const targetNode = document.getElementById(popperContainerId);
    if (!targetNode) { setTimeout(startPopperObserver, 2000); return; }

    const observer = new MutationObserver((mutationsList) => {
      const foundInPopper = [];
      for (const mutation of mutationsList) {
        if (mutation.type === 'attributes' && mutation.target.tagName === 'IMG') {
          foundInPopper.push(mutation.target);
        } else if (mutation.type === 'childList') {
          const img = targetNode.querySelector('div div img');
          if (img) foundInPopper.push(img);
        }
      }
      if (foundInPopper.length > 0) addImagesToList(foundInPopper);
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
      processedImageUrls = new Set();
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
    setBadgeStatus(`✅ ${images.length} foto(s) baixada(s).`);
    btn.disabled = false;
  }

  /**
   * Sends every captured chat image URL to the Memoriarte API, which
   * downloads and saves them against the client registered (via the
   * popup) for this chat's buyer username — no local save/upload needed.
   */
  function sendToSystem() {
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
