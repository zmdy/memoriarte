<?php
/**
 * config.php — paths, constants, and seed data for the two admin-managed
 * banks (print format templates + caption fonts). The actual, editable
 * source of truth for both lives in the DB (format_templates / fonts
 * tables, see db.php) — these constants only seed a first-run DB so the
 * app isn't empty out of the box. criar.html's own SIZE_PRESETS (JS) is a
 * separate, single-user tool and is intentionally not wired to this DB.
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

// Seed data for format_templates — same geometry as criar.html's own
// SIZE_PRESETS, inserted once when the table is first created. Admins can
// then add/edit/remove templates freely from the dashboard.
const DEFAULT_FORMAT_TEMPLATES = [
    ['name' => 'Polaroid', 'card_width_mm' => 70, 'card_height_mm' => 100, 'border_top_mm' => 3, 'border_right_mm' => 3, 'border_bottom_mm' => 23, 'border_left_mm' => 3, 'has_caption' => 1],
    ['name' => '10×7', 'card_width_mm' => 70, 'card_height_mm' => 100, 'border_top_mm' => 3, 'border_right_mm' => 3, 'border_bottom_mm' => 3, 'border_left_mm' => 3, 'has_caption' => 0],
    ['name' => '10×7 sem borda', 'card_width_mm' => 70, 'card_height_mm' => 100, 'border_top_mm' => 0, 'border_right_mm' => 0, 'border_bottom_mm' => 0, 'border_left_mm' => 0, 'has_caption' => 0],
    ['name' => 'Polaroid Horizontal', 'card_width_mm' => 100, 'card_height_mm' => 70, 'border_top_mm' => 3, 'border_right_mm' => 3, 'border_bottom_mm' => 23, 'border_left_mm' => 3, 'has_caption' => 1],
    ['name' => '7×10 com borda', 'card_width_mm' => 100, 'card_height_mm' => 70, 'border_top_mm' => 3, 'border_right_mm' => 3, 'border_bottom_mm' => 3, 'border_left_mm' => 3, 'has_caption' => 0],
    ['name' => '7×10 sem borda', 'card_width_mm' => 100, 'card_height_mm' => 70, 'border_top_mm' => 0, 'border_right_mm' => 0, 'border_bottom_mm' => 0, 'border_left_mm' => 0, 'has_caption' => 0],
];

// Seed data for the font bank — handwriting-style Google Fonts that read
// well as a polaroid caption. "google_query" is the family segment of a
// Google Fonts CSS URL (fonts.googleapis.com/css2?family=<google_query>).
const DEFAULT_FONTS = [
    ['name' => 'Caveat', 'font_family' => "'Caveat', cursive", 'google_query' => 'Caveat:wght@600;700'],
    ['name' => 'Kalam', 'font_family' => "'Kalam', cursive", 'google_query' => 'Kalam:wght@400;700'],
    ['name' => 'Dancing Script', 'font_family' => "'Dancing Script', cursive", 'google_query' => 'Dancing+Script:wght@600;700'],
    ['name' => 'Shadows Into Light', 'font_family' => "'Shadows Into Light', cursive", 'google_query' => 'Shadows+Into+Light'],
    ['name' => 'Patrick Hand', 'font_family' => "'Patrick Hand', cursive", 'google_query' => 'Patrick+Hand'],
    ['name' => 'Indie Flower', 'font_family' => "'Indie Flower', cursive", 'google_query' => 'Indie+Flower'],
];

const DEFAULT_CAPTION_COLOR = '#2d3230';

// Order sources selectable when registering a client in the dashboard.
const ORDER_SOURCES = ['WhatsApp', 'Instagram', 'Shopee', 'OLX'];

// Support WhatsApp number for the floating button on the upload wizard,
// digits only with country+area code (e.g. "5511999998888"). Leave empty to
// hide the button until a real number is set.
const SUPPORT_WHATSAPP_NUMBER = '';
