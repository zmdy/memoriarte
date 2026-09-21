<?php
/**
 * db.php — PDO SQLite connection + schema bootstrap. Safe to include on
 * every request: CREATE TABLE IF NOT EXISTS only runs the actual DDL once.
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

function criador_db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    if (!is_dir(CRIADOR_DATA_DIR)) {
        mkdir(CRIADOR_DATA_DIR, 0775, true);
    }

    $pdo = new PDO('sqlite:' . CRIADOR_DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS clients (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            name       TEXT NOT NULL,
            token      TEXT NOT NULL UNIQUE,
            notes      TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )
    ');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS client_formats (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id   INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            format_key  TEXT NOT NULL,
            quantity    INTEGER NOT NULL,
            sort_order  INTEGER NOT NULL DEFAULT 0
        )
    ');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS photos (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id      INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            format_id      INTEGER NOT NULL REFERENCES client_formats(id) ON DELETE CASCADE,
            filename       TEXT NOT NULL,
            original_name  TEXT,
            caption        TEXT,
            align          TEXT NOT NULL DEFAULT \'center center\',
            width_px       INTEGER,
            height_px      INTEGER,
            dpi            REAL,
            quality_label  TEXT,
            uploaded_at    TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )
    ');

    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_client_formats_client ON client_formats(client_id)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_photos_client ON photos(client_id)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_photos_format ON photos(format_id)');

    return $pdo;
}
