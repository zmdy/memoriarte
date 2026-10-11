// content/rating-exporter.js — painel flutuante da página de gestão de
// avaliações da Shopee (seller.shopee.com.br/portal/settings/shop/rating).
// Identifica as avaliações da tela (nota, autor, texto, data e imagens),
// acumula as que forem aparecendo ao navegar pelas páginas da lista e gera
// um arquivo HTML único com as avaliações das estrelas escolhidas.
//
// A Shopee não expõe uma API pública para isso, então a leitura é feita pelo
// DOM de forma tolerante: a partir dos grupos de 5 estrelas encontra o
// "cartão" de cada avaliação e extrai os campos por heurística.
(function () {
  'use strict';

  const PAGE_PATH = '/portal/settings/shop/rating';
  const STAR_FRONT_SELECTOR = '[class*="rate-star__front"], [class*="star__front"]';
  const IMAGE_MODIFIER_REGEX = /(@resize|@crop|@quality|@webp|@avif).*$/i;
  const DATE_REGEX = /\b\d{2}[-/.]\d{2}[-/.]\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b|\b\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/;
  const IGNORED_LINE = /^(responder|editar|ocultar|denunciar|ver mais|ver menos|[0-9]+\s*curtida|útil|[\d.,]+)$/i;

  const reviews = new Map(); // chave -> avaliação (acumula entre páginas)
  let panel = null;
  let onPage = false;
  let scanTimer = null;
  let busy = false;
  let observer = null;
  let enabled = true;

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const cleanText = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getCleanImageUrl(url) {
    return url ? url.replace('_tn', '').replace(IMAGE_MODIFIER_REGEX, '') : '';
  }

  // ───────────────────────── Leitura da página ─────────────────────────

  /** Retorna os grupos de estrelas (um por avaliação, e talvez o resumo da loja). */
  function findStarGroups() {
    const groups = new Set();
    document.querySelectorAll(STAR_FRONT_SELECTOR).forEach((front) => {
      let node = front.parentElement;
      while (node && node.querySelectorAll(STAR_FRONT_SELECTOR).length < 5) node = node.parentElement;
      if (node && node.querySelectorAll(STAR_FRONT_SELECTOR).length === 5) groups.add(node);
    });
    return Array.from(groups);
  }

  function countStars(group) {
    let filled = 0;
    group.querySelectorAll(STAR_FRONT_SELECTOR).forEach((star) => {
      const width = (star.getAttribute('style') || '').match(/width:\s*([\d.]+)%/);
      if (width ? Number(width[1]) >= 99 : (star.getAttribute('style') || '').includes('100%')) filled++;
    });
    return filled;
  }

  /** Sobe a partir do grupo de estrelas até o maior ancestral que ainda contém só uma avaliação. */
  function cardOf(group, allGroups) {
    let card = group;
    while (card.parentElement && card.parentElement !== document.body) {
      const parent = card.parentElement;
      const others = allGroups.filter((g) => g !== group && parent.contains(g));
      if (others.length) break;
      card = parent;
    }
    return card;
  }

  function isAvatar(el, rect) {
    const radius = getComputedStyle(el).borderRadius || '';
    return /avatar|portrait|head|logo|icon/i.test(el.className + ' ' + (el.getAttribute('src') || ''))
      || ((radius.includes('50%') || parseFloat(radius) >= Math.min(rect.width, rect.height) / 2) && rect.width < 90)
      || (rect.width < 60 && rect.height < 60);
  }

  function extractImages(card) {
    const urls = [];
    const push = (u) => {
      const clean = getCleanImageUrl(u);
      if (clean && /^(https?:|data:image)/.test(clean) && !urls.includes(clean)) urls.push(clean);
    };
    card.querySelectorAll('img').forEach((img) => {
      const rect = img.getBoundingClientRect();
      if (isAvatar(img, rect)) return;
      push(img.currentSrc || img.src || img.getAttribute('data-src'));
    });
    card.querySelectorAll('div, span, a').forEach((el) => {
      const bg = getComputedStyle(el).backgroundImage;
      const match = bg && bg.match(/url\(["']?(https?:[^"')]+)["']?\)/);
      if (!match) return;
      const rect = el.getBoundingClientRect();
      if (isAvatar(el, rect)) return;
      push(match[1]);
    });
    return urls;
  }

  function extractReview(card, group) {
    const stars = countStars(group);
    const lines = (card.innerText || '').split('\n').map(cleanText).filter(Boolean);

    const dateMatch = (card.innerText || '').match(DATE_REGEX);
    const data = dateMatch ? dateMatch[0] : '';

    const authorEl = card.querySelector('[class*="author"], [class*="username"], [class*="user-name"], [class*="buyer"]');
    let autor = cleanText(authorEl?.textContent);
    if (!autor) {
      autor = lines.find((l) => l.length <= 40 && !IGNORED_LINE.test(l) && !DATE_REGEX.test(l) && !/:$/.test(l)) || '';
    }

    const variacaoLine = lines.find((l) => /^(varia[cç][aã]o|classifica[cç][aã]o|produto)\b/i.test(l)) || '';

    let resposta = '';
    const replyIdx = lines.findIndex((l) => /resposta do vendedor|resposta da loja|seller'?s? response/i.test(l));
    if (replyIdx >= 0) resposta = lines.slice(replyIdx + 1).join(' ');
    const body = replyIdx >= 0 ? lines.slice(0, replyIdx) : lines;

    const candidates = body.filter((l) => l !== autor && l !== variacaoLine && l !== data && !DATE_REGEX.test(l)
      && !IGNORED_LINE.test(l) && l.length >= 3 && !/:$/.test(l));
    const texto = candidates.sort((a, b) => b.length - a.length)[0] || '';

    const detalhes = body.filter((l) => /:\s*\S/.test(l) && l !== texto && l !== variacaoLine && l.length < 90 && !DATE_REGEX.test(l));

    return {
      estrelas: stars,
      autor,
      data,
      texto,
      variacao: variacaoLine,
      detalhes,
      resposta,
      imagens: extractImages(card),
      videos: card.querySelectorAll('video').length,
    };
  }

  function reviewKey(r) {
    return [r.autor, r.data, r.estrelas, r.texto.slice(0, 80), r.imagens[0] || ''].join('|');
  }

  function scanPage() {
    if (!onPage || !enabled) return 0;
    const groups = findStarGroups();
    let added = 0;
    groups.forEach((group) => {
      const card = cardOf(group, groups);
      const review = extractReview(card, group);
      // Ignora o resumo da loja (estrelas sem autor/texto/imagem) e itens sem nota.
      if (!review.estrelas || (!review.texto && !review.imagens.length && !review.autor)) return;
      const key = reviewKey(review);
      if (!reviews.has(key)) {
        reviews.set(key, review);
        added++;
      } else {
        Object.assign(reviews.get(key), review, { imagens: reviews.get(key).imagens.length >= review.imagens.length ? reviews.get(key).imagens : review.imagens });
      }
    });
    if (added) updatePanel();
    return added;
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scanPage, 600);
  }

  // ───────────────────────── Navegação automática ─────────────────────────

  function findNextButton() {
    const selectors = [
      '.eds-react-pagination-pager__button-next',
      'button[class*="pager__button-next"]',
      'li[class*="pagination-next"] button',
      'button[class*="pagination"][class*="next"]',
      'button[aria-label*="next" i]',
      'button[aria-label*="próxima" i]',
      'button[aria-label*="proxima" i]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function isDisabled(el) {
    return el.disabled || el.getAttribute('aria-disabled') === 'true' || /disabled/i.test(el.className);
  }

  async function crawlAllPages() {
    if (busy) return;
    busy = true;
    const btn = panel.querySelector('.mm-rt-crawl');
    btn.disabled = true;
    let pages = 0;
    try {
      scanPage();
      while (pages < 120) {
        const next = findNextButton();
        if (!next || isDisabled(next)) break;
        const before = reviews.size;
        next.click();
        pages++;
        setStatus(`Percorrendo páginas… ${pages} • ${reviews.size} avaliação(ões)`);
        // espera a lista trocar: tenta por até ~6 s
        for (let i = 0; i < 12; i++) {
          await delay(500);
          scanPage();
          if (reviews.size > before) break;
        }
        if (reviews.size === before) break;
      }
      setStatus(`✅ ${reviews.size} avaliação(ões) capturada(s) em ${pages + 1} página(s).`);
    } finally {
      btn.disabled = false;
      busy = false;
    }
  }

  // ───────────────────────── Geração do HTML ─────────────────────────

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function embedImage(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('http ' + response.status);
      return await blobToDataUrl(await response.blob());
    } catch (e) {
      return url; // mantém o link original se não for possível incorporar
    }
  }

  function selectedStars() {
    return Array.from(panel.querySelectorAll('.mm-rt-star:checked')).map((el) => Number(el.value));
  }

  function filteredReviews() {
    const stars = selectedStars();
    const onlyPhotos = panel.querySelector('.mm-rt-onlyphotos').checked;
    return Array.from(reviews.values())
      .filter((r) => stars.includes(r.estrelas) && (!onlyPhotos || r.imagens.length))
      .sort((a, b) => b.estrelas - a.estrelas);
  }

  function buildHtml(list, title) {
    const average = list.length ? (list.reduce((s, r) => s + r.estrelas, 0) / list.length).toFixed(1) : '0.0';
    const byStar = [5, 4, 3, 2, 1].map((n) => [n, list.filter((r) => r.estrelas === n).length]).filter(([, c]) => c);
    const cards = list.map((r) => `
      <article class="card">
        <header>
          <span class="stars" aria-label="${r.estrelas} estrelas">${'★'.repeat(r.estrelas)}<i>${'★'.repeat(5 - r.estrelas)}</i></span>
          <span class="autor">${escapeHtml(r.autor || 'Cliente Shopee')}</span>
          ${r.data ? `<time>${escapeHtml(r.data)}</time>` : ''}
        </header>
        ${r.variacao ? `<p class="variacao">${escapeHtml(r.variacao)}</p>` : ''}
        ${r.texto ? `<p class="texto">${escapeHtml(r.texto)}</p>` : '<p class="texto vazio">Avaliação sem comentário.</p>'}
        ${r.detalhes.length ? `<ul class="detalhes">${r.detalhes.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>` : ''}
        ${r.imagens.length ? `<div class="fotos">${r.imagens.map((u) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener"><img src="${escapeHtml(u)}" alt="Foto da avaliação" loading="lazy"></a>`).join('')}</div>` : ''}
        ${r.resposta ? `<div class="resposta"><strong>Resposta do ateliê</strong><p>${escapeHtml(r.resposta)}</p></div>` : ''}
      </article>`).join('\n');

    return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font:16px/1.6 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2b2118;background:#faf7f3}
  .wrap{max-width:980px;margin:0 auto;padding:40px 20px}
  h1{font-size:28px;margin:0 0 6px}
  .resumo{color:#6b5744;margin:0 0 28px}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}
  .chips span{background:#f1e7da;border-radius:999px;padding:5px 14px;font-size:14px;font-weight:600;color:#6b5744}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px;align-items:start}
  .card{background:#fff;border:1px solid #ece3d8;border-radius:16px;padding:18px 20px;box-shadow:0 2px 8px rgba(43,33,24,.05)}
  .card header{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-bottom:8px}
  .stars{color:#e8a06a;letter-spacing:2px;font-size:17px}
  .stars i{font-style:normal;color:#e6dccf}
  .autor{font-weight:700}
  time{color:#8a7c6d;font-size:13px;margin-left:auto}
  .variacao{margin:0 0 8px;font-size:13px;color:#8a7c6d}
  .texto{margin:0 0 10px;white-space:pre-line}
  .texto.vazio{color:#8a7c6d;font-style:italic}
  .detalhes{margin:0 0 10px;padding-left:18px;color:#6b5744;font-size:14px}
  .fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin-bottom:10px}
  .fotos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block}
  .resposta{background:#faf3ea;border-left:3px solid #c97c54;border-radius:8px;padding:10px 14px;font-size:14px}
  .resposta p{margin:4px 0 0}
  footer{margin-top:32px;color:#8a7c6d;font-size:13px;text-align:center}
</style>
</head>
<body>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <p class="resumo">${list.length} avaliação(ões) • nota média ${average} ★</p>
  <div class="chips">${byStar.map(([n, c]) => `<span>${n} ★ — ${c}</span>`).join('')}</div>
  <section class="grid">
${cards}
  </section>
  <footer>Gerado em ${new Date().toLocaleDateString('pt-BR')} pela extensão Memoriarte.</footer>
</div>
</body>
</html>`;
  }

  async function exportHtml() {
    if (busy) return;
    scanPage();
    const list = filteredReviews();
    if (!list.length) {
      setStatus('Nenhuma avaliação para as estrelas escolhidas.', true);
      return;
    }
    busy = true;
    const btn = panel.querySelector('.mm-rt-export');
    btn.disabled = true;
    try {
      const embed = panel.querySelector('.mm-rt-embed').checked;
      const prepared = list.map((r) => ({ ...r }));
      if (embed) {
        const total = prepared.reduce((s, r) => s + r.imagens.length, 0);
        let done = 0;
        for (const r of prepared) {
          const converted = [];
          for (const url of r.imagens) {
            setStatus(`Incorporando imagens… ${++done}/${total}`);
            converted.push(await embedImage(url));
          }
          r.imagens = converted;
        }
      }
      const stars = selectedStars().sort((a, b) => b - a);
      const html = buildHtml(prepared, 'Avaliações — Ateliê Memoriarte');
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `avaliacoes_${new Date().toISOString().slice(0, 10)}_${stars.join('-')}estrelas.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatus(`✅ HTML gerado com ${prepared.length} avaliação(ões).`);
    } catch (err) {
      setStatus(err?.message || 'Erro ao gerar o HTML.', true);
    } finally {
      btn.disabled = false;
      busy = false;
    }
  }

  // ───────────────────────── Painel ─────────────────────────

  function styleButton(el, bg, color, border) {
    Object.assign(el.style, {
      background: bg, color, border: border ? `1px solid ${border}` : 'none',
      borderRadius: '7px', padding: '8px 10px', fontSize: '12.5px', fontWeight: '600',
      cursor: 'pointer', fontFamily: 'inherit',
    });
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mm-rating-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      display: 'none', flexDirection: 'column', gap: '8px', width: '250px',
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', background: '#fff',
      border: '1px solid #ece3d8', borderRadius: '12px', padding: '12px',
      boxShadow: '0 4px 14px rgba(0,0,0,.2)', color: '#2b2118',
    });
    panel.innerHTML = `
      <div class="mm-rt-title" style="font-weight:600"></div>
      <div class="mm-rt-counts" style="font-size:11.5px;color:#8a7c6d"></div>
      <div style="font-size:12px;font-weight:600;color:#6b5744">Estrelas no HTML</div>
      <div class="mm-rt-stars" style="display:flex;gap:8px;flex-wrap:wrap">
        ${[5, 4, 3, 2, 1].map((n) => `<label style="display:flex;align-items:center;gap:3px;cursor:pointer"><input type="checkbox" class="mm-rt-star" value="${n}" checked>${n}★</label>`).join('')}
      </div>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px"><input type="checkbox" class="mm-rt-onlyphotos"> Somente avaliações com foto</label>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px" title="Salva as fotos dentro do arquivo (fica maior, mas funciona offline)"><input type="checkbox" class="mm-rt-embed" checked> Incorporar fotos no arquivo</label>
      <button type="button" class="mm-rt-crawl">⟳ Capturar todas as páginas</button>
      <button type="button" class="mm-rt-export">⬇ Gerar HTML e baixar</button>
      <button type="button" class="mm-rt-clear">Limpar capturadas</button>
      <div class="mm-rt-status" style="font-size:11px;color:#8a7c6d;display:none"></div>`;
    styleButton(panel.querySelector('.mm-rt-crawl'), '#fff', '#6b5744', '#ddcdb9');
    styleButton(panel.querySelector('.mm-rt-export'), '#b3673e', '#fff');
    styleButton(panel.querySelector('.mm-rt-clear'), '#fff', '#8a7c6d', '#ece3d8');
    panel.querySelector('.mm-rt-crawl').addEventListener('click', crawlAllPages);
    panel.querySelector('.mm-rt-export').addEventListener('click', exportHtml);
    panel.querySelector('.mm-rt-clear').addEventListener('click', () => { reviews.clear(); updatePanel(); scanPage(); });
    document.body.appendChild(panel);
    memoriarteMakePanelFloating(panel, { id: 'shopee-rating', keep: '.mm-rt-title' });
    return panel;
  }

  function setStatus(message, isError) {
    const el = ensurePanel().querySelector('.mm-rt-status');
    el.textContent = message;
    el.style.color = isError ? '#c62828' : '#2e7d32';
    el.style.display = message ? 'block' : 'none';
  }

  function updatePanel() {
    const el = ensurePanel();
    el.style.display = onPage && enabled ? 'flex' : 'none';
    const list = Array.from(reviews.values());
    const withPhotos = list.filter((r) => r.imagens.length).length;
    el.querySelector('.mm-rt-title').textContent = `⭐ ${list.length} avaliação(ões) capturada(s)`;
    el.querySelector('.mm-rt-counts').textContent = [5, 4, 3, 2, 1]
      .map((n) => `${n}★: ${list.filter((r) => r.estrelas === n).length}`).join(' • ') + ` • com foto: ${withPhotos}`;
  }

  // ───────────────────────── Ciclo de vida (SPA) ─────────────────────────

  function checkRoute() {
    const now = location.pathname.includes(PAGE_PATH);
    if (now === onPage) return;
    onPage = now;
    if (onPage && enabled) {
      updatePanel();
      scanPage();
    } else if (panel) {
      panel.style.display = 'none';
    }
  }

  function start() {
    observer = new MutationObserver(() => { if (onPage && !busy) scheduleScan(); });
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(checkRoute, 1000);
    checkRoute();
  }

  chrome.storage.local.get({ ratingExporterEnabled: true }, (items) => {
    enabled = items.ratingExporterEnabled;
    start();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.ratingExporterEnabled) {
      enabled = changes.ratingExporterEnabled.newValue;
      updatePanel();
    }
  });
})();
