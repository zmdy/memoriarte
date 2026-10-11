// content/rating-exporter.js — painel flutuante da página de gestão de
// avaliações da Shopee (seller.shopee.com.br/portal/settings/shop/rating).
// Lê as avaliações da tela (nota, comprador, foto do comprador, pedido,
// produto, comentário, imagens e vídeos da avaliação, data e resposta do
// vendedor), acumula as que aparecem ao navegar pelas páginas da lista e
// gera um único arquivo HTML com as avaliações filtradas.
//
// Estrutura da página (Shopee Seller Centre) em que a leitura se baseia:
//   card (div.border-solid)
//     ├─ cabeçalho: .eds-react-avatar img (foto), span.ml-2 (usuário), div[id] (ID do pedido)
//     └─ div.flex.divide-x
//          ├─ produto:   img[alt="product"], .font-medium (nome)
//          ├─ avaliação: .eds-react-rate (estrelas), .whitespace-pre-wrap (comentário),
//          │             ul > li[style*="background-image"] (fotos/vídeos), .text-xs (data),
//          │             bloco "Resposta do Vendedor:"
//          └─ ações:     button[data-testid="reply-button"]
(function () {
  'use strict';

  const PAGE_PATH = '/portal/settings/shop/rating';
  const STAR_FRONT_SELECTOR = '[class*="rate-star__front"], [class*="star__front"]';
  const REPLY_BUTTON_SELECTOR = 'button[data-testid="reply-button"]';
  const DATE_REGEX = /\b\d{2}[-/.]\d{2}[-/.]\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b|\b\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/;
  const IMAGE_MODIFIER_REGEX = /(@resize|@crop|@quality|@webp|@avif).*$/i;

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
  const cleanUrl = (url) => (url ? url.replace(IMAGE_MODIFIER_REGEX, '') : '');

  // ───────────────────────── Leitura da página ─────────────────────────

  /** Cartões de avaliação: sobe a partir de cada botão "Responder" até o bloco com borda. */
  function findCards() {
    const cards = new Set();
    document.querySelectorAll(REPLY_BUTTON_SELECTOR).forEach((btn) => {
      let node = btn.parentElement;
      while (node && node !== document.body) {
        if (node.classList.contains('border-solid') && node.querySelector('[class*="rate-star"]')) {
          cards.add(node);
          return;
        }
        node = node.parentElement;
      }
    });
    if (cards.size) return Array.from(cards);

    // Plano B (layout diferente): cada grupo de 5 estrelas é uma avaliação.
    const groups = new Set();
    document.querySelectorAll(STAR_FRONT_SELECTOR).forEach((front) => {
      let node = front.parentElement;
      while (node && node.querySelectorAll(STAR_FRONT_SELECTOR).length < 5) node = node.parentElement;
      if (node && node.querySelectorAll(STAR_FRONT_SELECTOR).length === 5) groups.add(node);
    });
    const list = Array.from(groups);
    return list.map((group) => {
      let card = group;
      while (card.parentElement && card.parentElement !== document.body) {
        const parent = card.parentElement;
        if (list.some((g) => g !== group && parent.contains(g))) break;
        card = parent;
      }
      return card;
    });
  }

  function countStars(card) {
    let filled = 0;
    card.querySelectorAll(STAR_FRONT_SELECTOR).forEach((star) => {
      const style = star.getAttribute('style') || '';
      const width = style.match(/width:\s*([\d.]+)%/);
      if (width ? Number(width[1]) >= 99 : style.includes('100%')) filled++;
    });
    return filled;
  }

  /** Comentário do cliente, descartando os spans invisíveis que a Shopee usa para medir o texto. */
  function extractComment(reviewCol) {
    const box = reviewCol.querySelector('.whitespace-pre-wrap');
    if (!box) return '';
    const clone = box.cloneNode(true);
    clone.querySelectorAll('[style*="position: fixed"], .cursor-pointer').forEach((el) => el.remove());
    clone.querySelectorAll('span').forEach((el) => {
      if (cleanText(el.textContent) === '...') el.remove();
    });
    return (clone.textContent || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }

  /** Fotos e vídeos da avaliação: <li style="background-image:url(...)"> (vídeos têm <video> ou ícone de play). */
  function extractMedia(card) {
    const media = [];
    const seen = new Set();
    card.querySelectorAll('ul li').forEach((li) => {
      const bg = (li.style.backgroundImage || getComputedStyle(li).backgroundImage || '');
      const match = bg.match(/url\(["']?([^"')]+)["']?\)/);
      const video = li.querySelector('video');
      const img = li.querySelector('img');
      const thumb = cleanUrl(match ? match[1] : (img ? (img.currentSrc || img.src) : '') || (video ? video.poster : ''));
      const videoSrc = video ? (video.currentSrc || video.src || video.querySelector('source')?.src || '') : '';
      const looksLikeVideo = Boolean(video) || Boolean(li.querySelector('svg, [class*="play"], [class*="video"]'))
        || /video|mp4/i.test(li.className);
      const url = videoSrc || thumb;
      if (!url || seen.has(url)) return;
      seen.add(url);
      media.push({ tipo: looksLikeVideo ? 'video' : 'imagem', thumb, src: videoSrc });
    });
    return media;
  }

  function extractReview(card) {
    const header = card.firstElementChild;
    const columns = card.querySelector('.divide-x') ? Array.from(card.querySelector('.divide-x').children) : [];
    const productCol = columns[0] || card;
    const reviewCol = columns.find((c) => c.querySelector('[class*="rate-star"]')) || card;

    const avatarImg = header?.querySelector('.eds-react-avatar img, img');
    const autor = cleanText(header?.querySelector('span.ml-2')?.textContent);
    const pedido = cleanText(header?.querySelector('[id]')?.textContent);

    const produtoImg = productCol.querySelector('img[alt="product"], img');
    const produtoNome = cleanText(productCol.querySelector('.font-medium')?.textContent);
    const variacaoRaw = cleanText(productCol.querySelector('[class*="text-[#888]"]')?.textContent).replace(/^Varia[cç][aã]o:\s*/i, '');
    // A Shopee lista TODAS as variações do anúncio separadas por "|"; só serve quando é uma única.
    const variacao = variacaoRaw && !variacaoRaw.includes('|') ? variacaoRaw : '';

    const texto = extractComment(reviewCol);
    const dataEl = reviewCol.querySelector('.text-xs');
    const data = cleanText(dataEl?.textContent).match(DATE_REGEX)?.[0] || (cleanText(reviewCol.textContent).match(DATE_REGEX) || [''])[0];

    let resposta = '';
    const replyBlock = Array.from(reviewCol.querySelectorAll('div')).find((d) => /^Resposta do Vendedor/i.test(cleanText(d.firstElementChild?.textContent)));
    if (replyBlock) resposta = cleanText(replyBlock.children[1]?.textContent);

    const midias = extractMedia(reviewCol);

    return {
      estrelas: countStars(reviewCol),
      autor,
      avatar: cleanUrl(avatarImg?.currentSrc || avatarImg?.src || ''),
      pedido,
      produto: produtoNome,
      produtoImagem: cleanUrl(produtoImg?.currentSrc || produtoImg?.src || ''),
      variacao,
      texto,
      data,
      resposta,
      midias,
    };
  }

  function reviewKey(r) {
    return [r.pedido, r.autor, r.data, r.estrelas, r.texto.slice(0, 60)].join('|');
  }

  /** Abre os comentários cortados ("Mais") antes de ler, para exportar o texto completo. */
  async function expandComments(cards) {
    let clicked = 0;
    cards.forEach((card) => {
      card.querySelectorAll('.whitespace-pre-wrap .cursor-pointer').forEach((el) => {
        if (cleanText(el.textContent) === 'Mais' && !el.dataset.mmExpanded) {
          el.dataset.mmExpanded = '1';
          el.click();
          clicked++;
        }
      });
    });
    if (clicked) await delay(250);
  }

  async function scanPage() {
    if (!onPage || !enabled) return 0;
    const cards = findCards();
    await expandComments(cards);
    let added = 0;
    cards.forEach((card) => {
      const review = extractReview(card);
      if (!review.estrelas) return; // ignora o resumo da loja e itens sem nota
      const key = reviewKey(review);
      if (!reviews.has(key)) {
        reviews.set(key, review);
        added++;
      } else {
        const old = reviews.get(key);
        // mantém o que tiver mais informação (ex.: texto expandido, mais mídias)
        if (review.texto.length > old.texto.length) old.texto = review.texto;
        if (review.midias.length > old.midias.length) old.midias = review.midias;
        if (review.resposta) old.resposta = review.resposta;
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
      await scanPage();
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
          await scanPage();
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

  // ───────────────────────── Filtros e HTML ─────────────────────────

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
      return url; // mantém o link original da Shopee se não for possível incorporar
    }
  }

  const selectedStars = () => Array.from(panel.querySelectorAll('.mm-rt-star:checked')).map((el) => Number(el.value));
  const radioValue = (name) => panel.querySelector(`input[name="${name}"]:checked`)?.value || 'todas';

  /** Filtros do painel: estrelas, comentário (com/sem) e mídia (com/sem). */
  function filteredReviews() {
    const stars = selectedStars();
    const comentario = radioValue('mm-rt-comentario');
    const midia = radioValue('mm-rt-midia');
    return Array.from(reviews.values())
      .filter((r) => stars.includes(r.estrelas))
      .filter((r) => comentario === 'todas' || (comentario === 'com' ? Boolean(r.texto) : !r.texto))
      .filter((r) => midia === 'todas' || (midia === 'com' ? r.midias.length > 0 : r.midias.length === 0))
      .sort((a, b) => b.estrelas - a.estrelas);
  }

  function buildHtml(list, title, filtroDescricao) {
    const average = list.length ? (list.reduce((s, r) => s + r.estrelas, 0) / list.length).toFixed(1) : '0.0';
    const byStar = [5, 4, 3, 2, 1].map((n) => [n, list.filter((r) => r.estrelas === n).length]).filter(([, c]) => c);
    const withText = list.filter((r) => r.texto).length;
    const withMedia = list.filter((r) => r.midias.length).length;

    const mediaHtml = (r) => r.midias.map((m) => {
      if (m.tipo === 'video') {
        if (m.src) return `<video controls preload="metadata" poster="${escapeHtml(m.thumb)}" src="${escapeHtml(m.src)}"></video>`;
        return `<a class="video" href="${escapeHtml(m.thumb)}" target="_blank" rel="noopener"><img src="${escapeHtml(m.thumb)}" alt="Vídeo da avaliação"><span>▶</span></a>`;
      }
      return `<a href="${escapeHtml(m.thumb)}" target="_blank" rel="noopener"><img src="${escapeHtml(m.thumb)}" alt="Foto da avaliação" loading="lazy"></a>`;
    }).join('');

    const cards = list.map((r) => `
      <article class="card">
        <header>
          ${r.avatar ? `<img class="avatar" src="${escapeHtml(r.avatar)}" alt="">` : '<span class="avatar vazio"></span>'}
          <div class="quem">
            <span class="autor">${escapeHtml(r.autor || 'Cliente Shopee')}</span>
            ${r.data ? `<time>${escapeHtml(r.data)}</time>` : ''}
          </div>
          <span class="stars" aria-label="${r.estrelas} estrelas">${'★'.repeat(r.estrelas)}<i>${'★'.repeat(5 - r.estrelas)}</i></span>
        </header>
        ${r.produto ? `<div class="produto">${r.produtoImagem ? `<img src="${escapeHtml(r.produtoImagem)}" alt="">` : ''}<span>${escapeHtml(r.produto)}${r.variacao ? `<small>${escapeHtml(r.variacao)}</small>` : ''}</span></div>` : ''}
        ${r.texto ? `<p class="texto">${escapeHtml(r.texto)}</p>` : '<p class="texto vazio">Avaliação sem comentário.</p>'}
        ${r.midias.length ? `<div class="fotos">${mediaHtml(r)}</div>` : ''}
        ${r.resposta ? `<div class="resposta"><strong>Resposta do ateliê</strong><p>${escapeHtml(r.resposta)}</p></div>` : ''}
        ${r.pedido ? `<footer>Pedido ${escapeHtml(r.pedido)}</footer>` : ''}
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
  .wrap{max-width:1040px;margin:0 auto;padding:40px 20px}
  h1{font-size:28px;margin:0 0 6px}
  .resumo{color:#6b5744;margin:0 0 6px}
  .filtro{color:#8a7c6d;font-size:13px;margin:0 0 24px}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}
  .chips span{background:#f1e7da;border-radius:999px;padding:5px 14px;font-size:14px;font-weight:600;color:#6b5744}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px;align-items:start}
  .card{background:#fff;border:1px solid #ece3d8;border-radius:16px;padding:18px 20px;box-shadow:0 2px 8px rgba(43,33,24,.05)}
  .card header{display:flex;align-items:center;gap:10px;margin-bottom:12px}
  .avatar{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#f1e7da;flex:none}
  .quem{display:flex;flex-direction:column;min-width:0;flex:1}
  .autor{font-weight:700;overflow-wrap:anywhere}
  time{color:#8a7c6d;font-size:12.5px}
  .stars{color:#e8a06a;letter-spacing:1px;font-size:15px;white-space:nowrap}
  .stars i{font-style:normal;color:#e6dccf}
  .produto{display:flex;gap:10px;align-items:center;background:#faf7f3;border-radius:10px;padding:8px;margin-bottom:12px;font-size:13px;color:#6b5744}
  .produto img{width:40px;height:40px;object-fit:cover;border-radius:8px;flex:none}
  .produto small{display:block;color:#8a7c6d}
  .texto{margin:0 0 12px;white-space:pre-line;overflow-wrap:anywhere}
  .texto.vazio{color:#8a7c6d;font-style:italic}
  .fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-bottom:12px}
  .fotos img,.fotos video{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block;background:#000}
  .fotos a.video{position:relative;display:block}
  .fotos a.video span{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:26px;background:rgba(0,0,0,.25);border-radius:10px}
  .resposta{background:#faf3ea;border-left:3px solid #c97c54;border-radius:8px;padding:10px 14px;font-size:14px}
  .resposta p{margin:4px 0 0}
  .card footer{margin-top:12px;font-size:11.5px;color:#a89a8b}
  .site-footer{margin-top:32px;color:#8a7c6d;font-size:13px;text-align:center}
</style>
</head>
<body>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <p class="resumo">${list.length} avaliação(ões) • nota média ${average} ★ • ${withText} com comentário • ${withMedia} com foto/vídeo</p>
  <p class="filtro">Filtros: ${escapeHtml(filtroDescricao)}</p>
  <div class="chips">${byStar.map(([n, c]) => `<span>${n} ★ — ${c}</span>`).join('')}</div>
  <section class="grid">
${cards}
  </section>
  <div class="site-footer">Gerado em ${new Date().toLocaleDateString('pt-BR')} pela extensão Memoriarte.</div>
</div>
</body>
</html>`;
  }

  async function exportHtml() {
    if (busy) return;
    await scanPage();
    const list = filteredReviews();
    if (!list.length) {
      setStatus('Nenhuma avaliação para os filtros escolhidos.', true);
      return;
    }
    busy = true;
    const btn = panel.querySelector('.mm-rt-export');
    btn.disabled = true;
    try {
      const embed = panel.querySelector('.mm-rt-embed').checked;
      const prepared = list.map((r) => ({ ...r, midias: r.midias.map((m) => ({ ...m })) }));
      if (embed) {
        // incorpora avatar, foto do produto e fotos/miniaturas da avaliação (vídeos ficam como link da Shopee)
        const urls = new Set();
        prepared.forEach((r) => {
          [r.avatar, r.produtoImagem].forEach((u) => u && urls.add(u));
          r.midias.forEach((m) => m.thumb && urls.add(m.thumb));
        });
        const map = new Map();
        let done = 0;
        for (const url of urls) {
          setStatus(`Incorporando imagens… ${++done}/${urls.size}`);
          map.set(url, await embedImage(url));
        }
        prepared.forEach((r) => {
          r.avatar = map.get(r.avatar) || r.avatar;
          r.produtoImagem = map.get(r.produtoImagem) || r.produtoImagem;
          r.midias.forEach((m) => { m.thumb = map.get(m.thumb) || m.thumb; });
        });
      }

      const stars = selectedStars().sort((a, b) => b - a);
      const comentario = radioValue('mm-rt-comentario');
      const midia = radioValue('mm-rt-midia');
      const descricao = [
        `${stars.join(', ')} estrela(s)`,
        comentario === 'com' ? 'somente com comentário' : comentario === 'sem' ? 'somente sem comentário' : 'com e sem comentário',
        midia === 'com' ? 'somente com foto/vídeo' : midia === 'sem' ? 'somente sem foto/vídeo' : 'com e sem foto/vídeo',
      ].join(' • ');

      const html = buildHtml(prepared, 'Avaliações — Ateliê Memoriarte', descricao);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `avaliacoes_${new Date().toISOString().slice(0, 10)}_${stars.join('-')}estrelas${comentario !== 'todas' ? '_' + comentario + '-comentario' : ''}.html`;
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

  const radioGroup = (name, options) => `
    <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px">
      ${options.map(([value, label], i) => `<label style="display:flex;align-items:center;gap:3px;cursor:pointer"><input type="radio" name="${name}" value="${value}"${i === 0 ? ' checked' : ''}>${label}</label>`).join('')}
    </div>`;

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mm-rating-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      display: 'none', flexDirection: 'column', gap: '8px', width: '262px',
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
      <div style="font-size:12px;font-weight:600;color:#6b5744">Comentário</div>
      ${radioGroup('mm-rt-comentario', [['todas', 'Todas'], ['com', 'Com comentário'], ['sem', 'Sem comentário']])}
      <div style="font-size:12px;font-weight:600;color:#6b5744">Fotos e vídeos</div>
      ${radioGroup('mm-rt-midia', [['todas', 'Todas'], ['com', 'Com mídia'], ['sem', 'Sem mídia']])}
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px" title="Salva as imagens dentro do arquivo (fica maior, mas funciona offline)"><input type="checkbox" class="mm-rt-embed" checked> Incorporar imagens no arquivo</label>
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
    const withText = list.filter((r) => r.texto).length;
    const withMedia = list.filter((r) => r.midias.length).length;
    el.querySelector('.mm-rt-title').textContent = `⭐ ${list.length} avaliação(ões) capturada(s)`;
    el.querySelector('.mm-rt-counts').textContent = [5, 4, 3, 2, 1]
      .map((n) => `${n}★: ${list.filter((r) => r.estrelas === n).length}`).join(' • ')
      + ` • c/ comentário: ${withText} • c/ mídia: ${withMedia}`;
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
