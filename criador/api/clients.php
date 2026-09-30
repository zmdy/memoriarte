<?php
/**
 * api/clients.php — create/list/delete clients (each client = one upload
 * job: a name plus one or more "format groups" of {format_template_id,
 * quantity}, and a generated token used for the /enviar-fotos/{token} link).
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';

$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $clients = $pdo->query('SELECT * FROM clients ORDER BY created_at DESC')->fetchAll();
    foreach ($clients as &$client) {
        $client['formats'] = fetch_client_formats($pdo, (int) $client['id']);
        $client['uploaded_count'] = photo_count($pdo, (int) $client['id']);
        $client['required_count'] = array_sum(array_column($client['formats'], 'quantity'));
    }
    unset($client);
    json_response(['clients' => $clients]);
}

if ($method === 'POST') {
    $body = $integrationPayload ?? json_decode(file_get_contents('php://input'), true);
    if (!is_array($body)) {
        json_error('JSON inválido.');
    }

    foreach (['name', 'order_id', 'order_source', 'notes'] as $field) {
        if (isset($body[$field]) && !is_string($body[$field])) json_error('Campo inválido: ' . $field);
    }
    $name = trim((string) ($body['name'] ?? ''));
    $orderId = trim((string) ($body['order_id'] ?? ''));
    $orderSource = trim((string) ($body['order_source'] ?? ''));
    $formats = $body['formats'] ?? [];

    if ($name === '') {
        json_error('Informe o nome do cliente.');
    }
    if ($orderSource !== '' && !in_array($orderSource, ORDER_SOURCES, true)) {
        json_error('Origem do pedido inválida.');
    }
    if (!is_array($formats) || count($formats) === 0) {
        json_error('Adicione ao menos um formato.');
    }

    $cleanFormats = [];
    if (count($formats) > 50 || strlen($name) > 200) json_error('Limite de dados excedido.');
    foreach ($formats as $f) {
        if (!is_array($f)) json_error('Formato inválido.');
        $templateId = (int) ($f['format_template_id'] ?? 0);
        $qty = (int) ($f['quantity'] ?? 0);
        if (!get_format_template($pdo, $templateId)) {
            json_error('Formato inválido.');
        }
        if ($qty < 1 || $qty > 1000) {
            json_error('Quantidade inválida.');
        }
        $cleanFormats[] = ['format_template_id' => $templateId, 'quantity' => $qty];
    }

    $token = generate_unique_token($pdo);

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('INSERT INTO clients (name, token, order_id, order_source, notes) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$name, $token, $orderId ?: null, $orderSource ?: null, trim((string) ($body['notes'] ?? ''))]);
        $clientId = (int) $pdo->lastInsertId();

        $order = 0;
        $insertFormat = $pdo->prepare(
            'INSERT INTO client_formats (client_id, format_template_id, quantity, sort_order) VALUES (?, ?, ?, ?)'
        );
        foreach ($cleanFormats as $f) {
            $insertFormat->execute([$clientId, $f['format_template_id'], $f['quantity'], $order++]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        json_error('Erro ao criar cliente: ' . $e->getMessage(), 500);
    }

    json_response([
        'client' => [
            'id' => $clientId,
            'name' => $name,
            'token' => $token,
            'order_id' => $orderId,
            'order_source' => $orderSource,
            'link' => criador_base_url() . '/enviar-fotos/' . $token,
        ],
    ], 201);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        json_error('id inválido.');
    }

    $stmt = $pdo->prepare('SELECT token FROM clients WHERE id = ?');
    $stmt->execute([$id]);
    $client = $stmt->fetch();
    if (!$client) {
        json_error('Cliente não encontrado.', 404);
    }

    $pdo->prepare('DELETE FROM clients WHERE id = ?')->execute([$id]);

    // Foreign keys cascade the DB rows; the uploaded files on disk still
    // need to be removed by hand.
    $dir = CRIADOR_UPLOADS_DIR . '/' . $client['token'];
    if (is_dir($dir)) {
        foreach (glob($dir . '/*') ?: [] as $file) {
            @unlink($file);
        }
        @rmdir($dir);
    }

    json_response(['ok' => true]);
}

json_error('Método não suportado.', 405);

// ---------------------------------------------------------------------

function fetch_client_formats(PDO $pdo, int $clientId): array
{
    $stmt = $pdo->prepare(
        'SELECT cf.*, ft.name AS label, ft.has_caption, ft.card_width_mm, ft.card_height_mm,
                ft.border_top_mm, ft.border_right_mm, ft.border_bottom_mm, ft.border_left_mm
         FROM client_formats cf
         JOIN format_templates ft ON ft.id = cf.format_template_id
         WHERE cf.client_id = ? ORDER BY cf.sort_order ASC'
    );
    $stmt->execute([$clientId]);
    $formats = $stmt->fetchAll();
    foreach ($formats as &$f) {
        $f['has_caption'] = (bool) $f['has_caption'];
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM photos WHERE format_id = ?');
        $countStmt->execute([$f['id']]);
        $f['uploaded_count'] = (int) $countStmt->fetchColumn();
    }
    unset($f);
    return $formats;
}

function photo_count(PDO $pdo, int $clientId): int
{
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM photos WHERE client_id = ?');
    $stmt->execute([$clientId]);
    return (int) $stmt->fetchColumn();
}
