<?php

declare(strict_types=1);

require_once __DIR__ . '/includes/functions.php';

$pdo = criador_db();
$token = trim((string) ($_GET['token'] ?? ''));

// The pretty URL /criador/enviar-fotos/{token} is rewritten server-side to
// this script, but the browser's address bar (and therefore every relative
// URL on the page) still resolves against ".../enviar-fotos/{token}/", not
// ".../criador/" — so every asset/API reference here must be absolute.
$baseUrl = criador_base_url();

$client = null;
if ($token !== '') {
    $stmt = $pdo->prepare('SELECT * FROM clients WHERE token = ?');
    $stmt->execute([$token]);
    $client = $stmt->fetch() ?: null;
}

if (!$client) {
    http_response_code(404);
    ?>
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Link inválido — Memoriarte</title>
        <link rel="icon" type="image/svg+xml" href="<?php echo h($baseUrl); ?>/favicon.svg">
        <link rel="stylesheet" href="<?php echo h($baseUrl); ?>/assets/fontawesome/css/all.min.css">
        <link rel="stylesheet" href="<?php echo h($baseUrl); ?>/styles.css">
        <style>
            body { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fdfcfb; text-align: center; padding: 24px; }
            .box i { font-size: 40px; color: var(--accent-caramel); margin-bottom: 14px; }
            .box h1 { font-family: var(--font-heading); font-size: 22px; margin-bottom: 8px; }
            .box p { font-family: var(--font-body); color: var(--text-muted); font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="box">
            <i class="fa-regular fa-image"></i>
            <h1>Link inválido ou expirado</h1>
            <p>Confira o link recebido, ou fale com quem te enviou para gerar um novo.</p>
        </div>
    </body>
    </html>
    <?php
    exit;
}

$formats = [];
$stmt = $pdo->prepare(
    'SELECT cf.id, cf.quantity, ft.name AS label, ft.has_caption,
            ft.card_width_mm, ft.card_height_mm, ft.border_top_mm, ft.border_right_mm,
            ft.border_bottom_mm, ft.border_left_mm
     FROM client_formats cf
     JOIN format_templates ft ON ft.id = cf.format_template_id
     WHERE cf.client_id = ? ORDER BY cf.sort_order ASC, cf.id ASC'
);
$stmt->execute([$client['id']]);
foreach ($stmt->fetchAll() as $f) {
    $formats[] = [
        'id' => (int) $f['id'],
        'label' => $f['label'],
        'quantity' => (int) $f['quantity'],
        'showCaption' => (bool) $f['has_caption'],
        'cardWidthMm' => (float) $f['card_width_mm'],
        'cardHeightMm' => (float) $f['card_height_mm'],
        'borderTopMm' => (float) $f['border_top_mm'],
        'borderRightMm' => (float) $f['border_right_mm'],
        'borderBottomMm' => (float) $f['border_bottom_mm'],
        'borderLeftMm' => (float) $f['border_left_mm'],
    ];
}

$photosRaw = fetch_client_photos($pdo, (int) $client['id'], $token);
$photos = array_map(static function ($p) {
    return [
        'id' => (int) $p['id'],
        'format_id' => (int) $p['format_id'],
        'url' => $p['url'],
        'caption' => $p['caption'],
        'font_id' => $p['font_id'] !== null ? (int) $p['font_id'] : null,
        'font_family' => $p['font_family'],
        'color' => $p['caption_color'],
        'align' => $p['align'],
        'width_px' => (int) $p['width_px'],
        'height_px' => (int) $p['height_px'],
        'dpi' => $p['dpi'],
        'quality_label' => $p['quality_label'],
    ];
}, $photosRaw);

$fonts = get_fonts($pdo);
$fontsForJs = array_map(static function ($f) {
    return ['id' => (int) $f['id'], 'name' => $f['name'], 'font_family' => $f['font_family']];
}, $fonts);

$bootstrap = [
    'token' => $token,
    'baseUrl' => $baseUrl,
    'client' => ['id' => (int) $client['id'], 'name' => $client['name']],
    'formats' => $formats,
    'photos' => $photos,
    'fonts' => $fontsForJs,
    'defaultColor' => DEFAULT_CAPTION_COLOR,
];
$googleFontsUrl = google_fonts_css_url($fonts);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Envio de Fotos — Memoriarte</title>
    <meta name="robots" content="noindex, nofollow">
    <link rel="icon" type="image/svg+xml" href="<?php echo h($baseUrl); ?>/favicon.svg">
    <link rel="stylesheet" href="<?php echo h($baseUrl); ?>/assets/fontawesome/css/all.min.css">
    <link rel="stylesheet" href="<?php echo h($baseUrl); ?>/styles.css">
    <?php if ($googleFontsUrl): ?>
    <link rel="stylesheet" href="<?php echo h($googleFontsUrl); ?>">
    <?php endif; ?>
    <style>
        * , *::before, *::after { box-sizing: border-box; }
        body { background: #fdfbf8; min-height: 100vh; padding: 28px 16px 60px; }

        .ef-wrap { max-width: 720px; margin: 0 auto; }

        .ef-header { text-align: center; margin-bottom: 22px; }
        .ef-logo { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 14px; }
        .ef-logo img { height: 26px; }
        .ef-header h1 { font-family: var(--font-heading); font-size: 24px; color: var(--text-main); margin-bottom: 4px; }
        .ef-header p { font-family: var(--font-body); font-size: 14px; color: var(--text-muted); }

        .ef-steps { display: flex; justify-content: center; gap: 8px; margin: 18px 0 26px; flex-wrap: wrap; }
        .ef-step-pill {
            font-family: var(--font-body); font-size: 11.5px; font-weight: 600;
            padding: 6px 14px; border-radius: 50px; border: 1.5px solid rgba(38,40,42,.14);
            color: var(--text-muted); background: #fff;
        }
        .ef-step-pill.done { border-color: var(--accent-caramel); background: rgba(201,124,84,.1); color: var(--accent-caramel); }
        .ef-step-pill.current { border-color: var(--accent-caramel); background: var(--accent-caramel); color: #fff; }

        .ef-group-head { text-align: center; margin-bottom: 22px; }
        .ef-group-head h2 { font-family: var(--font-heading); font-size: 20px; color: var(--text-main); margin-bottom: 6px; }
        .ef-group-head p { font-family: var(--font-body); font-size: 13.5px; color: var(--text-muted); }
        .ef-progress-count { font-weight: 700; color: var(--accent-caramel); }

        .ef-grid {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 18px; margin-bottom: 28px;
        }
        .ef-slot { display: flex; flex-direction: column; gap: 8px; }
        .ef-slot-frame {
            position: relative; width: 100%; background: #faf9f6;
            border: 1px solid var(--border-color); border-radius: 4px;
            box-shadow: 0 4px 16px rgba(38,40,42,.1);
            overflow: hidden;
        }
        /* Single multi-file upload zone for the whole group (not one box
           per slot) — stays visible while any slots remain, disappears once
           the format's quantity is reached. */
        .ef-upload-zone {
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            gap: 6px; padding: 22px 16px; margin-bottom: 20px;
            border: 2px dashed rgba(201,124,84,.4); border-radius: 10px;
            background: rgba(201,124,84,.03); cursor: pointer; transition: var(--transition-fast);
        }
        .ef-upload-zone:hover, .ef-upload-zone.dragover { background: rgba(201,124,84,.07); border-color: var(--accent-caramel); }
        .ef-upload-zone i { font-size: 24px; color: var(--accent-caramel); opacity: .75; }
        .ef-upload-zone-title { font-family: var(--font-body); font-size: 13px; font-weight: 600; color: var(--text-main); }
        .ef-upload-zone-hint { font-family: var(--font-body); font-size: 11px; color: var(--text-muted); }

        .ef-slot-photo { position: absolute; }
        .ef-slot-caption {
            font-family: 'Caveat', cursive; font-weight: 700; text-align: center;
            font-size: 1rem; color: #2d3230;
        }

        .ef-slot-actions {
            position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; z-index: 3;
        }
        .ef-slot-btn {
            width: 24px; height: 24px; border-radius: 50%; border: none; cursor: pointer;
            background: rgba(20,20,20,.55); color: #fff; font-size: 11px;
            display: flex; align-items: center; justify-content: center;
        }
        .ef-slot-btn:hover { background: rgba(20,20,20,.8); }

        .ef-quality {
            font-family: var(--font-body); font-size: 10.5px; font-weight: 600;
            display: flex; align-items: center; gap: 4px; padding: 3px 0;
        }
        .ef-quality-dpi { color: var(--text-muted); font-weight: 500; }
        .ef-quality-hint { font-size: 10px; color: var(--text-muted); font-weight: 400; line-height: 1.35; }

        .ef-caption-input {
            width: 100%; font-family: var(--font-body); font-size: 11.5px;
            border: 1px solid rgba(38,40,42,.14); border-radius: 6px; padding: 6px 8px;
            outline: none;
        }
        .ef-caption-input:focus { border-color: var(--accent-caramel); }

        .ef-caption-controls { display: flex; gap: 6px; align-items: center; }
        .ef-font-select {
            flex: 1; font-family: var(--font-body); font-size: 11px;
            border: 1px solid rgba(38,40,42,.14); border-radius: 6px; padding: 5px 6px;
            outline: none; background: #fff; color: var(--text-main);
        }
        .ef-font-select:focus { border-color: var(--accent-caramel); }
        .ef-color-input {
            width: 28px; height: 28px; padding: 0; border: 1px solid rgba(38,40,42,.14);
            border-radius: 6px; cursor: pointer; background: none; flex-shrink: 0;
        }

        .ef-nav { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; }
        .ef-btn {
            font-family: var(--font-body); font-weight: 700; font-size: 14px;
            padding: 13px 26px; border-radius: 50px; border: none; cursor: pointer;
            transition: var(--transition-fast);
        }
        .ef-btn-primary { background: var(--accent-caramel); color: #fff; box-shadow: 0 4px 16px rgba(201,124,84,.3); margin-left: auto; }
        .ef-btn-primary:hover { background: var(--accent-hover); }
        .ef-btn-primary:disabled { background: rgba(38,40,42,.15); color: rgba(38,40,42,.4); cursor: not-allowed; box-shadow: none; }
        .ef-btn-ghost { background: transparent; border: 1.5px solid rgba(38,40,42,.16); color: var(--text-main); }
        .ef-btn-ghost:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); }

        .ef-done { text-align: center; padding: 60px 20px; }
        .ef-done i { font-size: 46px; color: var(--accent-caramel); margin-bottom: 16px; }
        .ef-done h2 { font-family: var(--font-heading); font-size: 24px; margin-bottom: 8px; }
        .ef-done p { font-family: var(--font-body); color: var(--text-muted); font-size: 14px; }

        .ef-toast {
            position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(80px);
            background: var(--text-main); color: #fff; padding: 11px 22px; border-radius: 50px;
            font-family: var(--font-body); font-size: 13px; opacity: 0; transition: transform .35s, opacity .35s;
            pointer-events: none; z-index: 999; white-space: nowrap;
        }
        .ef-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

        [hidden] { display: none !important; }
    </style>
</head>
<body>

    <div class="ef-wrap">
        <div class="ef-header">
            <div class="ef-logo">
                <img src="<?php echo h($baseUrl); ?>/logo-horizontal.svg" alt="Memoriarte" onerror="this.style.display='none'">
            </div>
            <h1>Envio de fotos</h1>
            <p id="ef-client-name"></p>
        </div>

        <div class="ef-steps" id="ef-steps"></div>

        <div id="ef-active-group"></div>

        <div class="ef-nav" id="ef-nav"></div>

        <div class="ef-done" id="ef-done" hidden>
            <i class="fa-solid fa-circle-check"></i>
            <h2>Tudo enviado!</h2>
            <p>Recebemos todas as suas fotos. Obrigada 💛</p>
        </div>
    </div>

    <div class="ef-toast" id="ef-toast"></div>

    <script>window.__EF_BOOTSTRAP__ = <?php echo json_encode($bootstrap, JSON_UNESCAPED_UNICODE); ?>;</script>
    <script src="<?php echo h($baseUrl); ?>/assets/enviar-fotos.js"></script>
</body>
</html>
