<?php
/**
 * api/clients.php — create/list/delete clients (each client = one upload
 * job: a name plus one or more "format groups" of {format_key, quantity},
 * and a generated token used for the /enviar-fotos/{token} link).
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
    $body = json_decode(file_get_contents('php://input'), true);
    if (!is_array($body)) {
        json_error('JSON inválido.');
    }

    $name = trim((string) ($body['name'] ?? ''));
    $formats = $body['formats'] ?? [];

    if ($name === '') {
        json_error('Informe o nome do cliente.');
    }
    if (!is_array($formats) || count($formats) === 0) {
        json_error('Adicione ao menos um formato.');
    }

    $cleanFormats = [];
    foreach ($formats as $f) {
        $key = (string) ($f['format_key'] ?? '');
        $qty = (int) ($f['quantity'] ?? 0);
        if (!format_preset($key)) {
            json_error('Formato inválido: ' . $key);
        }
        if ($qty < 1) {
            json_error('Quantidade inválida para o formato ' . $key . '.');
        }
        $cleanFormats[] = ['format_key' => $key, 'quantity' => $qty];
    }

    $token = generate_unique_token($pdo);

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('INSERT INTO clients (name, token, notes) VALUES (?, ?, ?)');
        $stmt->execute([$name, $token, trim((string) ($body['notes'] ?? ''))]);
        $clientId = (int) $pdo->lastInsertId();

        $order = 0;
        $insertFormat = $pdo->prepare(
            'INSERT INTO client_formats (client_id, format_key, quantity, sort_order) VALUES (?, ?, ?, ?)'
        );
        foreach ($cleanFormats as $f) {
            $insertFormat->execute([$clientId, $f['format_key'], $f['quantity'], $order++]);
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
    $stmt = $pdo->prepare('SELECT * FROM client_formats WHERE client_id = ? ORDER BY sort_order ASC');
    $stmt->execute([$clientId]);
    $formats = $stmt->fetchAll();
    foreach ($formats as &$f) {
        $preset = format_preset($f['format_key']);
        $f['label'] = $preset['label'] ?? $f['format_key'];
        $f['show_caption'] = (bool) ($preset['showCaption'] ?? false);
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
