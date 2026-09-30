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
$totalPhotos = array_sum(array_column($formats, 'quantity'));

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
    'totalPhotos' => $totalPhotos,
    'photos' => $photos,
    'fonts' => $fontsForJs,
    'defaultColor' => DEFAULT_CAPTION_COLOR,
];
$googleFontsUrl = google_fonts_css_url($fonts);

$whatsappHref = null;
if (SUPPORT_WHATSAPP_NUMBER !== '') {
    $orderRef = $client['order_id'] !== null && $client['order_id'] !== '' ? $client['order_id'] : ('#' . $client['id']);
    $message = "Olá! Preciso de ajuda com o envio das minhas fotos — pedido {$orderRef} ({$client['name']}).";
    $whatsappHref = 'https://wa.me/' . SUPPORT_WHATSAPP_NUMBER . '?text=' . rawurlencode($message);
}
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
    <style><?= local_fonts_css($fonts) ?></style>
    <style>
        * , *::before, *::after { box-sizing: border-box; }
        body { min-height: 100vh; overflow-x: hidden; }

        /* ---- Stage: same full-viewport animated background as criar.html ---- */
        #ef-stage {
            position: fixed; inset: 0; z-index: 0;
            background-image:
                radial-gradient(circle at 60% 40%, rgba(254,253,250,.40) 0%, rgba(250,246,238,.35) 35%, rgba(240,230,222,.3) 70%, rgba(229,212,226,.3) 100%),
                url('<?php echo h($baseUrl); ?>/assets/bg_flowerish.png');
            background-size: cover, cover; background-position: center, center; background-repeat: no-repeat, no-repeat;
            overflow: hidden;
        }
        #ef-bokeh-wrapper { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 1; }
        #ef-bokeh-wrapper .bokeh-orb { pointer-events: none; }
        #ef-particles { position: absolute; inset: 0; z-index: 2; pointer-events: none; }

        /* ---- Centered "glass" card sitting on the stage ---- */
        #ef-page {
            position: relative; z-index: 3; min-height: 100vh;
            display: flex; align-items: center; justify-content: center;
            padding: 32px 16px 90px;
        }
        .ef-card {
            width: 100%; max-width: 640px;
            background: rgba(253,252,251,.92); backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
            border: 1px solid rgba(38,40,42,.08); border-radius: 22px;
            box-shadow: 0 20px 60px rgba(38,40,42,.16);
            padding: 28px 26px 26px;
            transition: height .35s cubic-bezier(.22,1,.36,1);
        }

        /* Screen transitions: re-triggered (class removed + reflow + added
           back) by JS on every showScreen() call, so switching steps always
           feels like a soft fade/slide instead of an abrupt content swap. */
        @keyframes efFadeSlideIn {
            from { opacity: 0; transform: translateY(14px); }
            to   { opacity: 1; transform: translateY(0); }
        }
        .ef-card.ef-anim-in { animation: efFadeSlideIn .45s cubic-bezier(.22,1,.36,1); }

        @keyframes efFadeIn {
            from { opacity: 0; transform: scale(.96); }
            to   { opacity: 1; transform: scale(1); }
        }
        .ef-slot { animation: efFadeIn .35s cubic-bezier(.22,1,.36,1) both; animation-delay: calc(var(--i, 0) * 70ms); }

        .ef-header { text-align: center; margin-bottom: 20px; }
        .ef-logo { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 12px; }
        .ef-logo img { height: 24px; }
        .ef-header h1 { font-family: var(--font-heading); font-size: 21px; color: var(--text-main); margin-bottom: 2px; }
        .ef-header p { font-family: var(--font-body); font-size: 13px; color: var(--text-muted); }

        /* Step progress dots — same visual language as criar.html's .sim-step-dots */
        .ef-step-dots { display: flex; align-items: center; gap: 6px; margin-top: 14px; }
        .ef-step-dot { height: 6px; flex: 1; border-radius: 4px; background: rgba(38,40,42,.12); transition: background .3s; }
        .ef-step-dot.done { background: var(--accent-caramel); }
        .ef-step-dot.current { background: var(--accent-caramel); opacity: .55; }

        /* ---- Welcome / explain screens ---- */
        .ef-intro-screen { text-align: center; padding: 12px 4px 4px; }
        .ef-intro-icon {
            width: 64px; height: 64px; margin: 0 auto 16px; border-radius: 50%;
            background: rgba(201,124,84,.1); display: flex; align-items: center; justify-content: center;
            font-size: 26px; color: var(--accent-caramel);
        }
        .ef-intro-screen h2 { font-family: var(--font-heading); font-size: 21px; color: var(--text-main); margin-bottom: 8px; }
        .ef-intro-screen p { font-family: var(--font-body); font-size: 14px; color: var(--text-muted); line-height: 1.55; max-width: 420px; margin: 0 auto; }
        .ef-intro-formats { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 18px 0 4px; }
        .ef-intro-format-chip {
            font-family: var(--font-body); font-size: 12px; font-weight: 600; padding: 6px 14px;
            border-radius: 50px; background: #fff; border: 1px solid rgba(38,40,42,.1); color: var(--text-main);
        }
        .ef-reassure-note {
            display: flex; gap: 12px; text-align: left; align-items: flex-start;
            background: rgba(201,124,84,.06); border: 1px solid rgba(201,124,84,.18); border-radius: 14px;
            padding: 14px 16px; margin: 20px 0 4px;
        }
        .ef-reassure-note i { color: var(--accent-caramel); font-size: 18px; margin-top: 2px; flex-shrink: 0; }
        .ef-reassure-note p { font-family: var(--font-body); font-size: 12.5px; color: var(--text-main); line-height: 1.5; max-width: none; margin: 0; text-align: left; }
        .ef-btn-wide { width: 100%; margin-top: 22px; justify-content: center; }

        .ef-group-head { text-align: center; margin-bottom: 20px; }
        .ef-group-head h2 { font-family: var(--font-heading); font-size: 19px; color: var(--text-main); margin-bottom: 6px; }
        .ef-group-head p { font-family: var(--font-body); font-size: 13.5px; color: var(--text-muted); }
        .ef-progress-count { font-weight: 700; color: var(--accent-caramel); }

        .ef-grid {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 18px; margin-bottom: 24px;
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

        /* Mudar foto / Excluir foto — below the alignment grid, icon + text
           so they're unambiguous (not just a floating icon on the photo). */
        .ef-slot-buttons { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
        .ef-slot-action-btn {
            flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px;
            padding: 10px 8px; min-height: 44px; border-radius: 7px; border: 1px solid rgba(38,40,42,.14);
            background: #fff; cursor: pointer; font-family: var(--font-body); font-size: 12px; font-weight: 600;
            color: var(--text-main); transition: var(--transition-fast);
        }
        .ef-slot-action-btn:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); background: rgba(201,124,84,.05); }
        .ef-slot-action-btn.danger:hover { border-color: #c62828; color: #c62828; background: rgba(198,40,40,.05); }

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

        /* Compact alignment picker (object-position within the crop) */
        .ef-align-label { font-family: var(--font-body); font-size: 10px; color: var(--text-muted); margin-top: 2px; }
        .ef-align-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; width: 52px; }
        .ef-align-btn {
            width: 16px; height: 16px; border: 1px solid rgba(38,40,42,.16); border-radius: 3px;
            background: #fff; cursor: pointer; padding: 0; display: flex; align-items: center; justify-content: center;
        }
        .ef-align-btn:hover { border-color: var(--accent-caramel); }
        .ef-align-btn.active { background: var(--accent-caramel); border-color: var(--accent-caramel); }
        .ef-align-btn .dot { width: 3px; height: 3px; border-radius: 50%; background: rgba(38,40,42,.4); }
        .ef-align-btn.active .dot { background: #fff; }

        .ef-nav { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; }
        .ef-btn {
            font-family: var(--font-body); font-weight: 700; font-size: 14px;
            padding: 13px 26px; border-radius: 50px; border: none; cursor: pointer;
            transition: var(--transition-fast); display: inline-flex; align-items: center; gap: 8px;
        }
        .ef-btn-primary { background: var(--accent-caramel); color: #fff; box-shadow: 0 4px 16px rgba(201,124,84,.3); margin-left: auto; }
        .ef-btn-primary:hover { background: var(--accent-hover); }
        .ef-btn-primary:disabled { background: rgba(38,40,42,.15); color: rgba(38,40,42,.4); cursor: not-allowed; box-shadow: none; }
        .ef-btn-ghost { background: transparent; border: 1.5px solid rgba(38,40,42,.16); color: var(--text-main); }
        .ef-btn-ghost:hover { border-color: var(--accent-caramel); color: var(--accent-caramel); }

        .ef-done { text-align: center; padding: 40px 12px 12px; }
        .ef-done i { font-size: 46px; color: var(--accent-caramel); margin-bottom: 16px; }
        .ef-done h2 { font-family: var(--font-heading); font-size: 23px; margin-bottom: 8px; }
        .ef-done p { font-family: var(--font-body); color: var(--text-muted); font-size: 14px; line-height: 1.55; max-width: 380px; margin: 0 auto; }

        .ef-toast {
            position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(80px);
            background: var(--text-main); color: #fff; padding: 11px 22px; border-radius: 50px;
            font-family: var(--font-body); font-size: 13px; opacity: 0; transition: transform .35s, opacity .35s;
            pointer-events: none; z-index: 999; white-space: nowrap;
        }
        .ef-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

        /* ---- Floating WhatsApp support button ---- */
        .ef-fab {
            position: fixed; right: 20px; bottom: 20px; z-index: 998;
            width: 54px; height: 54px; border-radius: 50%; background: #25D366; color: #fff;
            display: flex; align-items: center; justify-content: center; font-size: 26px;
            box-shadow: 0 6px 20px rgba(37,211,102,.45); transition: transform .2s;
        }
        .ef-fab:hover { transform: scale(1.07); }

        [hidden] { display: none !important; }

        @media (max-width: 480px) {
            .ef-card { padding: 22px 18px 20px; border-radius: 18px; }
            .ef-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 14px; }
        }
        .ef-slot { animation: efFadeSlideIn .35s ease both; animation-delay: calc(var(--i, 0) * 35ms); }
        .ef-slot-photo { transition: object-position .3s ease; }
        .ef-slot-action-btn:active, .ef-btn:active { transform: scale(.98); }
        button:focus-visible { outline: 3px solid var(--accent-caramel); outline-offset: 3px; }
        @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
        }
    </style>
