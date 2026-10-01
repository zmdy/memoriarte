<?php
/**
 * api/importar-fotos.php — Bearer-authenticated endpoint that saves a batch
 * of photos as uploads for an existing client, instead of requiring the
 * seller to save each one locally and upload it by hand. Each item can be
 * either:
 *   - a remote URL the server downloads itself (Shopee chat images, which
 *     are plain HTTP(S) CDN links), or
 *   - raw base64 image data the caller already has in hand (WhatsApp Web's
 *     photos only exist as in-tab blob: URLs, which a server can't fetch —
 *     the browser extension reads the blob itself and sends the bytes).
 *
 * POST JSON body: { "token": "<client token>", "urls": ["https://...", ...] }
 * and/or         { "items": [{"url": "..."}, {"filename": "foto.jpg", "data": "<base64>"}, ...] }
 * ("client_id" also accepted in place of "token".)
 *
 * Photos are placed into the client's format groups in order, filling each
 * group's remaining slots before moving to the next — the same order the
 * client's own upload wizard fills them in. Items beyond the client's total
 * remaining capacity are reported as skipped, not silently dropped.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/integrations.php';

header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_error('Use POST para importar fotos.', 405);
}

$tokenId = integration_bearer_guard();

$raw = file_get_contents('php://input');
if ($raw === false) {
    json_error('Não foi possível ler o corpo da requisição.');
}
if (strlen($raw) > 35 * 1024 * 1024) {
    json_error('Payload muito grande (máx. ~35 MB por chamada).', 413);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    json_error('JSON inválido.');
}

$clientToken = trim((string) ($body['token'] ?? ''));
$clientId = (int) ($body['client_id'] ?? 0);

$items = [];
foreach ((array) ($body['urls'] ?? []) as $url) {
    if (is_string($url) && $url !== '') $items[] = ['url' => $url];
}
foreach ((array) ($body['items'] ?? []) as $item) {
    if (!is_array($item)) continue;
    if (isset($item['url']) && is_string($item['url']) && $item['url'] !== '') {
        $items[] = ['url' => $item['url']];
    } elseif (isset($item['data']) && is_string($item['data']) && $item['data'] !== '') {
        $items[] = ['data' => $item['data'], 'filename' => is_string($item['filename'] ?? null) ? $item['filename'] : 'foto.jpg'];
    }
}

if ($clientToken === '' && $clientId <= 0) {
    json_error('Informe "token" ou "client_id" do cliente.');
}
if (!$items || count($items) > 60) {
    json_error('Envie de 1 a 60 itens em "urls" e/ou "items".');
}

$pdo = criador_db();

if ($clientToken !== '') {
    $stmt = $pdo->prepare('SELECT * FROM clients WHERE token = ?');
    $stmt->execute([$clientToken]);
} else {
    $stmt = $pdo->prepare('SELECT * FROM clients WHERE id = ?');
    $stmt->execute([$clientId]);
}
$client = $stmt->fetch();
if (!$client) {
    json_error('Cliente não encontrado.', 404);
}
$clientToken = $client['token'];

$stmt = $pdo->prepare(
    'SELECT cf.*, ft.card_width_mm, ft.card_height_mm, ft.border_top_mm, ft.border_right_mm,
            ft.border_bottom_mm, ft.border_left_mm, ft.has_caption
     FROM client_formats cf
     JOIN format_templates ft ON ft.id = cf.format_template_id
     WHERE cf.client_id = ? ORDER BY cf.sort_order ASC, cf.id ASC'
);
$stmt->execute([(int) $client['id']]);
$groups = $stmt->fetchAll();
if (!$groups) {
    json_error('Este cliente não tem formatos configurados.', 409);
}

$countStmt = $pdo->prepare('SELECT COUNT(*) FROM photos WHERE format_id = ?');
foreach ($groups as &$g) {
    $countStmt->execute([(int) $g['id']]);
    $g['uploaded'] = (int) $countStmt->fetchColumn();
}
unset($g);

$allowedMimes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
$maxBytes = 10 * 1024 * 1024;
$dir = client_upload_dir($clientToken);

function importar_fotos_download(string $url, int $maxBytes): array
{
    if (!preg_match('#^https?://#i', $url) || strlen($url) > 2000) {
        return [null, 'URL inválida.'];
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_RANGE => '0-' . $maxBytes,
        CURLOPT_USERAGENT => 'MemoriarteImportador/1.0',
    ]);
    $data = curl_exec($ch);
    $error = curl_error($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($data === false) {
        return [null, 'Falha ao baixar: ' . $error];
    }
    if ($status < 200 || $status >= 300) {
        return [null, 'HTTP ' . $status . ' ao baixar a foto.'];
    }
    if (strlen($data) > $maxBytes) {
        return [null, 'Foto maior que 10 MB.'];
    }
    return [$data, null];
}

function importar_fotos_decode_base64(string $base64, int $maxBytes): array
{
    // Accept both a bare base64 string and a "data:image/jpeg;base64,...." URI.
    if (preg_match('#^data:[a-z0-9.+-]+/[a-z0-9.+-]+;base64,(.+)$#is', $base64, $m)) {
        $base64 = $m[1];
    }
    if (strlen($base64) > (int) ceil($maxBytes * 4 / 3) + 1024) {
        return [null, 'Foto maior que 10 MB.'];
    }
    $data = base64_decode($base64, true);
    if ($data === false) {
        return [null, 'Dados da foto inválidos (base64 malformado).'];
    }
    if (strlen($data) > $maxBytes) {
        return [null, 'Foto maior que 10 MB.'];
    }
    return [$data, null];
}

$results = [];
$imported = 0;
$groupIndex = 0;

foreach ($items as $item) {
    $label = $item['url'] ?? $item['filename'];

    while ($groupIndex < count($groups) && $groups[$groupIndex]['uploaded'] >= (int) $groups[$groupIndex]['quantity']) {
        $groupIndex++;
    }
    if ($groupIndex >= count($groups)) {
        $results[] = ['source' => $label, 'status' => 'skipped', 'error' => 'Todas as fotos deste cliente já foram enviadas.'];
        continue;
    }

    if (isset($item['url'])) {
        [$data, $itemError] = importar_fotos_download($item['url'], $maxBytes);
        $originalName = basename(parse_url($item['url'], PHP_URL_PATH) ?: 'foto.jpg');
    } else {
        [$data, $itemError] = importar_fotos_decode_base64($item['data'], $maxBytes);
        $originalName = $item['filename'];
    }
    if ($itemError) {
        $results[] = ['source' => $label, 'status' => 'error', 'error' => $itemError];
        continue;
    }

    $tmpFile = tempnam(sys_get_temp_dir(), 'mmimg');
    file_put_contents($tmpFile, $data);
    $imageInfo = @getimagesize($tmpFile);
    if ($imageInfo === false || !isset($allowedMimes[$imageInfo['mime']])) {
        @unlink($tmpFile);
        $results[] = ['source' => $label, 'status' => 'error', 'error' => 'Não é uma imagem JPG, PNG ou WEBP válida.'];
        continue;
    }

    $extension = $allowedMimes[$imageInfo['mime']];
    [$pxWidth, $pxHeight] = $imageInfo;
    $filename = random_upload_filename($extension);
    $destination = $dir . '/' . $filename;

    if (!rename($tmpFile, $destination)) {
        @unlink($tmpFile);
        $results[] = ['source' => $label, 'status' => 'error', 'error' => 'Falha ao salvar a foto.'];
        continue;
    }

    $format = $groups[$groupIndex];
    $dpi = calc_effective_dpi($pxWidth, $pxHeight, $format);
    $quality = quality_from_dpi($dpi);

    $stmt = $pdo->prepare(
        'INSERT INTO photos (client_id, format_id, filename, original_name, width_px, height_px, dpi, quality_label, caption_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        (int) $client['id'], (int) $format['id'], $filename, $originalName,
        $pxWidth, $pxHeight, $dpi, $quality['tier'], DEFAULT_CAPTION_COLOR,
    ]);

    $groups[$groupIndex]['uploaded']++;
    $imported++;
    $results[] = [
        'source' => $label, 'status' => 'ok', 'photo_id' => (int) $pdo->lastInsertId(),
        'format_id' => (int) $format['id'],
        'local_url' => criador_base_url() . '/uploads/' . $clientToken . '/' . $filename,
    ];
}

integration_log('photos.imported', [
    'token_id' => $tokenId, 'client_id' => (int) $client['id'],
    'imported' => $imported, 'total' => count($items),
]);

json_response([
    'client' => ['id' => (int) $client['id'], 'name' => $client['name'], 'token' => $clientToken],
    'imported' => $imported,
    'results' => $results,
]);
