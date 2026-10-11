// background.js — service worker. Content scripts can't reliably bypass a
// page's own CORS restrictions with fetch(), but extension-privileged
// contexts (this worker, the popup, the options page) can for any host
// listed in host_permissions — so the chat-image-grabber content script
// relays its "send these photos to the API" request here instead of
// calling fetch() directly from the Shopee page.
importScripts('shared.js');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'MM_GEMINI_REPLY') {
    memoriarteGenerateReply(message.review)
      .then((reply) => sendResponse({ ok: true, reply }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }
  if (message?.type !== 'MM_IMPORT_PHOTOS') return false;
  memoriarteImportPhotos(message.clientToken, message.urls, message.items)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
  return true; // keep the message channel open for the async response
});
