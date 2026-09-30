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
    badge = document.createElement('button');
    badge.id = 'mm-chat-grabber-badge';
    badge.type = 'button';
    Object.assign(badge.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      background: '#b3673e', color: '#fff', border: 'none', borderRadius: '999px',
      padding: '10px 16px', fontSize: '13px', fontFamily: 'system-ui, sans-serif',
      fontWeight: '600', boxShadow: '0 4px 14px rgba(0,0,0,.25)', cursor: 'pointer', display: 'none',
    });
    badge.addEventListener('click', startDownload);
    document.body.appendChild(badge);
    return badge;
  }

  function updateBadge() {
    const el = ensureBadge();
    if (images.length === 0) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.textContent = `📸 Baixar ${images.length} foto${images.length > 1 ? 's' : ''} do chat`;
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

  function startChatObservers() {
    if (chatElement) {
      const msgSection = chatElement.querySelector(messageSectionSelector);
      if (msgSection) {
        new MutationObserver(() => fullScan()).observe(msgSection, { childList: true, subtree: true });
      }
    }
    new MutationObserver(() => {
      const currentFaq = document.querySelector(`#${faqId}`);
      if (currentFaq && currentFaq !== faqElement) {
        faqElement = currentFaq;
        fullScan();
      }
    }).observe(document.body, { childList: true, subtree: true });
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
    const nameEl = document.querySelector('._1Koxjpjhfs .UcYjICexD_') || chatElement.querySelectorAll('div')[8];
    clientName = nameEl ? (nameEl.innerText || nameEl.innerHTML).trim() : 'Pedido_Shopee';

    startChatObservers();
    startPopperObserver();
    fullScan();
  }

  async function startDownload() {
    if (images.length === 0) return;
    const el = ensureBadge();
    const originalText = el.textContent;
    el.disabled = true;
    for (let i = 0; i < images.length; i++) {
      const fileName = `${clientName.replace(/\s+/g, '_')}_${i + 1}.jpg`;
      el.textContent = `Baixando ${i + 1}/${images.length}…`;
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
    el.disabled = false;
    el.textContent = originalText;
  }

  function applyEnabled(nextEnabled) {
    enabled = nextEnabled;
    if (!enabled) {
      clearTimeout(initTimer);
      if (badge) badge.style.display = 'none';
      return;
    }
    if (!chatElement) tryInitialize();
  }

  chrome.storage.local.get({ chatGrabberEnabled: true }, (items) => applyEnabled(items.chatGrabberEnabled));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.chatGrabberEnabled) applyEnabled(changes.chatGrabberEnabled.newValue);
  });
})();
