<?php
declare(strict_types=1);

namespace Shroot;

use PDO;

/**
 * Applies migrations/NNN_name.sql in order, once each, and records them in schema_migrations.
 * Each file holds statements separated by a line containing only ";". Never edit an applied file:
 * add a new one.
 */
final class Migrator
{
    public function __construct(private PDO $pdo, private string $dir)
    {
    }

    /** @return list<string> the migrations applied by this run */
    public function run(): array
    {
        $this->pdo->exec('CREATE TABLE IF NOT EXISTS schema_migrations (
            name VARCHAR(190) NOT NULL PRIMARY KEY,
            applied_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
        $done = $this->pdo->query('SELECT name FROM schema_migrations')->fetchAll(PDO::FETCH_COLUMN);
        $files = glob($this->dir . '/*.sql') ?: [];
        sort($files);
        $applied = [];
        foreach ($files as $file) {
            $name = basename($file);
            if (!preg_match('/^\d{3}_[a-z0-9_]+\.sql$/', $name) || in_array($name, $done, true)) {
                continue;
            }
            foreach (preg_split('/^\s*;\s*$/m', (string) file_get_contents($file)) as $sql) {
                if (trim($sql) !== '') {
                    $this->pdo->exec($sql);       // MySQL commits DDL itself, so no wrapping transaction
                }
            }
            $stmt = $this->pdo->prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, UTC_TIMESTAMP())');
            $stmt->execute([$name]);
            $applied[] = $name;
        }
        return $applied;
    }
}
