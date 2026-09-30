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
function integration_admin_guard(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
    $expected = $_SESSION['integration_csrf'] ?? '';
    $received = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!$expected || !hash_equals($expected, $received)) json_error('Abra o dashboard para gerenciar as integrações.', 403);
    session_write_close();
    header('Cache-Control: no-store');
}
