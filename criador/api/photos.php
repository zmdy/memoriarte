<?php
/**
 * api/photos.php — list/update/delete individual uploaded photos.
 * GET ?token=xxx                        -> list all photos for that client
 * PUT  {id, caption, font_id, color, align} -> update caption/font/color/alignment (no re-upload)
 * DELETE ?id=123                        -> remove one photo (row + file)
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
    json_response(['photos' => fetch_client_photos($pdo, (int) $client['id'], $token)]);
}

if ($method === 'PUT') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        json_error('id inválido.');
    }
    $stmt = $pdo->prepare(
        'SELECT p.*, ft.has_caption FROM photos p
         JOIN client_formats cf ON cf.id = p.format_id
         JOIN format_templates ft ON ft.id = cf.format_template_id
         WHERE p.id = ?'
    );
    $stmt->execute([$id]);
    $photo = $stmt->fetch();
    if (!$photo) {
        json_error('Foto não encontrada.', 404);
    }

    if ($photo['has_caption']) {
        $caption = trim((string) ($body['caption'] ?? $photo['caption']));
        $fontId = array_key_exists('font_id', $body) ? ((int) $body['font_id'] ?: null) : $photo['font_id'];
        if ($fontId && !get_font($pdo, $fontId)) {
            $fontId = null;
        }
        $color = trim((string) ($body['color'] ?? $photo['caption_color']));
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            $color = $photo['caption_color'];
        }
    } else {
        $caption = '';
        $fontId = null;
        $color = $photo['caption_color'];
    }
    $align = trim((string) ($body['align'] ?? $photo['align']));

    $pdo->prepare('UPDATE photos SET caption = ?, font_id = ?, caption_color = ?, align = ? WHERE id = ?')
        ->execute([$caption, $fontId, $color, $align, $id]);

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
