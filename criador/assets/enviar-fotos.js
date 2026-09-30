// ============================================================================
// enviar-fotos.js — client-facing multi-photo upload wizard.
// Reads window.__EF_BOOTSTRAP__ (token, client, formats[], photos[]) rendered
// server-side by enviar-fotos.php, then drives the whole flow from here.
//
// Screens (in order): welcome -> explain -> one "group" screen per format
// the client configured -> done. Step dots + "Passo X de Y" subtitle in the
// header reflect this whole sequence, not just the upload groups.
// ============================================================================
(function () {
    'use strict';

    const boot = window.__EF_BOOTSTRAP__;
    const state = {
        token: boot.token,
        baseUrl: boot.baseUrl,
        formats: boot.formats,       // [{id, label, quantity, showCaption, cardWidthMm, ...}]
        totalPhotos: boot.totalPhotos,
        photos: boot.photos,         // [{id, format_id, url, caption, font_id, font_family, color, align, dpi, quality_label}]
        fonts: boot.fonts,           // [{id, name, font_family}] — the caption font bank
        defaultColor: boot.defaultColor || '#2d3230',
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

    const ALIGN_OPTIONS = [
        'left top', 'center top', 'right top',
        'left center', 'center center', 'right center',
        'left bottom', 'center bottom', 'right bottom',
    ];

    const pctX = (mm, cardWidthMm) => (mm / cardWidthMm * 100).toFixed(3) + '%';
    const pctY = (mm, cardHeightMm) => (mm / cardHeightMm * 100).toFixed(3) + '%';

    function photosForFormat(formatId) {
        return state.photos.filter(p => p.format_id === formatId);
    }
    function groupComplete(index) {
        const f = state.formats[index];
        return photosForFormat(f.id).length >= f.quantity;
    }

    function showToast(msg) {
        const toast = document.getElementById('ef-toast');
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
    }
    function escapeHtml(str) {
        return String(str).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    }
    function escapeAttr(str) {
        return escapeHtml(str).replace(/"/g, '&quot;');
    }

    // ---------------------------------------------------------------------
    // Screen sequence: welcome, then upload-i + edit-i per format group, done
    // ---------------------------------------------------------------------
    const screens = ['welcome', ...state.formats.flatMap((f, i) => [`upload-${i}`, `edit-${i}`]), 'done'];
    let screenIndex = 0;

    const REASSURE_NOTE_HTML = `
        <div class="ef-reassure-note">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            <p>Durante a produção, nossa equipe posiciona e ajusta cada foto com cuidado para que ela fique perfeita no formato escolhido — você não precisa se preocupar em enquadrar tudo com precisão.</p>
        </div>
    `;

    function screenLabel(key) {
        if (key === 'welcome') return 'Bem-vindo(a)';
        if (key === 'done') return 'Concluído';
        const [type, i] = key.split('-');
        const f = state.formats[parseInt(i, 10)];
        if (!f) return '';
        return type === 'upload' ? `Envie: ${f.label}` : `Ajuste: ${f.label}`;
    }

    // Screen transition: re-plays the fade/slide-in animation on the card
    // every time (removing the class then forcing a reflow before adding it
    // back is what makes a *repeated* CSS animation actually restart).
    function animateCard() {
        const card = document.querySelector('.ef-card');
        card.classList.remove('ef-anim-in');
        void card.offsetWidth;
        card.classList.add('ef-anim-in');
    }

    function renderStepHeader() {
        document.getElementById('ef-step-subtitle').textContent =
            `Passo ${screenIndex + 1} de ${screens.length} — ${screenLabel(screens[screenIndex])}`;
        document.getElementById('ef-step-dots').innerHTML = screens.map((key, i) => {
            const cls = i < screenIndex ? 'done' : (i === screenIndex ? 'current' : '');
            return `<div class="ef-step-dot ${cls}"></div>`;
        }).join('');
    }

    function showScreen() {
        const key = screens[screenIndex];
        document.getElementById('ef-screen-welcome').hidden = key !== 'welcome';
        document.getElementById('ef-screen-groups').hidden = key === 'welcome' || key === 'done';
        document.getElementById('ef-done').hidden = key !== 'done';

        renderStepHeader();

        if (key === 'welcome') renderWelcome();
        else if (key.startsWith('upload-')) renderUploadScreen(parseInt(key.split('-')[1], 10));
        else if (key.startsWith('edit-')) renderEditScreen(parseInt(key.split('-')[1], 10));

        animateCard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToScreen(index) {
        screenIndex = Math.max(0, Math.min(screens.length - 1, index));
        showScreen();
    }

    // ---------------------------------------------------------------------
    // Welcome screen
    // ---------------------------------------------------------------------
    function renderWelcome() {
        document.getElementById('ef-welcome-heading').textContent = `Olá, ${boot.client.name}! 👋`;
        const qtyWord = state.totalPhotos === 1 ? '1 foto' : `${state.totalPhotos} fotos`;
        document.getElementById('ef-welcome-text').textContent =
            `Você vai enviar ${qtyWord} para o seu pedido. Leva só alguns minutinhos — vamos lá?`;
        document.getElementById('ef-welcome-formats').innerHTML = state.formats.map(f =>
            `<span class="ef-intro-format-chip">${f.quantity}× ${escapeHtml(f.label)}</span>`
        ).join('');
    }

    document.getElementById('ef-btn-start').addEventListener('click', () => goToScreen(screenIndex + 1));

    // ---------------------------------------------------------------------
    // Upload sub-screen: just sending photos in, message front and center,
    // no editing controls yet (those live on the "edit" sub-screen next).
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

    function renderUploadScreen(groupIndex) {
        const f = state.formats[groupIndex];
        const container = document.getElementById('ef-active-group');
        const uploaded = photosForFormat(f.id);
        const remaining = f.quantity - uploaded.length;

        container.innerHTML = `
            <div class="ef-group-head">
                <h2>${groupHeadingText(groupIndex)}</h2>
                <p><span class="ef-progress-count">${uploaded.length}</span> de ${f.quantity} enviadas — formato ${f.label}</p>
            </div>
            <div class="ef-reassure-note"><i class="fa-solid fa-camera" aria-hidden="true"></i><p>Escolha suas fotos com bastante atenção: prefira os arquivos originais, em alta resolução, bem iluminados e nítidos. Evite capturas de tela, fotos desfocadas e imagens comprimidas por aplicativos. Confira o indicador de qualidade após o envio — fotos com baixa resolução podem perder detalhes na impressão.</p></div>
            <div id="ef-upload-zone-wrap"></div>
            <div class="ef-grid" id="ef-grid">
                ${uploaded.map((photo, i) => buildThumbnailHtml(f, photo, i)).join('')}
            </div>
        `;

        if (remaining > 0) {
            document.getElementById('ef-upload-zone-wrap').appendChild(buildUploadZone(f, remaining));
        }

        renderNav(groupIndex, false);
    }

    // Read-only preview used on the upload sub-screen — just confirms what
    // made it in so far, no caption/font/color/alignment controls (those
    // belong to the edit sub-screen right after).
    function buildThumbnailHtml(format, photo, i) {
        const top = pctY(format.borderTopMm, format.cardHeightMm);
        const bottom = pctY(format.borderBottomMm, format.cardHeightMm);
        const left = pctX(format.borderLeftMm, format.cardWidthMm);
        const right = pctX(format.borderRightMm, format.cardWidthMm);
        const q = photo.quality_label || 'good';
        const meta = QUALITY_META[q] || QUALITY_META.good;
        const label = QUALITY_LABEL[q] || 'Boa qualidade';

        return `
            <div class="ef-slot" style="--i:${i};">
                <div class="ef-slot-frame" style="aspect-ratio:${format.cardWidthMm}/${format.cardHeightMm};">
                    <img class="ef-slot-photo" src="${photo.url}" alt=""
                         style="top:${top};left:${left};width:calc(100% - ${left} - ${right});height:calc(100% - ${top} - ${bottom});object-fit:cover;object-position:${photo.align || 'center center'};">
                </div>
                <div class="ef-quality" style="color:${meta.color};">
                    <span>${meta.emoji} ${label}</span>
                    <span class="ef-quality-dpi">· ${photo.dpi ?? '—'} DPI</span>
                </div>
            </div>
        `;
    }

    // ---------------------------------------------------------------------
    // Edit sub-screen: caption/font/color/alignment + replace/remove, for
    // every photo already sent in this group. Still offers the upload zone
    // if a removal (or a not-yet-complete resume) leaves slots open.
    // ---------------------------------------------------------------------
    function renderEditScreen(groupIndex) {
        const f = state.formats[groupIndex];
        const container = document.getElementById('ef-active-group');
        const uploaded = photosForFormat(f.id);
        const remaining = f.quantity - uploaded.length;

        container.innerHTML = `
            <div class="ef-group-head">
                <h2>Ajuste suas fotos — ${f.label}</h2>
                <p><span class="ef-progress-count">${uploaded.length}</span> de ${f.quantity} enviadas — formato ${f.label}</p>
            </div>
            ${REASSURE_NOTE_HTML}
            <div id="ef-upload-zone-wrap"></div>
            <div class="ef-grid" id="ef-grid"></div>
        `;

        if (remaining > 0) {
            document.getElementById('ef-upload-zone-wrap').appendChild(buildUploadZone(f, remaining));
        }

        const grid = document.getElementById('ef-grid');
        uploaded.forEach((photo, i) => grid.appendChild(buildPhotoCard(f, photo, i)));

        renderNav(groupIndex, true);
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

    function buildPhotoCard(format, photo, index = 0) {
        const slot = document.createElement('div');
        slot.className = 'ef-slot';
        slot.style.setProperty('--i', Math.min(index, 8));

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
        const currentAlign = photo.align || 'center center';

        const fontOptions = state.fonts.map(f =>
            `<option value="${f.id}" ${f.id === currentFontId ? 'selected' : ''}>${escapeHtml(f.name)}</option>`
        ).join('');

        const alignButtons = ALIGN_OPTIONS.map(a =>
            `<button type="button" class="ef-align-btn${a === currentAlign ? ' active' : ''}" data-align="${a}"><span class="dot"></span></button>`
        ).join('');

        slot.innerHTML = `
            <div class="ef-slot-frame" style="aspect-ratio:${format.cardWidthMm}/${format.cardHeightMm};">
                <input type="file" accept="image/*" class="ef-replace-input" hidden>
                <img class="ef-slot-photo" src="${photo.url}" alt=""
                     style="top:${top};left:${left};width:calc(100% - ${left} - ${right});height:calc(100% - ${top} - ${bottom});object-fit:cover;object-position:${currentAlign};">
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
            <span class="ef-align-label">Posição da foto no recorte</span>
            <div class="ef-align-grid">${alignButtons}</div>
            <div class="ef-slot-buttons">
                <button type="button" class="ef-slot-action-btn" data-action="replace"><i class="fa-solid fa-image" aria-hidden="true"></i> Mudar foto</button>
                <button type="button" class="ef-slot-action-btn danger" data-action="remove"><i class="fa-solid fa-trash" aria-hidden="true"></i> Excluir foto</button>
            </div>
        `;

        slot.querySelector('[data-action="remove"]').addEventListener('click', () => removePhoto(photo));
        slot.querySelector('[data-action="replace"]').addEventListener('click', () => {
            slot.querySelector('.ef-replace-input').click();
        });
        slot.querySelector('.ef-replace-input').addEventListener('change', (e) => {
            if (e.target.files[0]) uploadPhoto(format, e.target.files[0], photo.id);
        });

        const photoImgEl = slot.querySelector('.ef-slot-photo');
        slot.querySelectorAll('.ef-align-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                photo.align = btn.dataset.align;
                photoImgEl.style.objectPosition = photo.align;
                slot.querySelectorAll('.ef-align-btn').forEach(b => b.classList.toggle('active', b === btn));
                scheduleSave(photo, true);
            });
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
    // picks like the font <select> and alignment grid, which don't need
    // debouncing but still benefit from going through the same save path).
    const saveTimers = new Map();
    function scheduleSave(photo, immediate) {
        clearTimeout(saveTimers.get(photo.id));
        if (immediate) { savePhotoMeta(photo); return; }
        saveTimers.set(photo.id, setTimeout(() => savePhotoMeta(photo), 600));
    }

    // ---------------------------------------------------------------------
    // Nav (Voltar / Continuar / Concluir)
    // ---------------------------------------------------------------------
    function renderNav(groupIndex, isEditing) {
        const nav = document.getElementById('ef-nav');
        const isLastGroup = groupIndex === state.formats.length - 1;
        const complete = groupComplete(groupIndex);

        nav.innerHTML = `
            <button type="button" class="ef-btn ef-btn-ghost" id="ef-back">Voltar</button>
            <button type="button" class="ef-btn ef-btn-primary" id="ef-next" ${complete ? '' : 'disabled'}>
                ${isEditing ? (isLastGroup ? 'Concluir envio' : 'Próximo formato') : 'Continuar para edição'} <i class="fa-solid fa-arrow-right"></i>
            </button>
        `;
        const backBtn = document.getElementById('ef-back');
        if (backBtn) backBtn.addEventListener('click', () => goToScreen(screenIndex - 1));

        document.getElementById('ef-next').addEventListener('click', () => {
            goToScreen(screenIndex + 1);
        });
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
                showScreen();
            })
            .catch(() => showToast('Erro de conexão ao enviar a foto.'));
    }

    function removePhoto(photo) {
        if (!confirm('Excluir esta foto? Você poderá enviar outra no lugar.')) return;
        fetch(`${state.baseUrl}/api/photos.php?id=${photo.id}`, { method: 'DELETE' })
            .then(async r => {
                const data = await r.json();
                if (!r.ok) throw new Error(data.error);
                return data;
            })
            .then(() => {
                state.photos = state.photos.filter(p => p.id !== photo.id);
                showToast('Foto removida.');
                showScreen();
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
    // Background particles (same config as criar.html)
    // ---------------------------------------------------------------------
    (function initParticles() {
        if (typeof particlesJS === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        particlesJS('ef-particles', {
            particles: {
                number: { value: 35, density: { enable: true, value_area: 800 } },
                color: { value: '#c97c54' },
                shape: { type: 'circle' },
                opacity: { value: 0.22, random: true, anim: { enable: true, speed: 0.5, opacity_min: 0.04, sync: false } },
                size: { value: 6, random: true, anim: { enable: true, speed: 2, size_min: 2, sync: false } },
                line_linked: { enable: false },
                move: { enable: true, speed: 1.1, direction: 'top', random: true, straight: false, out_mode: 'out', bounce: false }
            },
            interactivity: {
                detect_on: 'canvas',
                events: { onhover: { enable: true, mode: 'bubble' }, onclick: { enable: false }, resize: true },
                modes: { bubble: { distance: 120, size: 8, duration: 2, opacity: 0.4, speed: 3 } }
            },
            retina_detect: true
        });
    })();

    // ---------------------------------------------------------------------
    // Init
    // ---------------------------------------------------------------------
    if (!state.formats.length) {
        document.getElementById('ef-screen-welcome').hidden = true;
        document.getElementById('ef-active-group').innerHTML =
            '<p style="text-align:center;color:var(--text-muted);font-family:var(--font-body);">Nenhum formato configurado para este link.</p>';
        document.getElementById('ef-screen-groups').hidden = false;
    } else {
        // A returning client who already started skips straight past the
        // welcome/explanation screens into the first group they haven't
        // finished yet (or the "done" screen if everything's in).
        const anyUploaded = state.photos.length > 0;
        if (anyUploaded) {
            const firstIncomplete = state.formats.findIndex((f, i) => !groupComplete(i));
            screenIndex = firstIncomplete === -1 ? screens.indexOf('edit-0') : screens.indexOf(`upload-${firstIncomplete}`);
        }
        showScreen();
    }
})();
