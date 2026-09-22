<?php
/**
 * api/fonts.php — CRUD for the caption font bank (name, CSS font-family,
 * optional Google Fonts family query for @import). Used by the dashboard's
 * font manager and read by the upload wizard's font picker.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    json_response(['fonts' => get_fonts($pdo)]);
}

function validated_font_payload(array $body): array
{
    $name = trim((string) ($body['name'] ?? ''));
    $fontFamily = trim((string) ($body['font_family'] ?? ''));
    if ($name === '') {
        json_error('Informe um nome para a fonte.');
    }
    if ($fontFamily === '') {
        json_error('Informe o font-family CSS (ex: \'Caveat\', cursive).');
    }
    $googleQuery = trim((string) ($body['google_query'] ?? ''));
    return ['name' => $name, 'font_family' => $fontFamily, 'google_query' => $googleQuery !== '' ? $googleQuery : null];
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    if (!is_array($body)) {
        json_error('JSON inválido.');
    }
    $f = validated_font_payload($body);
    $maxOrder = (int) $pdo->query('SELECT COALESCE(MAX(sort_order), -1) FROM fonts')->fetchColumn();

    $stmt = $pdo->prepare('INSERT INTO fonts (name, font_family, google_query, sort_order) VALUES (?, ?, ?, ?)');
    $stmt->execute([$f['name'], $f['font_family'], $f['google_query'], $maxOrder + 1]);

    json_response(['font' => get_font($pdo, (int) $pdo->lastInsertId())], 201);
}

if ($method === 'PUT') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0 || !get_font($pdo, $id)) {
        json_error('Fonte não encontrada.', 404);
    }
    $f = validated_font_payload($body);

    $stmt = $pdo->prepare('UPDATE fonts SET name = ?, font_family = ?, google_query = ? WHERE id = ?');
    $stmt->execute([$f['name'], $f['font_family'], $f['google_query'], $id]);

    json_response(['font' => get_font($pdo, $id)]);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0 || !get_font($pdo, $id)) {
        json_error('Fonte não encontrada.', 404);
    }
    // Photos referencing this font just fall back to no font (font_id is a
    // nullable FK with no ON DELETE clause) — SQLite doesn't enforce that
    // automatically without a trigger, so clear it explicitly.
    $pdo->prepare('UPDATE photos SET font_id = NULL WHERE font_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM fonts WHERE id = ?')->execute([$id]);
    json_response(['ok' => true]);
}

json_error('Método não suportado.', 405);
