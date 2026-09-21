<?php
/**
 * config.php — paths, constants, and the server-side mirror of the print
 * size presets defined in criar.html's SIZE_PRESETS (JS). Both sides must
 * stay in sync: cardWidthMm/cardHeightMm/border*Mm are the physical
 * dimensions used to render the polaroid-style preview and to compute
 * print-quality (DPI) here.
 */

declare(strict_types=1);

define('CRIADOR_ROOT', __DIR__ . '/..');
define('CRIADOR_DATA_DIR', CRIADOR_ROOT . '/data');
define('CRIADOR_DB_PATH', CRIADOR_DATA_DIR . '/database.sqlite');
define('CRIADOR_UPLOADS_DIR', CRIADOR_ROOT . '/uploads');

// Base URL path this app is served from (e.g. "/site_memoriarte/criador").
// Derived from SCRIPT_NAME so it keeps working regardless of where the site
// is mounted, as long as this file's own folder layout is preserved.
function criador_base_url(): string
{
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    // Anything under /criador/... (api/, dashboard/, enviar-fotos.php, etc.)
    // — cut the URL back to right after ".../criador".
    $pos = strpos($script, '/criador/');
    if ($pos === false) {
        return '';
    }
    return substr($script, 0, $pos + strlen('/criador'));
}

// Formato de impressão — mesmos 6 formatos e a mesma geometria (mm) do
// SIZE_PRESETS em ../criar.html. "showCaption" define se o formato tem
// espaço para legenda (só a Polaroid retrato/horizontal).
const SIZE_PRESETS = [
    'polaroid' => [
        'label' => 'Polaroid',
        'cardWidthMm' => 70, 'cardHeightMm' => 100,
        'borderTopMm' => 3, 'borderRightMm' => 3, 'borderBottomMm' => 23, 'borderLeftMm' => 3,
        'showCaption' => true,
    ],
    '10x7' => [
        'label' => '10×7',
        'cardWidthMm' => 70, 'cardHeightMm' => 100,
        'borderTopMm' => 3, 'borderRightMm' => 3, 'borderBottomMm' => 3, 'borderLeftMm' => 3,
        'showCaption' => false,
    ],
    '10x7-sem-borda' => [
        'label' => '10×7 sem borda',
        'cardWidthMm' => 70, 'cardHeightMm' => 100,
        'borderTopMm' => 0, 'borderRightMm' => 0, 'borderBottomMm' => 0, 'borderLeftMm' => 0,
        'showCaption' => false,
    ],
    'polaroid-horizontal' => [
        'label' => 'Polaroid Horizontal',
        'cardWidthMm' => 100, 'cardHeightMm' => 70,
        'borderTopMm' => 3, 'borderRightMm' => 3, 'borderBottomMm' => 23, 'borderLeftMm' => 3,
        'showCaption' => true,
    ],
    '7x10-com-borda' => [
        'label' => '7×10 com borda',
        'cardWidthMm' => 100, 'cardHeightMm' => 70,
        'borderTopMm' => 3, 'borderRightMm' => 3, 'borderBottomMm' => 3, 'borderLeftMm' => 3,
        'showCaption' => false,
    ],
    '7x10-sem-borda' => [
        'label' => '7×10 sem borda',
        'cardWidthMm' => 100, 'cardHeightMm' => 70,
        'borderTopMm' => 0, 'borderRightMm' => 0, 'borderBottomMm' => 0, 'borderLeftMm' => 0,
        'showCaption' => false,
    ],
];

function format_preset(string $key): ?array
{
    return SIZE_PRESETS[$key] ?? null;
}
