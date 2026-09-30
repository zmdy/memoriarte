<?php

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

session_start();
$_SESSION['integration_csrf'] ??= bin2hex(random_bytes(32));
$integrationCsrf = $_SESSION['integration_csrf'];
session_write_close();
header('Cache-Control: no-store');
$pdo = criador_db();
$baseUrl = criador_base_url();

$clients = $pdo->query('SELECT * FROM clients ORDER BY created_at DESC')->fetchAll();
foreach ($clients as &$client) {
    $stmt = $pdo->prepare(
        'SELECT cf.*, ft.name AS label FROM client_formats cf
         JOIN format_templates ft ON ft.id = cf.format_template_id
         WHERE cf.client_id = ? ORDER BY cf.sort_order ASC'
    );
    $stmt->execute([$client['id']]);
    $formats = $stmt->fetchAll();
    foreach ($formats as &$f) {
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM photos WHERE format_id = ?');
        $countStmt->execute([$f['id']]);
        $f['uploaded_count'] = (int) $countStmt->fetchColumn();
    }
    unset($f);
    $client['formats'] = $formats;
    $client['required'] = array_sum(array_column($formats, 'quantity'));
    $client['uploaded'] = array_sum(array_column($formats, 'uploaded_count'));
    $client['link'] = $baseUrl . '/enviar-fotos/' . $client['token'];
}
unset($client);

