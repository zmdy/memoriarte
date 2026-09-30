<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/integrations.php';
integration_admin_guard();
$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') json_response(['tokens' => $pdo->query('SELECT id,name,prefix,created_at,last_used_at,revoked_at FROM integration_tokens ORDER BY id DESC')->fetchAll()]);
if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    $name = trim((string) ($body['name'] ?? ''));
    if ($name === '' || strlen($name) > 100) json_error('Informe um nome de até 100 caracteres para a integração.');
    $secret = 'mem_' . bin2hex(random_bytes(32));
    $prefix = substr($secret, 0, 12);
    $pdo->prepare('INSERT INTO integration_tokens(name,token_hash,prefix) VALUES(?,?,?)')->execute([$name,hash('sha256',$secret),$prefix]);
    $id = (int) $pdo->lastInsertId();
    integration_log('token.created', ['token_id' => $id]);
    json_response(['id' => $id, 'token' => $secret], 201);
}
if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('UPDATE integration_tokens SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND revoked_at IS NULL');
    $stmt->execute([$id]);
    if (!$stmt->rowCount()) json_error('Token não encontrado ou já revogado.', 404);
    integration_log('token.revoked', ['token_id' => $id]);
    json_response(['ok' => true]);
}
json_error('Método não suportado.', 405);
