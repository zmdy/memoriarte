<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/integrations.php';
integration_admin_guard();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') json_error('Método não suportado.', 405);
$files = array_map('basename', glob(CRIADOR_ROOT . '/logs/integracoes_*.txt') ?: []);
rsort($files);
$file = (string) ($_GET['file'] ?? ($files[0] ?? ''));
if ($file === '') json_response(['files' => [], 'content' => '', 'file' => '']);
if (!preg_match('/^integracoes_[0-9]{4}-W[0-9]{2}\.txt$/', $file) || !in_array($file, $files, true)) json_error('Arquivo de log inválido.', 404);
$path = CRIADOR_ROOT . '/logs/' . $file;
if (isset($_GET['download'])) {
    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $file . '"');
    readfile($path); exit;
}
$handle = fopen($path, 'rb');
$size = filesize($path);
if ($size > 128 * 1024) { fseek($handle, -128 * 1024, SEEK_END); fgets($handle); }
$content = stream_get_contents($handle); fclose($handle);
json_response(['files' => $files, 'file' => $file, 'content' => $content, 'truncated' => $size > 128 * 1024]);
