<?php
/**
 * api/formatos.php — read-only, Bearer-authenticated list of the dashboard's
 * format templates (id + name), so external integrations (e.g. the Shopee
 * seller extension) can fetch the current formats instead of needing them
 * typed in by hand.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/integrations.php';

header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    json_error('Use GET para listar formatos.', 405);
}

integration_bearer_guard();

$pdo = criador_db();
$templates = $pdo->query(
    'SELECT id, name, card_width_mm, card_height_mm, has_caption
     FROM format_templates ORDER BY sort_order ASC, id ASC'
)->fetchAll();

json_response([
    'formats' => array_map(static fn (array $t) => [
        'id' => (int) $t['id'],
        'name' => $t['name'],
        'card_width_mm' => (float) $t['card_width_mm'],
        'card_height_mm' => (float) $t['card_height_mm'],
        'has_caption' => (bool) $t['has_caption'],
    ], $templates),
]);
