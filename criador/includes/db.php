<?php
/**
 * db.php — PDO SQLite connection + schema bootstrap. Safe to include on
 * every request: CREATE TABLE IF NOT EXISTS only runs the actual DDL once,
 * and the two seed banks (format_templates, fonts) are only inserted the
 * first time their table is empty.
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
        CREATE TABLE IF NOT EXISTS format_templates (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            name             TEXT NOT NULL,
            card_width_mm    REAL NOT NULL,
            card_height_mm   REAL NOT NULL,
            border_top_mm    REAL NOT NULL DEFAULT 0,
            border_right_mm  REAL NOT NULL DEFAULT 0,
            border_bottom_mm REAL NOT NULL DEFAULT 0,
            border_left_mm   REAL NOT NULL DEFAULT 0,
            has_caption      INTEGER NOT NULL DEFAULT 0,
            sort_order       INTEGER NOT NULL DEFAULT 0,
            created_at       TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )
    ');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS fonts (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            name         TEXT NOT NULL,
            font_family  TEXT NOT NULL,
            google_query TEXT,
            sort_order   INTEGER NOT NULL DEFAULT 0,
            created_at   TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )
    ');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS clients (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            name         TEXT NOT NULL,
            token        TEXT NOT NULL UNIQUE,
            order_id     TEXT,
            order_source TEXT,
            notes        TEXT,
            created_at   TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )
    ');
    migrate_add_column($pdo, 'clients', 'order_id', 'TEXT');
    migrate_add_column($pdo, 'clients', 'order_source', 'TEXT');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS client_formats (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id           INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            format_template_id  INTEGER NOT NULL REFERENCES format_templates(id),
            quantity            INTEGER NOT NULL,
            sort_order          INTEGER NOT NULL DEFAULT 0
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
            font_id        INTEGER REFERENCES fonts(id),
            caption_color  TEXT NOT NULL DEFAULT \'' . DEFAULT_CAPTION_COLOR . '\',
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

    migrate_add_column($pdo, 'fonts', 'file_name', 'TEXT');
    $pdo->exec("CREATE TABLE IF NOT EXISTS integration_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE, prefix TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_used_at TEXT, revoked_at TEXT
    )");
    seed_format_templates($pdo);
    seed_fonts($pdo);

    return $pdo;
}

/**
 * Adds a column to an existing table if it isn't there yet — lets an
 * existing dev/production DB pick up new fields without re-creating it
 * (CREATE TABLE IF NOT EXISTS only runs for a brand-new database).
 */
function migrate_add_column(PDO $pdo, string $table, string $column, string $definition): void
{
    $stmt = $pdo->query("PRAGMA table_info($table)");
    foreach ($stmt->fetchAll() as $col) {
        if ($col['name'] === $column) {
            return;
        }
    }
    $pdo->exec("ALTER TABLE $table ADD COLUMN $column $definition");
}

function seed_format_templates(PDO $pdo): void
{
    $count = (int) $pdo->query('SELECT COUNT(*) FROM format_templates')->fetchColumn();
    if ($count > 0) {
        return;
    }
    $stmt = $pdo->prepare(
        'INSERT INTO format_templates
         (name, card_width_mm, card_height_mm, border_top_mm, border_right_mm, border_bottom_mm, border_left_mm, has_caption, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach (DEFAULT_FORMAT_TEMPLATES as $i => $t) {
        $stmt->execute([
            $t['name'], $t['card_width_mm'], $t['card_height_mm'],
            $t['border_top_mm'], $t['border_right_mm'], $t['border_bottom_mm'], $t['border_left_mm'],
            $t['has_caption'], $i,
        ]);
    }
}

function seed_fonts(PDO $pdo): void
{
    $count = (int) $pdo->query('SELECT COUNT(*) FROM fonts')->fetchColumn();
    if ($count > 0) {
        return;
    }
    $stmt = $pdo->prepare('INSERT INTO fonts (name, font_family, google_query, sort_order) VALUES (?, ?, ?, ?)');
    foreach (DEFAULT_FONTS as $i => $f) {
        $stmt->execute([$f['name'], $f['font_family'], $f['google_query'], $i]);
    }
}
