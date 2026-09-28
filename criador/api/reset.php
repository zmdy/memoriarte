<?php
/**
 * api/reset.php?client_id=123 — deletes every photo a client uploaded
 * (rows + files) but keeps the client and its format groups intact, so
 * the same /enviar-fotos/{token} link reopens ready for a fresh upload.
 * Meant to be called *after* the admin has already downloaded the current
 * photos (see dashboard.js's "Resetar envio" button).
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_error('Método não suportado.', 405);
}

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

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body['photo_ids'] ?? null) || !$body['photo_ids']) {
    json_error('Baixe as fotos antes de resetar o envio.', 409);
}
$pdo->exec('BEGIN IMMEDIATE');
$stmt = $pdo->prepare('SELECT id, filename FROM photos WHERE client_id = ? ORDER BY id');
$stmt->execute([$clientId]);
$photos = $stmt->fetchAll();
$expected = array_map('intval', $body['photo_ids']);
sort($expected);
if ($expected !== array_map('intval', array_column($photos, 'id'))) {
    $pdo->exec('ROLLBACK');
    json_error('As fotos mudaram durante o download. Tente novamente para baixar todas antes de resetar.', 409);
}
$filenames = array_column($photos, 'filename');

$pdo->prepare('DELETE FROM photos WHERE client_id = ?')->execute([$clientId]);

$dir = CRIADOR_UPLOADS_DIR . '/' . $client['token'];
foreach ($filenames as $filename) {
    $path = $dir . '/' . $filename;
    if (is_file($path)) {
        if (!unlink($path)) {
            $pdo->exec('ROLLBACK');
            json_error('Não foi possível remover um arquivo. O ZIP já foi disponibilizado; tente novamente.', 500);
        }
    }
}
$pdo->exec('COMMIT');

json_response(['ok' => true, 'removed' => count($filenames)]);
