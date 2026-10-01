<?php
declare(strict_types=1);
require_once __DIR__ . '/functions.php';
function integration_log(string $event, array $details = []): void {
    $dir = CRIADOR_ROOT . '/logs';
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) { error_log('Criador: falha ao criar logs'); return; }
    $now = new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo'));
    $line = json_encode(['date' => $now->format('Y-m-d H:i:sP'), 'event' => $event,
        'ip' => $_SERVER['REMOTE_ADDR'] ?? '', 'details' => $details], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (@file_put_contents($dir . '/integracoes_' . $now->format('o-\WW') . '.txt', $line . PHP_EOL, FILE_APPEND | LOCK_EX) === false) error_log('Criador: falha ao gravar log');
}
/**
 * Validates the "Authorization: Bearer mem_..." header used by public
 * integration endpoints (api/criar.php, api/formatos.php), touches
 * last_used_at, and returns the token's id. Dies with a 401 json_error()
 * on any failure.
 */
function integration_bearer_guard(): int {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer (mem_[a-f0-9]{64})$/', $auth, $m)) json_error('Token Bearer ausente ou inválido.', 401);
    $pdo = criador_db();
    $stmt = $pdo->prepare('SELECT id FROM integration_tokens WHERE token_hash=? AND revoked_at IS NULL');
    $stmt->execute([hash('sha256', $m[1])]);
    $tokenId = $stmt->fetchColumn();
    if (!$tokenId) json_error('Token inválido ou revogado.', 401);
    $pdo->prepare('UPDATE integration_tokens SET last_used_at=CURRENT_TIMESTAMP WHERE id=?')->execute([$tokenId]);
    return (int) $tokenId;
}

function integration_admin_guard(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
    $expected = $_SESSION['integration_csrf'] ?? '';
    $received = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!$expected || !hash_equals($expected, $received)) json_error('Abra o dashboard para gerenciar as integrações.', 403);
    session_write_close();
    header('Cache-Control: no-store');
}
