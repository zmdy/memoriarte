<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/integrations.php';
header('Cache-Control: no-store');
$GLOBALS['integration_request'] = ['request_id' => bin2hex(random_bytes(8))];
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_error('Use POST para criar um cliente.', 405);
}
$GLOBALS['integration_request']['token_id'] = integration_bearer_guard();
$pdo = criador_db();
$encoded = (string) ($_GET['payload'] ?? '');
if ($encoded !== '') {
    if (strlen($encoded) > 8000 || !preg_match('/^[A-Za-z0-9_-]+={0,2}$/', $encoded)) json_error('Payload Base64URL inválido.');
    $json = base64_decode(strtr($encoded, '-_', '+/'), true);
} else {
    $json = file_get_contents('php://input', false, null, 0, 32769);
    if (strlen($json) > 32768) json_error('Payload muito grande.', 413);
}
$integrationPayload = json_decode($json === false ? '' : $json, true);
if (!is_array($integrationPayload) || array_is_list($integrationPayload)) json_error('Envie um objeto JSON com nome e formatos.');
// Uses exactly the same creation rules and response as the dashboard.
require __DIR__ . '/clients.php';
