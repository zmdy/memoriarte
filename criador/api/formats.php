<?php
/**
 * api/formats.php — CRUD for format_templates (the print "modelos" bank:
 * name, physical size, border thickness per side, whether it has room for
 * a caption). Used by the dashboard's format manager, and read by clients.php
 * / upload.php when building/validating a client's format groups.
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $templates = get_format_templates($pdo);
    foreach ($templates as &$t) {
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM client_formats WHERE format_template_id = ?');
        $countStmt->execute([$t['id']]);
        $t['in_use_count'] = (int) $countStmt->fetchColumn();
    }
    unset($t);
    json_response(['templates' => $templates]);
}

function validated_template_payload(array $body): array
{
    $name = trim((string) ($body['name'] ?? ''));
    if ($name === '') {
        json_error('Informe um nome para o modelo.');
    }
    $numeric = static function ($v, string $field, bool $allowZero = true) {
        if (!is_numeric($v) || (float) $v < 0 || (!$allowZero && (float) $v <= 0)) {
            json_error("Valor inválido para $field.");
        }
        return (float) $v;
    };
    return [
        'name' => $name,
        'card_width_mm' => $numeric($body['card_width_mm'] ?? null, 'largura', false),
        'card_height_mm' => $numeric($body['card_height_mm'] ?? null, 'altura', false),
        'border_top_mm' => $numeric($body['border_top_mm'] ?? 0, 'borda superior'),
        'border_right_mm' => $numeric($body['border_right_mm'] ?? 0, 'borda direita'),
        'border_bottom_mm' => $numeric($body['border_bottom_mm'] ?? 0, 'borda inferior'),
        'border_left_mm' => $numeric($body['border_left_mm'] ?? 0, 'borda esquerda'),
        'has_caption' => !empty($body['has_caption']) ? 1 : 0,
    ];
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    if (!is_array($body)) {
        json_error('JSON inválido.');
    }
    $t = validated_template_payload($body);

    $maxOrder = (int) $pdo->query('SELECT COALESCE(MAX(sort_order), -1) FROM format_templates')->fetchColumn();

    $stmt = $pdo->prepare(
        'INSERT INTO format_templates
         (name, card_width_mm, card_height_mm, border_top_mm, border_right_mm, border_bottom_mm, border_left_mm, has_caption, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $t['name'], $t['card_width_mm'], $t['card_height_mm'],
        $t['border_top_mm'], $t['border_right_mm'], $t['border_bottom_mm'], $t['border_left_mm'],
        $t['has_caption'], $maxOrder + 1,
    ]);

    json_response(['template' => get_format_template($pdo, (int) $pdo->lastInsertId())], 201);
}

if ($method === 'PUT') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0 || !get_format_template($pdo, $id)) {
        json_error('Modelo não encontrado.', 404);
    }
    $t = validated_template_payload($body);

    $stmt = $pdo->prepare(
        'UPDATE format_templates SET name = ?, card_width_mm = ?, card_height_mm = ?,
         border_top_mm = ?, border_right_mm = ?, border_bottom_mm = ?, border_left_mm = ?, has_caption = ?
         WHERE id = ?'
    );
    $stmt->execute([
        $t['name'], $t['card_width_mm'], $t['card_height_mm'],
        $t['border_top_mm'], $t['border_right_mm'], $t['border_bottom_mm'], $t['border_left_mm'],
        $t['has_caption'], $id,
    ]);

    json_response(['template' => get_format_template($pdo, $id)]);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0 || !get_format_template($pdo, $id)) {
        json_error('Modelo não encontrado.', 404);
    }
    $countStmt = $pdo->prepare('SELECT COUNT(*) FROM client_formats WHERE format_template_id = ?');
    $countStmt->execute([$id]);
    if ((int) $countStmt->fetchColumn() > 0) {
        json_error('Este modelo está em uso por um ou mais clientes e não pode ser excluído.', 409);
    }
    $pdo->prepare('DELETE FROM format_templates WHERE id = ?')->execute([$id]);
    json_response(['ok' => true]);
}

json_error('Método não suportado.', 405);
