// ============================================================================
// dashboard.js — client creation form + list actions (copy link, delete).
// ============================================================================
(function () {
    'use strict';

    const PRESETS = window.__FORMAT_PRESETS__; // { format_key: {label, ...} }

    function showToast(msg) {
        const toast = document.getElementById('dash-toast');
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    // ---------------------------------------------------------------------
    // New client panel
    // ---------------------------------------------------------------------
    const panel = document.getElementById('new-client-panel');
    const formatRows = document.getElementById('format-rows');

    function addFormatRow(formatKey, quantity) {
        const row = document.createElement('div');
        row.className = 'format-row';
        const options = Object.entries(PRESETS)
            .map(([key, p]) => `<option value="${key}" ${key === formatKey ? 'selected' : ''}>${p.label}</option>`)
            .join('');
        row.innerHTML = `
            <select class="fmt-select">${options}</select>
            <input type="number" class="fmt-qty" min="1" value="${quantity || 1}">
            <button type="button" class="format-remove" title="Remover"><i class="fa-solid fa-xmark"></i></button>
        `;
        row.querySelector('.format-remove').addEventListener('click', () => row.remove());
        formatRows.appendChild(row);
    }

    function resetForm() {
        document.getElementById('input-client-name').value = '';
        formatRows.innerHTML = '';
        addFormatRow(Object.keys(PRESETS)[0], 1);
    }

    document.getElementById('btn-toggle-new').addEventListener('click', () => {
        panel.hidden = !panel.hidden;
        if (!panel.hidden && !formatRows.children.length) resetForm();
    });
    document.getElementById('btn-cancel-new').addEventListener('click', () => { panel.hidden = true; });
    document.getElementById('btn-add-format').addEventListener('click', () => addFormatRow(Object.keys(PRESETS)[0], 1));

    document.getElementById('btn-save-new').addEventListener('click', () => {
        const name = document.getElementById('input-client-name').value.trim();
        if (!name) { showToast('Informe o nome do cliente.'); return; }

        const formats = Array.from(formatRows.children).map(row => ({
            format_key: row.querySelector('.fmt-select').value,
            quantity: parseInt(row.querySelector('.fmt-qty').value, 10) || 0,
        }));
        if (!formats.length) { showToast('Adicione ao menos um formato.'); return; }

        fetch('../api/clients.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, formats }),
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
    // Client list actions (copy link / delete)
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
        }
    });
})();
