<?php
/**
 * functions.php — token generation, print-quality (DPI) estimation, and
 * small shared helpers used by the dashboard, the upload page, and the API.
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';

/**
 * Cache-busting query string for a /criador asset (?v=<mtime>), so a
 * browser that cached an old copy of e.g. enviar-fotos.js under an
 * unchanged URL is forced to fetch the new one instead of running stale
 * JS against the current HTML (mismatched element ids -> null-reference
 * crashes that only show up for returning visitors, never in fresh testing).
 * $relativePath is relative to CRIADOR_ROOT, e.g. "assets/enviar-fotos.js".
 */
function asset_v(string $relativePath): string
{
    $full = CRIADOR_ROOT . '/' . ltrim($relativePath, '/');
    $mtime = @filemtime($full);
    return $relativePath . ($mtime ? '?v=' . $mtime : '');
}

// ---------------------------------------------------------------------
// Tokens (client upload links, e.g. /criador/enviar-fotos/32a0f2b1)
// ---------------------------------------------------------------------

function generate_unique_token(PDO $pdo): string
{
    do {
        // 8 hex chars from md5 of random bytes — short, URL-safe, and per
        // the user's own suggestion ("pode ser em md5 ou crc32").
        $token = substr(md5(random_bytes(16)), 0, 8);
        $stmt = $pdo->prepare('SELECT 1 FROM clients WHERE token = ?');
        $stmt->execute([$token]);
    } while ($stmt->fetchColumn() !== false);

    return $token;
}

// ---------------------------------------------------------------------
// Print quality (DPI), explained for laypeople
// ---------------------------------------------------------------------

const MM_PER_INCH = 25.4;

/**
 * Effective print DPI for a photo covering (object-fit: cover) the visible
 * photo area of a given format template — i.e. the card's physical size
 * minus its own border. For a cover-crop, the achieved resolution is
 * limited by whichever image dimension needs the *least* upscaling to
 * fully cover the target box: dpi = min(pxW / boxWidthIn, pxH / boxHeightIn).
 * $template is a format_templates DB row (card_width_mm, border_*_mm, ...).
 */
function calc_effective_dpi(int $pxWidth, int $pxHeight, array $template): float
{
    $innerWidthMm  = $template['card_width_mm'] - $template['border_left_mm'] - $template['border_right_mm'];
    $innerHeightMm = $template['card_height_mm'] - $template['border_top_mm'] - $template['border_bottom_mm'];
    $innerWidthIn  = max($innerWidthMm, 1) / MM_PER_INCH;
    $innerHeightIn = max($innerHeightMm, 1) / MM_PER_INCH;

    return min($pxWidth / $innerWidthIn, $pxHeight / $innerHeightIn);
}

/**
 * Turns a raw DPI number into something a non-technical client can read at
 * a glance: a short label + emoji + one-line explanation, only spelling out
 * the "why" when quality is actually a concern.
 */
function quality_from_dpi(float $dpi): array
{
    if ($dpi >= 250) {
        return ['tier' => 'great', 'emoji' => '🟢', 'label' => 'Ótima qualidade', 'hint' => ''];
    }
    if ($dpi >= 150) {
        return ['tier' => 'good', 'emoji' => '🟢', 'label' => 'Boa qualidade', 'hint' => ''];
    }
    if ($dpi >= 100) {
        return [
            'tier' => 'low',
            'emoji' => '🟡',
            'label' => 'Qualidade baixa',
            'hint' => 'Pode sair um pouco pixelada na impressão neste tamanho.',
        ];
    }
    return [
        'tier' => 'bad',
        'emoji' => '🔴',
        'label' => 'Qualidade muito baixa',
        'hint' => 'Essa foto tende a sair borrada/pixelada impressa neste tamanho. Se possível, envie uma versão maior.',
    ];
}

// ---------------------------------------------------------------------
// Format templates & fonts (the two admin-managed banks)
// ---------------------------------------------------------------------

function get_format_templates(PDO $pdo): array
{
    return $pdo->query('SELECT * FROM format_templates ORDER BY sort_order ASC, id ASC')->fetchAll();
}

