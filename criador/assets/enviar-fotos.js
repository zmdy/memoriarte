// ============================================================================
// enviar-fotos.js — client-facing multi-photo upload wizard.
// Reads window.__EF_BOOTSTRAP__ (token, client, formats[], photos[]) rendered
// server-side by enviar-fotos.php, then drives the whole flow from here.
// ============================================================================
(function () {
    'use strict';

    const boot = window.__EF_BOOTSTRAP__;
    const state = {
        token: boot.token,
        baseUrl: boot.baseUrl,
        formats: boot.formats,       // [{id, label, quantity, showCaption, cardWidthMm, ...}]
        photos: boot.photos,         // [{id, format_id, url, caption, font_id, font_family, color, align, dpi, quality_label}]
        fonts: boot.fonts,           // [{id, name, font_family}] — the caption font bank
        defaultColor: boot.defaultColor || '#2d3230',
        groupIndex: 0,
    };

    const QUALITY_META = {
        great: { emoji: '🟢', color: '#2e7d32' },
        good:  { emoji: '🟢', color: '#2e7d32' },
        low:   { emoji: '🟡', color: '#b26a00' },
        bad:   { emoji: '🔴', color: '#c62828' },
    };
    const QUALITY_LABEL = {
        great: 'Ótima qualidade',
        good: 'Boa qualidade',
        low: 'Qualidade baixa',
        bad: 'Qualidade muito baixa',
    };
    const QUALITY_HINT = {
        low: 'Pode sair um pouco pixelada na impressão neste tamanho.',
        bad: 'Tende a sair borrada/pixelada impressa neste tamanho. Se possível, envie uma versão maior.',
    };

    const pctX = (mm, cardWidthMm) => (mm / cardWidthMm * 100).toFixed(3) + '%';
    const pctY = (mm, cardHeightMm) => (mm / cardHeightMm * 100).toFixed(3) + '%';

    function photosForFormat(formatId) {
        return state.photos.filter(p => p.format_id === formatId);
    }

    function showToast(msg) {
        const toast = document.getElementById('ef-toast');
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    // ---------------------------------------------------------------------
    // Steps pills (only meaningful with more than one format group)
    // ---------------------------------------------------------------------
    function renderSteps() {
        const el = document.getElementById('ef-steps');
        if (state.formats.length < 2) { el.innerHTML = ''; return; }
        el.innerHTML = state.formats.map((f, i) => {
            const cls = i < state.groupIndex ? 'done' : (i === state.groupIndex ? 'current' : '');
            return `<span class="ef-step-pill ${cls}">${i + 1}. ${f.label}</span>`;
        }).join('');
    }

    // ---------------------------------------------------------------------
    // Active group
    // ---------------------------------------------------------------------
    function groupHeadingText(index) {
        const f = state.formats[index];
        const multi = state.formats.length > 1;
        const qtyWord = f.quantity === 1 ? 'a foto' : `as ${f.quantity} fotos`;
        if (!multi) {
            return `Envie ${qtyWord}`;
        }
        return index === 0
            ? `Primeiro, envie ${qtyWord} do formato ${f.label}`
            : `Agora, envie ${qtyWord} do formato ${f.label}`;
    }

    function renderActiveGroup() {
        const f = state.formats[state.groupIndex];
        const container = document.getElementById('ef-active-group');
        const uploaded = photosForFormat(f.id);
        const remaining = f.quantity - uploaded.length;

        container.innerHTML = `
            <div class="ef-group-head">
                <h2>${groupHeadingText(state.groupIndex)}</h2>
                <p><span class="ef-progress-count">${uploaded.length}</span> de ${f.quantity} enviadas — formato ${f.label}</p>
            </div>
            <div id="ef-upload-zone-wrap"></div>
            <div class="ef-grid" id="ef-grid"></div>
        `;

        if (remaining > 0) {
            document.getElementById('ef-upload-zone-wrap').appendChild(buildUploadZone(f, remaining));
        }

        const grid = document.getElementById('ef-grid');
        uploaded.forEach(photo => grid.appendChild(buildPhotoCard(f, photo)));

        renderNav();
    }

    // Single multi-file input for the whole group — files beyond the
    // remaining slots are ignored (with a toast explaining why), and
    // removing a photo elsewhere just re-renders this zone back in since
    // it only shows up while remaining > 0.
    function buildUploadZone(format, remaining) {
        const zone = document.createElement('label');
        zone.className = 'ef-upload-zone';
        zone.innerHTML = `
            <input type="file" accept="image/*" multiple hidden>
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <span class="ef-upload-zone-title">Enviar foto${remaining > 1 ? 's' : ''}</span>
            <span class="ef-upload-zone-hint">Escolha ou arraste — falta${remaining > 1 ? 'm' : ''} ${remaining}</span>
        `;

        const input = zone.querySelector('input[type="file"]');
        input.addEventListener('change', () => {
            handleFiles(format, Array.from(input.files));
            input.value = '';
        });

        ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, (e) => {
            e.preventDefault();
            zone.classList.add('dragover');
        }));
        ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, () => zone.classList.remove('dragover')));
        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
            handleFiles(format, files);
        });

        return zone;
    }

    function handleFiles(format, files) {
        if (!files.length) return;
        const uploaded = photosForFormat(format.id);
        const remaining = format.quantity - uploaded.length;

        let toUpload = files;
        if (files.length > remaining) {
            toUpload = files.slice(0, remaining);
            const excess = files.length - remaining;
            showToast(remaining > 0
                ? `Só cabe${remaining > 1 ? 'm' : ''} mais ${remaining} foto${remaining > 1 ? 's' : ''} neste formato — ${excess} foto${excess > 1 ? 's' : ''} não ${excess > 1 ? 'foram enviadas' : 'foi enviada'}.`
                : 'Este formato já está completo.');
        }
        if (!toUpload.length) return;

        uploadPhotosSequentially(format, toUpload);
    }

    // Sequential (not parallel) so the "remaining slots" count stays correct
    // between uploads and the toasts don't overlap/race each other.
    function uploadPhotosSequentially(format, files) {
        let chain = Promise.resolve();
        files.forEach(file => {
            chain = chain.then(() => uploadPhoto(format, file, null));
        });
    }

    function buildPhotoCard(format, photo) {
        const slot = document.createElement('div');
        slot.className = 'ef-slot';

        const top = pctY(format.borderTopMm, format.cardHeightMm);
        const bottom = pctY(format.borderBottomMm, format.cardHeightMm);
        const left = pctX(format.borderLeftMm, format.cardWidthMm);
        const right = pctX(format.borderRightMm, format.cardWidthMm);
        const q = photo.quality_label || 'good';
        const meta = QUALITY_META[q] || QUALITY_META.good;
        const label = QUALITY_LABEL[q] || 'Boa qualidade';
        const hint = QUALITY_HINT[q] || '';

        // Font/color picked for this photo so far (falls back to the bank's
        // first font and the default caption color — matches how the
        // preview itself renders before either is explicitly chosen).
        const currentFontId = photo.font_id || (state.fonts[0] && state.fonts[0].id) || '';
        const currentFontFamily = photo.font_family || (state.fonts[0] && state.fonts[0].font_family) || "'Caveat', cursive";
        const currentColor = photo.color || state.defaultColor;

        const fontOptions = state.fonts.map(f =>
            `<option value="${f.id}" ${f.id === currentFontId ? 'selected' : ''}>${escapeHtml(f.name)}</option>`
        ).join('');

        slot.innerHTML = `
            <div class="ef-slot-frame" style="aspect-ratio:${format.cardWidthMm}/${format.cardHeightMm};">
                <div class="ef-slot-actions">
                    <button type="button" class="ef-slot-btn" data-action="replace" title="Trocar foto"><i class="fa-solid fa-rotate"></i></button>
                    <button type="button" class="ef-slot-btn" data-action="remove" title="Remover"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <input type="file" accept="image/*" class="ef-replace-input" hidden>
                <img class="ef-slot-photo" src="${photo.url}" alt=""
                     style="top:${top};left:${left};width:calc(100% - ${left} - ${right});height:calc(100% - ${top} - ${bottom});object-fit:cover;object-position:${photo.align || 'center center'};">
                ${format.showCaption ? `<p class="ef-slot-caption" style="position:absolute;left:${left};right:${right};bottom:0;height:${bottom};margin:0;display:flex;align-items:center;justify-content:center;padding:0 4px;overflow:hidden;font-family:${currentFontFamily};color:${currentColor};">${escapeHtml(photo.caption || '')}</p>` : ''}
            </div>
            <div class="ef-quality" style="color:${meta.color};">
                <span>${meta.emoji} ${label}</span>
                <span class="ef-quality-dpi">· ${photo.dpi ?? '—'} DPI</span>
            </div>
            ${hint ? `<div class="ef-quality-hint" style="color:${meta.color};">${hint}</div>` : ''}
            ${format.showCaption ? `
                <input type="text" class="ef-caption-input" placeholder="Legenda (opcional)" maxlength="140" value="${escapeAttr(photo.caption || '')}">
                <div class="ef-caption-controls">
                    <select class="ef-font-select" ${state.fonts.length ? '' : 'disabled'}>${fontOptions}</select>
                    <input type="color" class="ef-color-input" value="${currentColor}" title="Cor da legenda">
                </div>
            ` : ''}
        `;

        slot.querySelector('[data-action="remove"]').addEventListener('click', () => removePhoto(photo));
        slot.querySelector('[data-action="replace"]').addEventListener('click', () => {
            slot.querySelector('.ef-replace-input').click();
        });
        slot.querySelector('.ef-replace-input').addEventListener('change', (e) => {
            if (e.target.files[0]) uploadPhoto(format, e.target.files[0], photo.id);
        });

        if (format.showCaption) {
            const captionTextEl = slot.querySelector('.ef-slot-caption');
            const captionInput = slot.querySelector('.ef-caption-input');
            const fontSelect = slot.querySelector('.ef-font-select');
            const colorInput = slot.querySelector('.ef-color-input');

            // Real-time preview on every keystroke/pick — the polaroid
            // updates immediately, the server save is debounced so we don't
            // fire a request per character typed.
            captionInput.addEventListener('input', () => {
                photo.caption = captionInput.value;
                captionTextEl.textContent = captionInput.value;
                scheduleSave(photo);
            });
            fontSelect.addEventListener('change', () => {
                const font = state.fonts.find(f => String(f.id) === fontSelect.value);
                photo.font_id = font ? font.id : null;
                photo.font_family = font ? font.font_family : null;
                captionTextEl.style.fontFamily = photo.font_family || "'Caveat', cursive";
                scheduleSave(photo, true);
            });
            colorInput.addEventListener('input', () => {
                photo.color = colorInput.value;
                captionTextEl.style.color = photo.color;
                scheduleSave(photo);
            });
        }

        return slot;
    }

    // Debounced per-photo save: coalesces rapid input (typing, dragging the
    // color picker) into one PUT ~600ms after the user stops, instead of one
    // request per keystroke. `immediate` skips the wait (used for discrete
    // picks like the font <select>, which don't need debouncing but still
    // benefit from going through the same save path).
    const saveTimers = new Map();
    function scheduleSave(photo, immediate) {
        clearTimeout(saveTimers.get(photo.id));
        if (immediate) { savePhotoMeta(photo); return; }
        saveTimers.set(photo.id, setTimeout(() => savePhotoMeta(photo), 600));
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    }
    function escapeAttr(str) {
        return escapeHtml(str).replace(/"/g, '&quot;');
    }

    // ---------------------------------------------------------------------
    // Nav (Voltar / Continuar / Concluir)
    // ---------------------------------------------------------------------
    function groupComplete(index) {
        const f = state.formats[index];
        return photosForFormat(f.id).length >= f.quantity;
    }

    function renderNav() {
        const nav = document.getElementById('ef-nav');
        const isLast = state.groupIndex === state.formats.length - 1;
        const complete = groupComplete(state.groupIndex);

        nav.innerHTML = `
            ${state.groupIndex > 0 ? '<button type="button" class="ef-btn ef-btn-ghost" id="ef-back">Voltar</button>' : ''}
            <button type="button" class="ef-btn ef-btn-primary" id="ef-next" ${complete ? '' : 'disabled'}>
                ${isLast ? 'Concluir envio' : 'Continuar'}
            </button>
        `;
        const backBtn = document.getElementById('ef-back');
        if (backBtn) backBtn.addEventListener('click', () => { state.groupIndex--; renderAll(); });

        document.getElementById('ef-next').addEventListener('click', () => {
            if (isLast) {
                finish();
            } else {
                state.groupIndex++;
                renderAll();
            }
        });
    }

    function finish() {
        document.getElementById('ef-steps').hidden = true;
        document.getElementById('ef-active-group').hidden = true;
        document.getElementById('ef-nav').hidden = true;
        document.getElementById('ef-done').hidden = false;
    }

    function renderAll() {
        renderSteps();
        renderActiveGroup();
    }

    // ---------------------------------------------------------------------
    // Network
    // ---------------------------------------------------------------------
    function uploadPhoto(format, file, replaceId) {
        const fd = new FormData();
        fd.append('token', state.token);
        fd.append('format_id', format.id);
        fd.append('file', file);
        if (replaceId) fd.append('replace_id', replaceId);

        showToast('Enviando foto…');
        return fetch(`${state.baseUrl}/api/upload.php`, { method: 'POST', body: fd })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao enviar a foto.'); return; }
                // api/upload.php nests quality info as {quality:{tier,...}},
                // but the rest of this file (and the SSR bootstrap data)
                // works off a flat `quality_label` string — normalize here
                // so buildPhotoCard() doesn't need to know about both shapes.
                data.photo.quality_label = data.photo.quality.tier;
                if (replaceId) {
                    const idx = state.photos.findIndex(p => p.id === replaceId);
                    if (idx >= 0) state.photos[idx] = data.photo;
                } else {
                    state.photos.push(data.photo);
                }
                showToast('📸 Foto enviada!');
                renderAll();
            })
            .catch(() => showToast('Erro de conexão ao enviar a foto.'));
    }

    function removePhoto(photo) {
        fetch(`${state.baseUrl}/api/photos.php?id=${photo.id}`, { method: 'DELETE' })
            .then(r => r.json())
            .then(() => {
                state.photos = state.photos.filter(p => p.id !== photo.id);
                showToast('Foto removida.');
                renderAll();
            })
            .catch(() => showToast('Erro ao remover a foto.'));
    }

    function savePhotoMeta(photo) {
        fetch(`${state.baseUrl}/api/photos.php`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: photo.id,
                caption: photo.caption,
                font_id: photo.font_id || null,
                color: photo.color || state.defaultColor,
                align: photo.align,
            }),
        }).catch(() => showToast('Erro ao salvar a legenda.'));
    }

    // ---------------------------------------------------------------------
    // Init
    // ---------------------------------------------------------------------
    document.getElementById('ef-client-name').textContent = boot.client.name;

    if (!state.formats.length) {
        document.getElementById('ef-active-group').innerHTML =
            '<p style="text-align:center;color:var(--text-muted);font-family:var(--font-body);">Nenhum formato configurado para este link.</p>';
    } else {
        // Land on the first group that isn't complete yet, so a client who
        // left mid-way and comes back doesn't have to redo finished groups.
        state.groupIndex = state.formats.findIndex((f, i) => !groupComplete(i));
        if (state.groupIndex === -1) {
            finish();
        } else {
            renderAll();
        }
    }
})();
