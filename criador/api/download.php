<?php
/**
 * api/download.php?client_id=123 — streams a ZIP of every photo a client
 * uploaded, each renamed to "{cliente}_{id do pedido}_{numero}.{ext}" (in
 * upload order), so the admin never has to rename files by hand.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

$pdo = criador_db();

$clientId = (int) ($_GET['client_id'] ?? 0);
if ($clientId <= 0) {
    json_error('client_id inválido.');
}

$stmt = $pdo->prepare('SELECT * FROM clients WHERE id = ?');
$stmt->execute([$clientId]);
$client = $stmt->fetch();
if (!$client) {
    json_error('Cliente não encontrado.', 404);
}

$stmt = $pdo->prepare('SELECT * FROM photos WHERE client_id = ? ORDER BY id ASC');
$stmt->execute([$clientId]);
$photos = $stmt->fetchAll();
if (!$photos) {
    json_error('Este cliente ainda não enviou nenhuma foto.', 404);
}

// Filesystem-safe slug: letters/numbers/underscore only, accents folded.
$slug = static function (string $value): string {
    $value = trim($value);
    if ($value === '') {
        return '';
    }
    $translit = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value);
    if ($translit !== false) {
        $value = $translit;
    }
    $value = preg_replace('/[^A-Za-z0-9]+/', '_', $value);
    return trim($value, '_');
};

$namePart = $slug($client['name']) ?: 'cliente';
$orderPart = $slug((string) $client['order_id']) ?: 'sempedido';
$uploadDir = CRIADOR_UPLOADS_DIR . '/' . $client['token'];

$zipPath = tempnam(sys_get_temp_dir(), 'criador_zip_');
$zip = new ZipArchive();
if ($zip->open($zipPath, ZipArchive::OVERWRITE) !== true) {
    json_error('Não foi possível gerar o arquivo ZIP.', 500);
}

$number = 1;
foreach ($photos as $photo) {
    $sourcePath = $uploadDir . '/' . $photo['filename'];
    if (!is_file($sourcePath)) {
        $zip->close();
        @unlink($zipPath);
        json_error('Uma foto não foi encontrada. O envio foi preservado.', 409);
    }
    $extension = pathinfo($photo['filename'], PATHINFO_EXTENSION);
    $zipEntryName = sprintf('%s_%s_%02d.%s', $namePart, $orderPart, $number, $extension);
    $zip->addFile($sourcePath, $zipEntryName);
    $number++;
}
if (!$zip->close()) {
    @unlink($zipPath);
    json_error('Não foi possível concluir o ZIP. As fotos foram preservadas.', 500);
}

$zipFilename = sprintf('%s_%s_fotos.zip', $namePart, $orderPart);

header('Content-Type: application/zip');
header('Cache-Control: no-store');
header('X-Photo-Ids: ' . json_encode(array_map('intval', array_column($photos, 'id'))));
header('Content-Disposition: attachment; filename="' . $zipFilename . '"');
header('Content-Length: ' . filesize($zipPath));
readfile($zipPath);
@unlink($zipPath);
exit;