function get_format_template(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM format_templates WHERE id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

function get_fonts(PDO $pdo): array
{
    return $pdo->query('SELECT * FROM fonts ORDER BY sort_order ASC, id ASC')->fetchAll();
}

function get_font(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM fonts WHERE id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

/**
 * One combined Google Fonts CSS URL for every font in the bank, so pages
 * that need to render captions (upload wizard, dashboard photo viewer)
 * only make a single request instead of one per font.
 */
function google_fonts_css_url(array $fonts): ?string
{
    $families = array_filter(array_column($fonts, 'google_query'));
    if (!$families) {
        return null;
    }
    $query = implode('&', array_map(static fn ($f) => 'family=' . $f, $families));
    return 'https://fonts.googleapis.com/css2?' . $query . '&display=swap';
}

/**
 * Photos for a client, enriched with everything a viewer (upload wizard or
 * the dashboard's read-only gallery) needs to render them: absolute URL,
 * the format's own geometry/caption flag, and the chosen font's CSS family.
 */
function fetch_client_photos(PDO $pdo, int $clientId, string $token): array
{
    $stmt = $pdo->prepare(
        'SELECT p.*, cf.format_template_id, ft.name AS format_label, ft.has_caption,
                ft.card_width_mm, ft.card_height_mm, ft.border_top_mm, ft.border_right_mm,
                ft.border_bottom_mm, ft.border_left_mm, fo.name AS font_name, fo.font_family
         FROM photos p
         JOIN client_formats cf ON cf.id = p.format_id
         JOIN format_templates ft ON ft.id = cf.format_template_id
         LEFT JOIN fonts fo ON fo.id = p.font_id
         WHERE p.client_id = ? ORDER BY p.id ASC'
    );
    $stmt->execute([$clientId]);
    $photos = $stmt->fetchAll();

    $baseUrl = criador_base_url();
    foreach ($photos as &$p) {
        $p['url'] = $baseUrl . '/uploads/' . $token . '/' . $p['filename'];
        $p['has_caption'] = (bool) $p['has_caption'];
        $p['dpi'] = $p['dpi'] !== null ? round((float) $p['dpi']) : null;
    }
    unset($p);

    return $photos;
}

// ---------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------

function h(?string $value): string
{
    return htmlspecialchars($value ?? '', ENT_QUOTES, 'UTF-8');
}

function json_response($data, int $status = 200): void
{
    if (isset($GLOBALS['integration_request']) && function_exists('integration_log')) {
        $context = $GLOBALS['integration_request'];
        $context['status'] = $status;
        if (isset($data['client']['id'])) $context['client_id'] = $data['client']['id'];
        if (isset($data['error'])) $context['error'] = $data['error'];
        integration_log($status < 400 ? 'client.created' : 'request.failed', $context);
    }
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function json_error(string $message, int $status = 400): void
{
    json_response(['error' => $message], $status);
}

/**
 * Random, collision-safe filename for an uploaded photo — keeps the
 * original extension (validated against an allowlist by the caller) but
 * never trusts the client-supplied name itself.
 */
function random_upload_filename(string $extension): string
{
    return bin2hex(random_bytes(16)) . '.' . $extension;
}

function client_upload_dir(string $token): string
{
    $dir = CRIADOR_UPLOADS_DIR . '/' . $token;
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    return $dir;
}

/** Only generated filenames/families are interpolated in uploaded font CSS. */
function local_fonts_css(array $fonts): string
{
    $css = '';
    foreach ($fonts as $font) {
        $file = $font['file_name'] ?? '';
        if (!preg_match('/^[a-f0-9]{32}\.(ttf|woff|woff2)$/', $file)) continue;
        $family = 'Uploaded_' . pathinfo($file, PATHINFO_FILENAME);
        $url = criador_base_url() . '/uploads/fonts/' . $file;
        $css .= "@font-face{font-family:'$family';src:url('$url');font-display:swap;}\n";
    }
    return $css;
}
