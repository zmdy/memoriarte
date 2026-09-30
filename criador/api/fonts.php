<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/functions.php';
$pdo = criador_db();
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') json_response(['fonts' => get_fonts($pdo)]);
if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    $old = get_font($pdo, $id);
    if (!$old) json_error('Fonte não encontrada.', 404);
    $pdo->beginTransaction();
    $pdo->prepare('UPDATE photos SET font_id = NULL WHERE font_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM fonts WHERE id = ?')->execute([$id]);
    $pdo->commit();
    if ($old['file_name']) @unlink(CRIADOR_UPLOADS_DIR . '/fonts/' . basename($old['file_name']));
    json_response(['ok' => true]);
}
if (!in_array($method, ['POST', 'PUT'], true)) json_error('Método não suportado.', 405);
$body = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') ? $_POST : json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) json_error('Dados inválidos.');
$id = (int) ($body['id'] ?? 0);
$old = $id ? get_font($pdo, $id) : null;
if ($id && !$old) json_error('Fonte não encontrada.', 404);
$name = trim((string) ($body['name'] ?? ''));
$query = trim((string) ($body['google_query'] ?? ''));
if ($name === '' || mb_strlen($name) > 100) json_error('Informe um nome de até 100 caracteres.');
$fileName = $old['file_name'] ?? null;
$family = $old['font_family'] ?? "'Caveat', cursive";
$uploaded = $_FILES['font_file'] ?? null;
$newFile = null;
if ($uploaded && $uploaded['error'] !== UPLOAD_ERR_NO_FILE) {
    if ($uploaded['error'] !== UPLOAD_ERR_OK) json_error('Falha no upload. Limite: 5 MB (ou o limite do servidor).');
    if ($uploaded['size'] > 5 * 1024 * 1024) json_error('A fonte deve ter no máximo 5 MB.');
    $ext = strtolower(pathinfo($uploaded['name'], PATHINFO_EXTENSION));
    $magic = file_get_contents($uploaded['tmp_name'], false, null, 0, 4);
    $signatures = ['ttf' => "\x00\x01\x00\x00", 'woff' => 'wOFF', 'woff2' => 'wOF2'];
    if (!isset($signatures[$ext]) || $magic !== $signatures[$ext]) json_error('Envie uma fonte TTF, WOFF ou WOFF2 válida.');
    $fileName = bin2hex(random_bytes(16)) . '.' . $ext;
    $dir = client_upload_dir('fonts');
    if (!move_uploaded_file($uploaded['tmp_name'], $dir . '/' . $fileName)) json_error('Não foi possível salvar a fonte.', 500);
    $newFile = $dir . '/' . $fileName;
    $family = "'Uploaded_" . pathinfo($fileName, PATHINFO_FILENAME) . "', cursive";
    $query = '';
} elseif ($query !== '') {
    if (!preg_match('/^[a-zA-Z0-9 +:-]+(?:@[0-9.,;]+)?$/', $query)) json_error('Informe apenas o nome do Google Fonts (ex.: Dancing Script).');
    $fontName = str_replace('+', ' ', explode(':', $query)[0]);
    $family = "'" . $fontName . "', cursive";
    $query = str_replace(' ', '+', $query);
    $fileName = null;
} elseif (!$fileName) {
    // New blank rows retain the default until the administrator selects a source.
    $query = 'Caveat:wght@600;700';
    $family = "'Caveat', cursive";
}
try {
    if ($id) {
        $pdo->prepare('UPDATE fonts SET name=?, font_family=?, google_query=?, file_name=? WHERE id=?')->execute([$name,$family,$query ?: null,$fileName,$id]);
    } else {
        $order = (int) $pdo->query('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM fonts')->fetchColumn();
        $pdo->prepare('INSERT INTO fonts(name,font_family,google_query,file_name,sort_order) VALUES(?,?,?,?,?)')->execute([$name,$family,$query ?: null,$fileName,$order]);
        $id = (int) $pdo->lastInsertId();
    }
} catch (Throwable $e) {
    if ($newFile) @unlink($newFile);
    json_error('Não foi possível salvar a fonte.', 500);
}
if ($old && $old['file_name'] && $old['file_name'] !== $fileName) @unlink(CRIADOR_UPLOADS_DIR . '/fonts/' . basename($old['file_name']));
json_response(['font' => get_font($pdo, $id)], $old ? 200 : 201);
