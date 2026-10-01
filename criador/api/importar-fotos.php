<?php
/**
 * api/importar-fotos.php — Bearer-authenticated endpoint that downloads a
 * list of photo URLs (e.g. captured from the Shopee chat by the browser
 * extension) and saves them as uploads for an existing client, instead of
 * requiring the seller to save each photo locally and upload it by hand.
 *
 * POST JSON body: { "token": "<client token>", "urls": ["https://...", ...] }
 * ("client_id" also accepted in place of "token".)
 *
 * Photos are placed into the client's format groups in order, filling each
 * group's remaining slots before moving to the next — the same order the
 * client's own upload wizard fills them in. Extra URLs beyond the client's
 * total remaining capacity are reported as skipped, not silently dropped.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/integrations.php';

header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_error('Use POST para importar fotos.', 405);
}

$tokenId = integration_bearer_guard();

$body = json_decode(file_get_contents('php://input', false, null, 0, 65537), true);
if (!is_array($body)) {
    json_error('JSON inválido.');
}

$clientToken = trim((string) ($body['token'] ?? ''));
$clientId = (int) ($body['client_id'] ?? 0);
$urls = $body['urls'] ?? [];

if ($clientToken === '' && $clientId <= 0) {
    json_error('Informe "token" ou "client_id" do cliente.');
}
if (!is_array($urls) || !$urls || count($urls) > 60) {
    json_error('Envie uma lista "urls" com 1 a 60 endereços.');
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

$results = [];
$imported = 0;
$groupIndex = 0;

foreach ($urls as $url) {
    if (!is_string($url) || $url === '') {
        $results[] = ['url' => $url, 'status' => 'error', 'error' => 'URL vazia.'];
        continue;
    }

    while ($groupIndex < count($groups) && $groups[$groupIndex]['uploaded'] >= (int) $groups[$groupIndex]['quantity']) {
        $groupIndex++;
    }
    if ($groupIndex >= count($groups)) {
        $results[] = ['url' => $url, 'status' => 'skipped', 'error' => 'Todas as fotos deste cliente já foram enviadas.'];
        continue;
    }

    [$data, $downloadError] = importar_fotos_download($url, $maxBytes);
    if ($downloadError) {
        $results[] = ['url' => $url, 'status' => 'error', 'error' => $downloadError];
        continue;
    }

    $tmpFile = tempnam(sys_get_temp_dir(), 'mmimg');
    file_put_contents($tmpFile, $data);
    $imageInfo = @getimagesize($tmpFile);
    if ($imageInfo === false || !isset($allowedMimes[$imageInfo['mime']])) {
        @unlink($tmpFile);
        $results[] = ['url' => $url, 'status' => 'error', 'error' => 'Não é uma imagem JPG, PNG ou WEBP válida.'];
        continue;
    }

    $extension = $allowedMimes[$imageInfo['mime']];
    [$pxWidth, $pxHeight] = $imageInfo;
    $filename = random_upload_filename($extension);
    $destination = $dir . '/' . $filename;

    if (!rename($tmpFile, $destination)) {
        @unlink($tmpFile);
        $results[] = ['url' => $url, 'status' => 'error', 'error' => 'Falha ao salvar a foto.'];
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
        (int) $client['id'], (int) $format['id'], $filename, basename(parse_url($url, PHP_URL_PATH) ?: 'foto.jpg'),
        $pxWidth, $pxHeight, $dpi, $quality['tier'], DEFAULT_CAPTION_COLOR,
    ]);

    $groups[$groupIndex]['uploaded']++;
    $imported++;
    $results[] = [
        'url' => $url, 'status' => 'ok', 'photo_id' => (int) $pdo->lastInsertId(),
        'format_id' => (int) $format['id'],
        'local_url' => criador_base_url() . '/uploads/' . $clientToken . '/' . $filename,
    ];
}

integration_log('photos.imported', [
    'token_id' => $tokenId, 'client_id' => (int) $client['id'],
    'imported' => $imported, 'total' => count($urls),
]);

json_response([
    'client' => ['id' => (int) $client['id'], 'name' => $client['name'], 'token' => $clientToken],
    'imported' => $imported,
    'results' => $results,
]);
