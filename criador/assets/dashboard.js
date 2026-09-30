// ============================================================================
// dashboard.js — client creation form + list actions, plus the two admin
// banks (print format templates, caption fonts) and a read-only per-client
// photo gallery (photos, captions, fonts and colors the client chose).
// ============================================================================
(function () {
    'use strict';

    const boot = window.__DASH_BOOTSTRAP__;
    const state = {
        formatTemplates: boot.formatTemplates, // [{id, name, card_width_mm, ..., has_caption}]
        fonts: boot.fonts,                     // [{id, name, font_family, google_query}]
    };

    const QUALITY_LABEL = {
        great: 'Ótima qualidade', good: 'Boa qualidade',
        low: 'Qualidade baixa', bad: 'Qualidade muito baixa',
    };

    function showToast(msg) {
        const toast = document.getElementById('dash-toast');
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
    }
    function escapeHtml(str) {
        return String(str).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    }
    function togglePanel(panel) {
        const wasHidden = panel.hidden;
        panel.hidden = !wasHidden;
        return wasHidden;
    }

    // ---------------------------------------------------------------------
    // Top tabs: Clientes e envios / Formatos / Fontes (mutually exclusive)
    // ---------------------------------------------------------------------
    const TABS = {
        integrations: { panel: document.getElementById('integrations-panel'), btn: document.getElementById('btn-tab-integrations') },
        clients: { panel: document.getElementById('clients-panel'), btn: document.getElementById('btn-tab-clients') },
        formats: { panel: document.getElementById('formats-panel'), btn: document.getElementById('btn-tab-formats') },
        fonts: { panel: document.getElementById('fonts-panel'), btn: document.getElementById('btn-tab-fonts') },
    };
    function showTab(name) {
        Object.entries(TABS).forEach(([key, t]) => {
            t.panel.hidden = key !== name;
            t.btn.classList.toggle('active', key === name);
        });
    }
    document.getElementById('btn-tab-integrations').addEventListener('click', () => { showTab('integrations'); loadIntegrationTokens(); loadIntegrationLogs(); });
    document.getElementById('btn-tab-clients').addEventListener('click', () => showTab('clients'));
    document.getElementById('btn-tab-formats').addEventListener('click', () => showTab('formats'));
    document.getElementById('btn-tab-fonts').addEventListener('click', () => showTab('fonts'));

    // ---------------------------------------------------------------------
    // New client panel
    // ---------------------------------------------------------------------
    const newClientPanel = document.getElementById('new-client-panel');
    const formatRows = document.getElementById('format-rows');

    function addFormatRow(templateId, quantity) {
        const row = document.createElement('div');
        row.className = 'format-row';
        const options = state.formatTemplates
            .map(t => `<option value="${t.id}" ${t.id === templateId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`)
            .join('');
        row.innerHTML = `
            <select class="fmt-select">${options}</select>
            <input type="number" class="fmt-qty" min="1" value="${quantity || 1}">
            <button type="button" class="format-remove" title="Remover"><i class="fa-solid fa-xmark"></i></button>
        `;
        row.querySelector('.format-remove').addEventListener('click', () => row.remove());
        formatRows.appendChild(row);
    }

    function resetNewClientForm() {
        document.getElementById('input-client-name').value = '';
        document.getElementById('input-order-id').value = '';
        document.getElementById('input-order-source').value = '';
        formatRows.innerHTML = '';
        if (state.formatTemplates.length) addFormatRow(state.formatTemplates[0].id, 1);
    }

    document.getElementById('btn-toggle-new').addEventListener('click', () => {
        const wasHidden = togglePanel(newClientPanel);
        if (wasHidden && !formatRows.children.length) resetNewClientForm();
    });
    document.getElementById('btn-cancel-new').addEventListener('click', () => { newClientPanel.hidden = true; });
    document.getElementById('btn-add-format').addEventListener('click', () => {
        if (!state.formatTemplates.length) { showToast('Cadastre um formato primeiro.'); return; }
        addFormatRow(state.formatTemplates[0].id, 1);
    });

    document.getElementById('btn-save-new').addEventListener('click', () => {
        const name = document.getElementById('input-client-name').value.trim();
        if (!name) { showToast('Informe o nome do cliente.'); return; }
        const orderId = document.getElementById('input-order-id').value.trim();
        const orderSource = document.getElementById('input-order-source').value;

        const formats = Array.from(formatRows.children).map(row => ({
            format_template_id: parseInt(row.querySelector('.fmt-select').value, 10),
            quantity: parseInt(row.querySelector('.fmt-qty').value, 10) || 0,
        }));
        if (!formats.length) { showToast('Adicione ao menos um formato.'); return; }

        fetch('../api/clients.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, order_id: orderId, order_source: orderSource, formats }),
        })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao criar cliente.'); return; }
                showToast('✅ Cliente criado!');
                location.reload();
            })
            .catch(() => showToast('Erro de conexão.'));
    });

    // ---------------------------------------------------------------------
    // Formats bank (CRUD)
    // ---------------------------------------------------------------------
    const formatsList = document.getElementById('formats-bank-list');

    function renderFormatsBank() {
        formatsList.innerHTML = `
            <div class="bank-row-header">
                <span class="bank-col-label" style="text-align:left;">Nome</span>
                <span class="bank-col-label">Larg mm</span>
                <span class="bank-col-label">Alt mm</span>
                <span class="bank-col-label">Sup mm</span>
                <span class="bank-col-label">Dir mm</span>
                <span class="bank-col-label">Inf mm</span>
                <span class="bank-col-label">Esq mm</span>
                <span class="bank-col-label">Legenda</span>
                <span></span>
            </div>
        `;
        state.formatTemplates.forEach(t => formatsList.appendChild(buildFormatRow(t)));
    }

    function buildFormatRow(t) {
        const row = document.createElement('div');
        row.className = 'bank-row';
        row.dataset.id = t.id;
        row.innerHTML = `
            <input type="text" class="bf-name" value="${escapeHtml(t.name)}">
            <input type="number" class="bf-w" min="1" step="0.1" value="${t.card_width_mm}">
            <input type="number" class="bf-h" min="1" step="0.1" value="${t.card_height_mm}">
            <input type="number" class="bf-top" min="0" step="0.1" value="${t.border_top_mm}">
            <input type="number" class="bf-right" min="0" step="0.1" value="${t.border_right_mm}">
            <input type="number" class="bf-bottom" min="0" step="0.1" value="${t.border_bottom_mm}">
            <input type="number" class="bf-left" min="0" step="0.1" value="${t.border_left_mm}">
            <label class="chk"><input type="checkbox" class="bf-caption" ${t.has_caption ? 'checked' : ''}></label>
            <div class="bank-row-actions">
                <button type="button" class="bank-icon-btn" data-action="save" title="Salvar"><i class="fa-solid fa-check"></i></button>
                <button type="button" class="bank-icon-btn danger" data-action="delete" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        row.querySelector('[data-action="save"]').addEventListener('click', () => saveFormatRow(row, t.id));
        row.querySelector('[data-action="delete"]').addEventListener('click', () => deleteFormatRow(t.id));
        return row;
    }

    function saveFormatRow(row, id) {
        const payload = {
            id,
            name: row.querySelector('.bf-name').value.trim(),
            card_width_mm: row.querySelector('.bf-w').value,
            card_height_mm: row.querySelector('.bf-h').value,
            border_top_mm: row.querySelector('.bf-top').value,
            border_right_mm: row.querySelector('.bf-right').value,
            border_bottom_mm: row.querySelector('.bf-bottom').value,
            border_left_mm: row.querySelector('.bf-left').value,
            has_caption: row.querySelector('.bf-caption').checked,
        };
        fetch('../api/formats.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao salvar formato.'); return; }
                const idx = state.formatTemplates.findIndex(t => t.id === id);
                if (idx >= 0) state.formatTemplates[idx] = data.template;
                showToast('✅ Formato salvo!');
            })
            .catch(() => showToast('Erro de conexão.'));
    }

    function deleteFormatRow(id) {
        if (!confirm('Excluir este formato? Só é possível se nenhum cliente estiver usando ele.')) return;
        fetch(`../api/formats.php?id=${id}`, { method: 'DELETE' })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao excluir formato.'); return; }
                state.formatTemplates = state.formatTemplates.filter(t => t.id !== id);
                renderFormatsBank();
                showToast('Formato excluído.');
            })
            .catch(() => showToast('Erro de conexão.'));
    }

    document.getElementById('btn-add-format-row').addEventListener('click', () => {
        fetch('../api/formats.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Novo formato', card_width_mm: 70, card_height_mm: 100,
                border_top_mm: 3, border_right_mm: 3, border_bottom_mm: 3, border_left_mm: 3, has_caption: false,
            }),
        })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao criar formato.'); return; }
                state.formatTemplates.push(data.template);
                renderFormatsBank();
            })
            .catch(() => showToast('Erro de conexão.'));
    });

    // ---------------------------------------------------------------------
    // Fonts bank (CRUD)
    // ---------------------------------------------------------------------
    const fontsList = document.getElementById('fonts-bank-list');

    function renderFontsBank() {
        fontsList.innerHTML = `
            <div class="bank-row-header fonts-row">
                <span class="bank-col-label" style="text-align:left;">Nome</span>
                <span class="bank-col-label" style="text-align:left;">Google Fonts (família)</span>
                <span class="bank-col-label" style="text-align:left;">Prévia</span>
                <span></span>
            </div>
        `;
        state.fonts.forEach(f => fontsList.appendChild(buildFontRow(f)));
    }

    function buildFontRow(f) {
        const row = document.createElement('div');
        row.className = 'bank-row fonts-row';
        row.dataset.id = f.id;
        row.innerHTML = `
            <input type="text" class="ff-name" value="${escapeHtml(f.name)}">
            <div><input type="text" class="ff-google" aria-label="Nome no Google Fonts" placeholder="Ex.: Dancing Script" value="${escapeHtml(f.google_query || '')}">
            <label class="field-label">Ou envie TTF / WOFF / WOFF2 (até 5 MB)<input type="file" class="ff-file" accept=".ttf,.woff,.woff2"></label>
            ${f.file_name ? '<small>Fonte enviada e disponível no site.</small>' : ''}</div>
            <span class="font-preview-tag" style="font-family:${f.font_family};">Abc</span>
            <div class="bank-row-actions">
                <button type="button" class="bank-icon-btn" data-action="save" title="Salvar"><i class="fa-solid fa-check"></i></button>
                <button type="button" class="bank-icon-btn danger" data-action="delete" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        row.querySelector('[data-action="save"]').addEventListener('click', () => saveFontRow(row, f));
        row.querySelector('[data-action="delete"]').addEventListener('click', () => deleteFontRow(f.id));
        return row;
    }

    function saveFontRow(row, font) {
        const name = row.querySelector('.ff-name').value.trim();
        const googleQuery = row.querySelector('.ff-google').value.trim();
        const payload = new FormData();
        payload.append('id', font.id);
        payload.append('name', name);
        payload.append('google_query', googleQuery);
        const file = row.querySelector('.ff-file').files[0];
        if (file) payload.append('font_file', file);
        fetch('../api/fonts.php', { method: 'POST', body: payload })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao salvar fonte.'); return; }
                const idx = state.fonts.findIndex(x => x.id === font.id);
                if (idx >= 0) state.fonts[idx] = data.font;
                location.reload();
            })
            .catch(() => showToast('Erro de conexão.'));
    }

    function deleteFontRow(id) {
        if (!confirm('Excluir esta fonte? Fotos que já usam ela voltam para a fonte padrão.')) return;
        fetch(`../api/fonts.php?id=${id}`, { method: 'DELETE' })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao excluir fonte.'); return; }
                state.fonts = state.fonts.filter(f => f.id !== id);
                renderFontsBank();
                showToast('Fonte excluída.');
            })
            .catch(() => showToast('Erro de conexão.'));
    }

    document.getElementById('btn-add-font-row').addEventListener('click', () => {
        fetch('../api/fonts.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Nova fonte', font_family: "'Caveat', cursive", google_query: '' }),
        })
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { showToast(data.error || 'Erro ao criar fonte.'); return; }
                state.fonts.push(data.font);
                renderFontsBank();
            })
            .catch(() => showToast('Erro de conexão.'));
    });

    renderFormatsBank();
    renderFontsBank();

    // ---------------------------------------------------------------------
    // Per-client photo gallery (read-only — photos, captions, fonts, colors)
    // ---------------------------------------------------------------------
    const pctX = (mm, cardWidthMm) => (mm / cardWidthMm * 100).toFixed(3) + '%';
    const pctY = (mm, cardHeightMm) => (mm / cardHeightMm * 100).toFixed(3) + '%';

    function loadGallery(token, panel) {
        panel.innerHTML = '<p style="font-family:var(--font-body);font-size:12px;color:var(--text-muted);">Carregando fotos…</p>';
        fetch(`../api/photos.php?token=${encodeURIComponent(token)}`)
            .then(r => r.json().then(data => ({ ok: r.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) { panel.innerHTML = `<p style="color:#c62828;font-family:var(--font-body);font-size:12px;">${data.error || 'Erro ao carregar fotos.'}</p>`; return; }
                renderGallery(panel, data.photos);
            })
            .catch(() => { panel.innerHTML = '<p style="font-family:var(--font-body);font-size:12px;color:#c62828;">Erro de conexão.</p>'; });
    }

    function renderGallery(panel, photos) {
        if (!photos.length) {
            panel.innerHTML = '<p style="font-family:var(--font-body);font-size:12px;color:var(--text-muted);">Nenhuma foto enviada ainda.</p>';
            return;
        }
        const grid = document.createElement('div');
        grid.className = 'gallery-grid';
        photos.forEach(p => grid.appendChild(buildGalleryItem(p)));
        panel.innerHTML = '';
        panel.appendChild(grid);
    }

    function buildGalleryItem(p) {
        const item = document.createElement('div');
        item.className = 'gallery-item';

        const top = pctY(p.border_top_mm, p.card_height_mm);
        const bottom = pctY(p.border_bottom_mm, p.card_height_mm);
        const left = pctX(p.border_left_mm, p.card_width_mm);
        const right = pctX(p.border_right_mm, p.card_width_mm);
        const fontFamily = p.font_family || "'Caveat', cursive";
        const qualityClass = 'dpi-' + (p.quality_label || 'good');

        item.innerHTML = `
            <div class="gallery-frame" style="aspect-ratio:${p.card_width_mm}/${p.card_height_mm};">
                <img class="gallery-photo" src="${p.url}" alt=""
                     style="top:${top};left:${left};width:calc(100% - ${left} - ${right});height:calc(100% - ${top} - ${bottom});object-position:${p.align || 'center center'};">
                ${p.has_caption ? `<p class="gallery-caption" style="left:${left};right:${right};bottom:0;height:${bottom};font-family:${fontFamily};color:${p.caption_color};">${escapeHtml(p.caption || '')}</p>` : ''}
            </div>
            <div class="gallery-meta">${escapeHtml(p.format_label)}</div>
            ${p.has_caption ? `<div class="gallery-meta">${escapeHtml(p.font_name || 'Padrão')} · <span style="color:${p.caption_color};">■</span></div>` : ''}
            <div class="gallery-meta ${qualityClass}">${QUALITY_LABEL[p.quality_label] || 'Boa qualidade'} · ${p.dpi ?? '—'} DPI</div>
        `;
        return item;
    }

    // ---------------------------------------------------------------------
    // Client list actions (copy link / delete / toggle gallery)
    // ---------------------------------------------------------------------
    document.getElementById('clients-list').addEventListener('click', (e) => {
        const copyBtn = e.target.closest('[data-copy]');
        if (copyBtn) {
            navigator.clipboard.writeText(copyBtn.dataset.copy)
                .then(() => showToast('🔗 Link copiado!'))
                .catch(() => showToast('Não foi possível copiar o link.'));
            return;
        }

        const delBtn = e.target.closest('[data-delete]');
        if (delBtn) {
            const id = delBtn.dataset.delete;
            if (!confirm('Excluir este cliente e todas as fotos enviadas por ele? Essa ação não pode ser desfeita.')) return;
            fetch(`../api/clients.php?id=${id}`, { method: 'DELETE' })
                .then(r => r.json().then(data => ({ ok: r.ok, data })))
                .then(({ ok, data }) => {
                    if (!ok) { showToast(data.error || 'Erro ao excluir.'); return; }
                    delBtn.closest('.client-card').remove();
                    showToast('Cliente excluído.');
                })
                .catch(() => showToast('Erro de conexão.'));
            return;
        }

        const galleryBtn = e.target.closest('[data-toggle-gallery]');
        if (galleryBtn) {
            const token = galleryBtn.dataset.toggleGallery;
            const panel = galleryBtn.closest('.client-card').querySelector(`[data-gallery="${token}"]`);
            const wasHidden = togglePanel(panel);
            if (wasHidden) loadGallery(token, panel);
            return;
        }

        const resetBtn = e.target.closest('[data-reset]');
        if (resetBtn) {
            const id = resetBtn.dataset.reset;
            if (!confirm('Isso baixa as fotos atuais deste cliente, depois apaga todas do sistema e reabre o link para ele enviar de novo. Continuar?')) return;

            resetBtn.disabled = true;
            const originalLabel = resetBtn.innerHTML;
            resetBtn.textContent = 'Preparando download…';
            (async () => {
                try {
                    const response = await fetch(`../api/download.php?client_id=${id}`, { cache: 'no-store' });
                    if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.error || 'Não foi possível baixar as fotos.');
                    }
                    const photoIds = JSON.parse(response.headers.get('X-Photo-Ids') || 'null');
                    const blob = await response.blob();
                    if (!blob.size || !Array.isArray(photoIds)) throw new Error('Download incompleto. As fotos foram preservadas.');
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'fotos.zip';
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 60000);
                    resetBtn.textContent = 'Reabrindo envio…';
                    const result = await fetch(`../api/reset.php?client_id=${id}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ photo_ids: photoIds }),
                    });
                    const data = await result.json();
                    if (!result.ok) throw new Error(data.error || 'Erro ao resetar envio.');
                    location.reload();
                } catch (error) {
                    showToast(error.message || 'Erro de conexão.');
                } finally {
                    resetBtn.disabled = false;
                    resetBtn.innerHTML = originalLabel;
                }
            })();
        }
    });

    async function integrationRequest(path, options = {}) {
        const response = await fetch(`../api/${path}`, { ...options, headers: { 'X-CSRF-Token': boot.integrationCsrf, ...options.headers } });
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || 'Falha na requisição.');
        }
        return response;
    }
    async function loadIntegrationTokens() {
        try {
            const data = await (await integrationRequest('integration-tokens.php')).json();
            const list = document.getElementById('integration-token-list');
            list.innerHTML = data.tokens.map(t => `<div class="integration-token-row"><div><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml(t.prefix)}… · ${t.revoked_at ? 'Revogado' : 'Ativo'} · Último uso (UTC): ${escapeHtml(t.last_used_at || 'nunca')}</small></div>${t.revoked_at ? '' : `<button class="dash-btn dash-btn-danger" data-revoke="${t.id}">Revogar</button>`}</div>`).join('') || '<p>Nenhum token cadastrado.</p>';
        } catch (error) { showToast(error.message); }
    }
    document.getElementById('integration-token-form').addEventListener('submit', async e => {
        e.preventDefault();
        const button = e.currentTarget.querySelector('button');
        button.disabled = true;
        try {
            const data = await (await integrationRequest('integration-tokens.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({name: document.getElementById('integration-token-name').value}) })).json();
            document.getElementById('integration-secret-value').value = data.token;
            document.getElementById('integration-secret').hidden = false;
            await loadIntegrationTokens();
            await loadIntegrationLogs();
        } catch (error) { showToast(error.message); }
        finally { button.disabled = false; }
    });
    document.getElementById('integration-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(document.getElementById('integration-secret-value').value); showToast('Token copiado.'); }
        catch { showToast('Selecione o token e copie manualmente.'); }
    });
    document.getElementById('integration-token-list').addEventListener('click', async e => {
        const button = e.target.closest('[data-revoke]');
        if (!button || !confirm('Revogar este token? A integração deixará de criar novos links.')) return;
        try {
            await integrationRequest(`integration-tokens.php?id=${button.dataset.revoke}`, {method: 'DELETE'});
            document.getElementById('integration-secret-value').value = '';
            document.getElementById('integration-secret').hidden = true;
            await loadIntegrationTokens(); await loadIntegrationLogs();
        } catch (error) { showToast(error.message); }
    });
    async function loadIntegrationLogs(file = '') {
        try {
            const data = await (await integrationRequest(`logs.php${file ? '?file=' + encodeURIComponent(file) : ''}`)).json();
            document.getElementById('integration-log-files').innerHTML = data.files.map(name => `<option ${name === data.file ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
            document.getElementById('integration-log-content').textContent = data.content || 'Nenhum registro.';
            document.getElementById('integration-download-log').disabled = !data.file;
        } catch (error) { showToast(error.message); }
    }
    document.getElementById('integration-log-files').addEventListener('change', e => loadIntegrationLogs(e.target.value));
    document.getElementById('integration-refresh-logs').addEventListener('click', () => loadIntegrationLogs());
    document.getElementById('integration-download-log').addEventListener('click', async () => {
        const file = document.getElementById('integration-log-files').value;
        if (!file) return;
        try {
            const response = await integrationRequest(`logs.php?download=1&file=${encodeURIComponent(file)}`);
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement('a'); link.href = url; link.download = file;
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (error) { showToast(error.message); }
    });
})();