$formatTemplates = get_format_templates($pdo);
$fonts = get_fonts($pdo);
$googleFontsUrl = google_fonts_css_url($fonts);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard — Memoriarte</title>
    <meta name="robots" content="noindex, nofollow">
    <link rel="icon" type="image/svg+xml" href="../favicon.svg">
    <link rel="stylesheet" href="../assets/fontawesome/css/all.min.css">
    <link rel="stylesheet" href="../styles.css">
    <?php if ($googleFontsUrl): ?>
    <link rel="stylesheet" href="<?php echo h($googleFontsUrl); ?>">
    <?php endif; ?>
    <style><?= local_fonts_css($fonts) ?></style>
    <style>
        * , *::before, *::after { box-sizing: border-box; }
        body { background: #fdfbf8; min-height: 100vh; padding: 28px 20px 60px; }

        .dash-wrap { max-width: 980px; margin: 0 auto; }

        .dash-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
        .dash-logo { display: flex; align-items: center; gap: 10px; }
        .dash-logo img { height: 26px; }
        .dash-logo h1 { font-family: var(--font-heading); font-size: 20px; color: var(--text-main); }

        .dash-btn {
            font-family: var(--font-body); font-weight: 700; font-size: 13.5px;
            padding: 11px 20px; border-radius: 50px; border: none; cursor: pointer;
            background: var(--accent-caramel); color: #fff; box-shadow: 0 4px 16px rgba(201,124,84,.3);
            display: inline-flex; align-items: center; gap: 8px; transition: var(--transition-fast);
        }
        .dash-btn:hover { background: var(--accent-hover); }
        .dash-btn-ghost { background: transparent; color: var(--text-main); border: 1.5px solid rgba(38,40,42,.16); box-shadow: none; }
        .dash-btn-ghost:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); }
        .dash-btn-danger { background: #fff; color: #c62828; border: 1.5px solid rgba(198,40,40,.3); box-shadow: none; }
        .dash-btn-danger:hover { background: rgba(198,40,40,.06); }
        .dash-btn-sm { padding: 7px 14px; font-size: 12px; }

        /* Top tabs: Clientes e envios / Formatos / Fontes */
        .dash-tab-btn { background: transparent; color: var(--text-main); border: 1.5px solid rgba(38,40,42,.16); box-shadow: none; }
        .dash-tab-btn:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); }
        .dash-tab-btn.active { background: var(--accent-caramel); color: #fff; border-color: var(--accent-caramel); box-shadow: 0 4px 16px rgba(201,124,84,.3); }

        /* ---- New client panel ---- */
        #new-client-panel {
            background: #fff; border: 1px solid var(--border-color); border-radius: var(--radius-lg, 16px);
            padding: 22px; margin-bottom: 28px; box-shadow: 0 4px 20px rgba(38,40,42,.06);
        }
        #new-client-panel h2 { font-family: var(--font-heading); font-size: 17px; margin-bottom: 16px; }
        .field-label { font-family: var(--font-body); font-size: 12px; font-weight: 600; color: var(--text-main); display: block; margin-bottom: 6px; }
        .field-input {
            width: 100%; padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid rgba(38,40,42,.14);
            font-family: var(--font-body); font-size: 13.5px; outline: none; margin-bottom: 14px;
        }
        .field-input:focus { border-color: var(--accent-caramel); }

        .format-row { display: grid; grid-template-columns: 1fr 110px 36px; gap: 8px; margin-bottom: 8px; align-items: center; }
        .format-row select, .format-row input { padding: 9px 10px; border-radius: var(--radius-sm); border: 1px solid rgba(38,40,42,.14); font-family: var(--font-body); font-size: 13px; }
        .format-remove { background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 15px; }
        .format-remove:hover { color: #c62828; }
        .add-format-btn {
            display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; margin: 4px 0 18px;
            border-radius: 50px; border: 1px dashed rgba(201,124,84,.5); background: transparent; cursor: pointer;
            font-family: var(--font-body); font-size: 12px; font-weight: 600; color: var(--accent-caramel);
        }
        .add-format-btn:hover { background: rgba(201,124,84,.06); }

        /* ---- Client cards ---- */
        .client-card {
            background: #fff; border: 1px solid var(--border-color); border-radius: var(--radius-lg, 16px);
            padding: 18px 20px; margin-bottom: 14px; box-shadow: 0 2px 10px rgba(38,40,42,.05);
        }
        .client-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
        .client-name { font-family: var(--font-heading); font-size: 17px; color: var(--text-main); }
        .client-date { font-family: var(--font-body); font-size: 11.5px; color: var(--text-muted); margin-top: 2px; }
        .client-progress { font-family: var(--font-body); font-size: 12.5px; font-weight: 700; color: var(--accent-caramel); }
        .client-progress.complete { color: #2e7d32; }

        .client-link-row { display: flex; align-items: center; gap: 8px; margin: 12px 0; }
        .client-link-row input {
            flex: 1; padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid rgba(38,40,42,.12);
            font-family: monospace; font-size: 12px; color: var(--text-muted); background: #faf9f6;
        }

        .format-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
        .format-chip {
            font-family: var(--font-body); font-size: 11px; font-weight: 600; padding: 4px 10px;
            border-radius: 50px; background: rgba(201,124,84,.08); color: var(--accent-caramel);
            border: 1px solid rgba(201,124,84,.2);
        }
        .format-chip.complete { background: rgba(46,125,50,.08); color: #2e7d32; border-color: rgba(46,125,50,.2); }

        .client-actions { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }

        .empty-state { text-align: center; padding: 60px 20px; color: var(--text-muted); font-family: var(--font-body); }

        /* ---- Formats / Fonts bank managers ---- */
        .bank-panel {
            background: #fff; border: 1px solid var(--border-color); border-radius: var(--radius-lg, 16px);
            padding: 22px; margin-bottom: 28px; box-shadow: 0 4px 20px rgba(38,40,42,.06);
        }
        .bank-panel h2 { font-family: var(--font-heading); font-size: 17px; margin-bottom: 4px; }
        .bank-panel .bank-hint { font-family: var(--font-body); font-size: 12px; color: var(--text-muted); margin-bottom: 16px; }
        .bank-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
        .bank-row {
            display: grid; grid-template-columns: 1.2fr repeat(6, 60px) 56px auto; gap: 6px; align-items: center;
            padding: 8px; border: 1px solid rgba(38,40,42,.08); border-radius: var(--radius-sm);
        }
        .bank-row.fonts-row { grid-template-columns: 1fr 1.4fr 1fr auto; }
        .bank-row-header {
            display: grid; grid-template-columns: 1.2fr repeat(6, 60px) 56px auto; gap: 6px;
            padding: 0 8px; margin-bottom: 2px;
        }
        .bank-row-header.fonts-row { grid-template-columns: 1fr 1.4fr 1fr auto; }
        .bank-row input[type="text"], .bank-row input[type="number"] {
            width: 100%; padding: 7px 8px; border-radius: 6px; border: 1px solid rgba(38,40,42,.14);
            font-family: var(--font-body); font-size: 12.5px;
        }
        .bank-row label.chk { display: flex; align-items: center; gap: 4px; font-size: 11px; font-family: var(--font-body); color: var(--text-muted); white-space: nowrap; }
        .bank-row-actions { display: flex; gap: 4px; }
        .bank-icon-btn {
            width: 28px; height: 28px; border-radius: 6px; border: 1px solid rgba(38,40,42,.12); background: #fff;
            color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 12px;
        }
        .bank-icon-btn:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); }
        .bank-icon-btn.danger:hover { border-color: #c62828; color: #c62828; }
        .bank-col-label { font-size: 9.5px; text-transform: uppercase; letter-spacing: .04em; color: var(--text-muted); font-family: var(--font-body); text-align: center; }
        .font-preview-tag { font-size: 16px; padding: 4px 8px; border-radius: 6px; background: #faf9f6; border: 1px solid rgba(38,40,42,.08); }

        /* ---- Photo gallery (per client, read-only) ---- */
        .gallery-panel { margin-top: 16px; padding-top: 16px; border-top: 1px dashed rgba(38,40,42,.12); }
        .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 14px; }
        .gallery-item { display: flex; flex-direction: column; gap: 6px; }
        .gallery-frame {
            position: relative; width: 100%; background: #faf9f6; border: 1px solid var(--border-color);
            border-radius: 4px; box-shadow: 0 2px 8px rgba(38,40,42,.08); overflow: hidden;
        }
        .gallery-photo { position: absolute; object-fit: cover; }
        .gallery-caption { position: absolute; margin: 0; display: flex; align-items: center; justify-content: center; text-align: center; overflow: hidden; padding: 0 4px; font-size: .85rem; }
        .gallery-meta { font-family: var(--font-body); font-size: 10px; color: var(--text-muted); }
        .gallery-meta .dpi-great, .gallery-meta .dpi-good { color: #2e7d32; }
        .gallery-meta .dpi-low { color: #b26a00; }
        .gallery-meta .dpi-bad { color: #c62828; }

        #dash-toast {
            position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(80px);
            background: var(--text-main); color: #fff; padding: 11px 22px; border-radius: 50px;
            font-family: var(--font-body); font-size: 13px; opacity: 0; transition: transform .35s, opacity .35s;
            pointer-events: none; z-index: 999; white-space: nowrap;
        }
        #dash-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

        [hidden] { display: none !important; }
        #integration-token-form { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
        #integration-token-form .field-input { margin: 0; width: 260px; }
        #integration-token-list { margin: 20px 0; }
        .integration-token-row { display: flex; align-items: center; gap: 16px; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #ddd; }
        .integration-token-row small { display: block; color: var(--text-muted); }
        .integration-docs { margin: 24px 0; line-height: 1.7; }
        .integration-docs summary { cursor: pointer; font-weight: 700; }
        #integrations-panel pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #f5efe6; padding: 16px; border-radius: 8px; max-height: 400px; overflow-y: auto; margin: 12px 0; font-size: 12px; }
        #integration-secret { background: #f5efe6; padding: 16px; border-radius: 8px; }
        .ff-file { max-width: 100%; }
    </style>
</head>
<body>

    <div class="dash-wrap">
        <div class="dash-header">
            <div class="dash-logo">
                <img src="../logo-horizontal.svg" alt="Memoriarte" onerror="this.style.display='none'">
                <h1>Dashboard de Envios</h1>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="dash-btn dash-tab-btn active" id="btn-tab-clients"><i class="fa-solid fa-users"></i> Clientes e envios</button>
                <button class="dash-btn dash-tab-btn" id="btn-tab-formats"><i class="fa-solid fa-crop-simple"></i> Formatos</button>
                <button class="dash-btn dash-tab-btn" id="btn-tab-fonts"><i class="fa-solid fa-font"></i> Fontes</button>
                <button class="dash-btn dash-tab-btn" id="btn-tab-integrations"><i class="fa-solid fa-plug"></i> Integrações e logs</button>
                <button class="dash-btn" id="btn-toggle-new"><i class="fa-solid fa-plus"></i> Novo cliente</button>
            </div>
        </div>

        <div class="bank-panel" id="formats-panel" hidden>
            <h2>Formatos de impressão</h2>
            <p class="bank-hint">Tamanho do card, espessura da borda em cada lado (mm) e se sobra espaço para legenda. Usado tanto para o recorte da foto quanto para o cálculo de qualidade (DPI).</p>
            <div class="bank-list" id="formats-bank-list"></div>
            <button type="button" class="add-format-btn" id="btn-add-format-row"><i class="fa-solid fa-plus"></i> Novo formato</button>
        </div>

        <div class="bank-panel" id="integrations-panel" hidden>
            <h2>Integrações e logs</h2>
            <p class="bank-hint">Crie um token por integração. O segredo aparece apenas na criação; guarde-o no sistema que fará as chamadas. Revogar interrompe novos acessos com esse token.</p>
            <form id="integration-token-form">
                <label class="field-label" for="integration-token-name">Nome da integração</label>
                <input id="integration-token-name" class="field-input" required maxlength="100" placeholder="Ex.: Sistema de pedidos">
                <button class="dash-btn" type="submit">Criar token</button>
            </form>
            <div id="integration-secret" hidden><p>Copie e guarde este token. Ele não será exibido novamente.</p><input readonly aria-label="Novo token" id="integration-secret-value" class="field-input"><button class="dash-btn dash-btn-ghost" id="integration-copy">Copiar token</button></div>
            <div id="integration-token-list" aria-live="polite"></div>
            <details class="integration-docs"><summary>Como usar a API para criar um link de envio</summary>
                <p>Faça uma requisição <strong>POST</strong> para <code><?= h($baseUrl) ?>/api/criar/BASE64URL</code>. BASE64URL é o JSON abaixo codificado em UTF-8 e Base64URL, sem padding. O token deve ir no cabeçalho <code>Authorization: Bearer SEU_TOKEN</code>.</p>
                <pre>{"name":"Maria","order_id":"PED-123","order_source":"WhatsApp","formats":[{"format_template_id":1,"quantity":6}]}</pre>
                <p>Também é possível enviar esse JSON diretamente no corpo de <code>POST <?= h($baseUrl) ?>/api/criar</code>, com <code>Content-Type: application/json</code>. Os IDs dos formatos estão listados abaixo. A resposta 201 contém <code>client.id</code> e <code>client.link</code> (caminho relativo ao domínio).</p>
                <ul><?php foreach ($formatTemplates as $template): ?><li>ID <?= (int) $template['id'] ?> — <?= h($template['name']) ?></li><?php endforeach; ?></ul>
                <p>Erros: 400 para dados inválidos, 401 para token inválido/revogado e 405 para método diferente de POST. Cada chamada válida cria um novo cliente; evite reenviar o mesmo pedido. O acesso ao gerenciamento de tokens segue o acesso atual ao dashboard.</p>
            </details>
            <h2>Logs em texto</h2>
            <p class="bank-hint">Arquivos semanais em criador/logs, com data/hora de São Paulo, IP, evento e resultado. Tokens secretos e dados completos dos clientes não são registrados. A prévia mostra até os últimos 128 KB.</p>
            <label class="field-label" for="integration-log-files">Semana</label><select id="integration-log-files" class="field-input"></select>
            <button class="dash-btn dash-btn-ghost" id="integration-refresh-logs">Atualizar logs</button>
            <button class="dash-btn dash-btn-ghost" id="integration-download-log">Baixar TXT</button>
            <pre id="integration-log-content" aria-live="polite">Nenhum registro.</pre>
        </div>

        <div class="bank-panel" id="fonts-panel" hidden>
            <h2>Banco de fontes</h2>
            <p class="bank-hint">Cadastre o nome da fonte no Google Fonts (ex.: Dancing Script) ou envie um arquivo TTF, WOFF ou WOFF2 de até 5 MB. As fontes enviadas ficam disponíveis nas legendas e nas prévias.</p>
            <div class="bank-list" id="fonts-bank-list"></div>
            <button type="button" class="add-format-btn" id="btn-add-font-row"><i class="fa-solid fa-plus"></i> Nova fonte</button>
        </div>

        <div id="new-client-panel" hidden>
            <h2>Novo cliente</h2>
            <label class="field-label" for="input-client-name">Nome do cliente</label>
            <input class="field-input" id="input-client-name" type="text" placeholder="Ex: Maria Silva">

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                <div>
                    <label class="field-label" for="input-order-id">ID do pedido</label>
                    <input class="field-input" id="input-order-id" type="text" placeholder="Ex: 1234">
                </div>
                <div>
                    <label class="field-label" for="input-order-source">Origem do pedido</label>
                    <select class="field-input" id="input-order-source">
                        <option value="">Selecione…</option>
                        <?php foreach (ORDER_SOURCES as $src): ?>
                            <option value="<?= h($src) ?>"><?= h($src) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <label class="field-label">Formatos e quantidades</label>
            <div id="format-rows"></div>
            <button type="button" class="add-format-btn" id="btn-add-format"><i class="fa-solid fa-plus"></i> Adicionar formato</button>

            <div style="display:flex; gap:10px; justify-content:flex-end;">
                <button class="dash-btn dash-btn-ghost" id="btn-cancel-new">Cancelar</button>
                <button class="dash-btn" id="btn-save-new"><i class="fa-solid fa-link"></i> Criar e gerar link</button>
            </div>
        </div>

        <div id="clients-panel">
        <div id="clients-list">
            <?php if (!$clients): ?>
                <div class="empty-state">
                    <i class="fa-regular fa-folder-open" style="font-size:32px;color:var(--accent-caramel);opacity:.6;"></i>
                    <p style="margin-top:10px;">Nenhum cliente cadastrado ainda.</p>
                </div>
            <?php else: foreach ($clients as $c): ?>
                <div class="client-card" data-id="<?= (int) $c['id'] ?>">
                    <div class="client-card-top">
                        <div>
                            <div class="client-name"><?= h($c['name']) ?></div>
                            <div class="client-date">
                                Criado em <?= h(date('d/m/Y H:i', strtotime($c['created_at']))) ?>
                                <?php if ($c['order_id']): ?> · Pedido #<?= h($c['order_id']) ?><?php endif; ?>
                                <?php if ($c['order_source']): ?> · <?= h($c['order_source']) ?><?php endif; ?>
                            </div>
                        </div>
                        <div class="client-progress<?= $c['uploaded'] >= $c['required'] && $c['required'] > 0 ? ' complete' : '' ?>">
                            <?= (int) $c['uploaded'] ?> / <?= (int) $c['required'] ?> fotos
                        </div>
                    </div>

                    <div class="client-link-row">
                        <input type="text" readonly value="<?= h($c['link']) ?>">
                        <button class="dash-btn dash-btn-ghost dash-btn-sm" data-copy="<?= h($c['link']) ?>"><i class="fa-regular fa-copy"></i> Copiar</button>
                        <a class="dash-btn dash-btn-ghost dash-btn-sm" href="<?= h($c['link']) ?>" target="_blank"><i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir</a>
                    </div>

                    <div class="format-chips">
                        <?php foreach ($c['formats'] as $f): ?>
                            <span class="format-chip<?= $f['uploaded_count'] >= $f['quantity'] ? ' complete' : '' ?>">
                                <?= h($f['label']) ?> · <?= (int) $f['uploaded_count'] ?>/<?= (int) $f['quantity'] ?>
                            </span>
                        <?php endforeach; ?>
                    </div>

                    <div class="client-actions">
                        <button class="dash-btn dash-btn-ghost dash-btn-sm" data-toggle-gallery="<?= h($c['token']) ?>"><i class="fa-regular fa-images"></i> Ver fotos</button>
                        <?php if ($c['uploaded'] > 0): ?>
                            <a class="dash-btn dash-btn-ghost dash-btn-sm" href="../api/download.php?client_id=<?= (int) $c['id'] ?>"><i class="fa-solid fa-download"></i> Baixar fotos</a>
                            <button class="dash-btn dash-btn-ghost dash-btn-sm" data-reset="<?= (int) $c['id'] ?>" title="Baixa as fotos atuais, apaga do sistema e reabre o link para o cliente enviar de novo"><i class="fa-solid fa-rotate-left"></i> Resetar envio</button>
                        <?php endif; ?>
                        <button class="dash-btn dash-btn-danger dash-btn-sm" data-delete="<?= (int) $c['id'] ?>"><i class="fa-solid fa-trash"></i> Excluir</button>
                    </div>
                    <div class="gallery-panel" data-gallery="<?= h($c['token']) ?>" hidden></div>
                </div>
            <?php endforeach; endif; ?>
        </div>
        </div>
    </div>

    <div id="dash-toast"></div>

    <script>
        window.__DASH_BOOTSTRAP__ = {
            formatTemplates: <?php echo json_encode($formatTemplates, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>,
            integrationCsrf: <?= json_encode($integrationCsrf) ?>,
            fonts: <?php echo json_encode($fonts, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>
        };
    </script>
    <script src="../<?php echo h(asset_v('assets/dashboard.js')); ?>"></script>
</body>
</html>
