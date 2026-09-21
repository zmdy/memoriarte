<?php
/**
 * functions.php — token generation, print-quality (DPI) estimation, and
 * small shared helpers used by the dashboard, the upload page, and the API.
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';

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
 * photo area of a given format — i.e. the card's physical size minus its
 * own border. For a cover-crop, the achieved resolution is limited by
 * whichever image dimension needs the *least* upscaling to fully cover the
 * target box: dpi = min(pxW / boxWidthIn, pxH / boxHeightIn).
 */
function calc_effective_dpi(int $pxWidth, int $pxHeight, array $preset): float
{
    $innerWidthMm  = $preset['cardWidthMm'] - $preset['borderLeftMm'] - $preset['borderRightMm'];
    $innerHeightMm = $preset['cardHeightMm'] - $preset['borderTopMm'] - $preset['borderBottomMm'];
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
// Misc
// ---------------------------------------------------------------------

function h(?string $value): string
{
    return htmlspecialchars($value ?? '', ENT_QUOTES, 'UTF-8');
}

function json_response($data, int $status = 200): void
{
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
