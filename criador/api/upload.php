<?php
/**
 * api/upload.php — receives one photo for one client format-group slot.
 * multipart/form-data fields: token, format_id, file, caption? align?
 * replace_id? (photo id to overwrite instead of adding a new one).
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_error('Método não suportado.', 405);
}

$pdo = criador_db();

$token = trim((string) ($_POST['token'] ?? ''));
$formatId = (int) ($_POST['format_id'] ?? 0);
$caption = trim((string) ($_POST['caption'] ?? ''));
$align = trim((string) ($_POST['align'] ?? 'center center'));
$replaceId = (int) ($_POST['replace_id'] ?? 0);

if ($token === '' || $formatId <= 0) {
    json_error('Parâmetros ausentes.');
}

$stmt = $pdo->prepare('SELECT * FROM clients WHERE token = ?');
$stmt->execute([$token]);
$client = $stmt->fetch();
if (!$client) {
    json_error('Link inválido ou expirado.', 404);
}

$stmt = $pdo->prepare('SELECT * FROM client_formats WHERE id = ? AND client_id = ?');
$stmt->execute([$formatId, $client['id']]);
$formatRow = $stmt->fetch();
if (!$formatRow) {
    json_error('Formato inválido para este cliente.', 404);
}

$preset = format_preset($formatRow['format_key']);
if (!$preset) {
    json_error('Formato desconhecido.', 500);
}
if (!$preset['showCaption']) {
    $caption = '';
}

// Enforce the configured quantity — unless this call is replacing an
// existing photo in that same format group (net count doesn't change).
$countStmt = $pdo->prepare('SELECT COUNT(*) FROM photos WHERE format_id = ?');
$countStmt->execute([$formatId]);
$currentCount = (int) $countStmt->fetchColumn();

$replacing = null;
if ($replaceId > 0) {
    $s = $pdo->prepare('SELECT * FROM photos WHERE id = ? AND format_id = ?');
    $s->execute([$replaceId, $formatId]);
    $replacing = $s->fetch();
    if (!$replacing) {
        json_error('Foto a substituir não encontrada.', 404);
    }
}

if (!$replacing && $currentCount >= (int) $formatRow['quantity']) {
    json_error('Todas as fotos deste formato já foram enviadas.', 409);
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    json_error('Envie um arquivo de imagem válido.');
}

$file = $_FILES['file'];
$maxBytes = 10 * 1024 * 1024;
if ($file['size'] > $maxBytes) {
    json_error('A foto excede o limite de 10 MB.');
}

$imageInfo = @getimagesize($file['tmp_name']);
if ($imageInfo === false) {
    json_error('Arquivo enviado não é uma imagem válida.');
}

$allowedMimes = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
];
$mime = $imageInfo['mime'];
if (!isset($allowedMimes[$mime])) {
    json_error('Formato de imagem não suportado. Envie JPG, PNG ou WEBP.');
}
$extension = $allowedMimes[$mime];
[$pxWidth, $pxHeight] = $imageInfo;

$dir = client_upload_dir($token);
$filename = random_upload_filename($extension);
$destination = $dir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    json_error('Falha ao salvar a foto.', 500);
}

$dpi = calc_effective_dpi($pxWidth, $pxHeight, $preset);
$quality = quality_from_dpi($dpi);

if ($replacing) {
    // Remove the old file this row pointed to, then update it in place.
    $oldFile = $dir . '/' . $replacing['filename'];
    if (is_file($oldFile)) {
        @unlink($oldFile);
    }
    $stmt = $pdo->prepare(
        'UPDATE photos SET filename = ?, original_name = ?, caption = ?, align = ?,
         width_px = ?, height_px = ?, dpi = ?, quality_label = ?, uploaded_at = datetime(\'now\')
         WHERE id = ?'
    );
    $stmt->execute([
        $filename, $file['name'], $caption, $align,
        $pxWidth, $pxHeight, $dpi, $quality['tier'], $replacing['id'],
    ]);
    $photoId = (int) $replacing['id'];
} else {
    $stmt = $pdo->prepare(
        'INSERT INTO photos (client_id, format_id, filename, original_name, caption, align, width_px, height_px, dpi, quality_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $client['id'], $formatId, $filename, $file['name'], $caption, $align,
        $pxWidth, $pxHeight, $dpi, $quality['tier'],
    ]);
    $photoId = (int) $pdo->lastInsertId();
}

json_response([
    'photo' => [
        'id' => $photoId,
        'format_id' => $formatId,
        'url' => criador_base_url() . '/uploads/' . $token . '/' . $filename,
        'caption' => $caption,
        'align' => $align,
        'width_px' => $pxWidth,
        'height_px' => $pxHeight,
        'dpi' => round($dpi),
        'quality' => $quality,
    ],
]);
