<?php
/**
 * api/photos.php — list/update/delete individual uploaded photos.
 * GET ?token=xxx           -> list all photos for that client
 * PUT  {id, caption, align} -> update caption/alignment (no re-upload)
 * DELETE ?id=123            -> remove one photo (row + file)
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $token = trim((string) ($_GET['token'] ?? ''));
    if ($token === '') {
        json_error('token ausente.');
    }
    $stmt = $pdo->prepare('SELECT id FROM clients WHERE token = ?');
    $stmt->execute([$token]);
    $client = $stmt->fetch();
    if (!$client) {
        json_error('Link inválido.', 404);
    }
    $stmt = $pdo->prepare('SELECT * FROM photos WHERE client_id = ? ORDER BY id ASC');
    $stmt->execute([$client['id']]);
    json_response(['photos' => $stmt->fetchAll()]);
}

if ($method === 'PUT') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        json_error('id inválido.');
    }
    $stmt = $pdo->prepare('SELECT p.*, cf.format_key FROM photos p
                            JOIN client_formats cf ON cf.id = p.format_id
                            WHERE p.id = ?');
    $stmt->execute([$id]);
    $photo = $stmt->fetch();
    if (!$photo) {
        json_error('Foto não encontrada.', 404);
    }

    $preset = format_preset($photo['format_key']);
    $caption = ($preset['showCaption'] ?? false) ? trim((string) ($body['caption'] ?? $photo['caption'])) : '';
    $align = trim((string) ($body['align'] ?? $photo['align']));

    $pdo->prepare('UPDATE photos SET caption = ?, align = ? WHERE id = ?')
        ->execute([$caption, $align, $id]);

    json_response(['ok' => true]);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        json_error('id inválido.');
    }
    $stmt = $pdo->prepare('SELECT p.*, c.token FROM photos p
                            JOIN clients c ON c.id = p.client_id
                            WHERE p.id = ?');
    $stmt->execute([$id]);
    $photo = $stmt->fetch();
    if (!$photo) {
        json_error('Foto não encontrada.', 404);
    }

    $pdo->prepare('DELETE FROM photos WHERE id = ?')->execute([$id]);

    $file = CRIADOR_UPLOADS_DIR . '/' . $photo['token'] . '/' . $photo['filename'];
    if (is_file($file)) {
        @unlink($file);
    }

    json_response(['ok' => true]);
}

json_error('Método não suportado.', 405);
