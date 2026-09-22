<?php
/**
 * api/upload.php — receives one photo for one client format-group slot.
 * multipart/form-data fields: token, format_id, file, caption? font_id?
 * color? align? replace_id? (photo id to overwrite instead of adding a new one).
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
$fontId = (int) ($_POST['font_id'] ?? 0) ?: null;
$color = trim((string) ($_POST['color'] ?? DEFAULT_CAPTION_COLOR));
$align = trim((string) ($_POST['align'] ?? 'center center'));
$replaceId = (int) ($_POST['replace_id'] ?? 0);

if ($token === '' || $formatId <= 0) {
    json_error('Parâmetros ausentes.');
}
if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
    $color = DEFAULT_CAPTION_COLOR;
}

$stmt = $pdo->prepare('SELECT * FROM clients WHERE token = ?');
$stmt->execute([$token]);
$client = $stmt->fetch();
if (!$client) {
    json_error('Link inválido ou expirado.', 404);
}

$stmt = $pdo->prepare(
    'SELECT cf.*, ft.card_width_mm, ft.card_height_mm, ft.border_top_mm, ft.border_right_mm,
            ft.border_bottom_mm, ft.border_left_mm, ft.has_caption
     FROM client_formats cf
     JOIN format_templates ft ON ft.id = cf.format_template_id
     WHERE cf.id = ? AND cf.client_id = ?'
);
$stmt->execute([$formatId, $client['id']]);
$formatRow = $stmt->fetch();
if (!$formatRow) {
    json_error('Formato inválido para este cliente.', 404);
}

if (!$formatRow['has_caption']) {
    $caption = '';
    $fontId = null;
}
if ($fontId && !get_font($pdo, $fontId)) {
    $fontId = null;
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

$dpi = calc_effective_dpi($pxWidth, $pxHeight, $formatRow);
$quality = quality_from_dpi($dpi);

if ($replacing) {
    // Remove the old file this row pointed to, then update it in place.
    $oldFile = $dir . '/' . $replacing['filename'];
    if (is_file($oldFile)) {
        @unlink($oldFile);
    }
    $stmt = $pdo->prepare(
        'UPDATE photos SET filename = ?, original_name = ?, caption = ?, font_id = ?, caption_color = ?, align = ?,
         width_px = ?, height_px = ?, dpi = ?, quality_label = ?, uploaded_at = datetime(\'now\')
         WHERE id = ?'
    );
    $stmt->execute([
        $filename, $file['name'], $caption, $fontId, $color, $align,
        $pxWidth, $pxHeight, $dpi, $quality['tier'], $replacing['id'],
    ]);
    $photoId = (int) $replacing['id'];
} else {
    $stmt = $pdo->prepare(
        'INSERT INTO photos (client_id, format_id, filename, original_name, caption, font_id, caption_color, align, width_px, height_px, dpi, quality_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $client['id'], $formatId, $filename, $file['name'], $caption, $fontId, $color, $align,
        $pxWidth, $pxHeight, $dpi, $quality['tier'],
    ]);
    $photoId = (int) $pdo->lastInsertId();
}

$font = $fontId ? get_font($pdo, $fontId) : null;

json_response([
    'photo' => [
        'id' => $photoId,
        'format_id' => $formatId,
        'url' => criador_base_url() . '/uploads/' . $token . '/' . $filename,
        'caption' => $caption,
        'font_id' => $fontId,
        'font_family' => $font['font_family'] ?? null,
        'color' => $color,
        'align' => $align,
        'width_px' => $pxWidth,
        'height_px' => $pxHeight,
        'dpi' => round($dpi),
        'quality' => $quality,
    ],
]);