</head>
<body>

    <div id="ef-stage">
        <div id="ef-bokeh-wrapper">
            <div class="bokeh-orb orb-1"></div>
            <div class="bokeh-orb orb-2"></div>
            <div class="bokeh-orb orb-3"></div>
            <div class="bokeh-orb orb-4"></div>
        </div>
        <div id="ef-particles"></div>
    </div>

    <div id="ef-page">
        <div class="ef-card">
            <div class="ef-header">
                <div class="ef-logo">
                    <img src="<?php echo h($baseUrl); ?>/logo-horizontal.svg" alt="Memoriarte" onerror="this.style.display='none'">
                </div>
                <h1>Envio de fotos</h1>
                <p id="ef-step-subtitle"></p>
                <div class="ef-step-dots" id="ef-step-dots"></div>
            </div>

            <!-- Screen: welcome -->
            <div class="ef-intro-screen" id="ef-screen-welcome" hidden>
                <div class="ef-intro-icon"><i class="fa-regular fa-heart"></i></div>
                <h2 id="ef-welcome-heading"></h2>
                <p id="ef-welcome-text"></p>
                <div class="ef-intro-formats" id="ef-welcome-formats"></div>
                <button type="button" class="ef-btn ef-btn-primary ef-btn-wide" id="ef-btn-start">
                    Iniciar <i class="fa-solid fa-arrow-right"></i>
                </button>
            </div>

            <!-- Screen: upload groups (JS renders both the "upload" and
                 "edit" sub-screen per format group into these same containers) -->
            <div id="ef-screen-groups" hidden>
                <div id="ef-active-group"></div>
                <div class="ef-nav" id="ef-nav"></div>
            </div>

            <!-- Screen: done -->
            <div class="ef-done" id="ef-done" hidden>
                <i class="fa-solid fa-circle-check"></i>
                <h2>Tudo enviado! 💛</h2>
                <p>Recebemos todas as suas fotos com sucesso. Nossa equipe já vai começar a preparar tudo com carinho — muito obrigada pela confiança!</p>
            </div>
        </div>
    </div>

    <?php if ($whatsappHref): ?>
    <a href="<?php echo h($whatsappHref); ?>" target="_blank" rel="noopener" class="ef-fab" title="Falar no WhatsApp">
        <i class="fa-brands fa-whatsapp"></i>
    </a>
    <?php endif; ?>

    <div class="ef-toast" id="ef-toast"></div>

    <script src="https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js"></script>
    <script>window.__EF_BOOTSTRAP__ = <?php echo json_encode($bootstrap, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>;</script>
    <script src="<?php echo h($baseUrl); ?>/<?php echo h(asset_v('assets/enviar-fotos.js')); ?>"></script>
</body>
</html>
