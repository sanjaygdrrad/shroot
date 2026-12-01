<?php
declare(strict_types=1);

namespace Shroot;

use PDO;
use RuntimeException;

/**
 * A plain SQL dump of the Shroot database, gzipped, made with the app's own restricted database user (no
 * mysqldump, no LOCK TABLES privilege needed: one consistent InnoDB snapshot). Old backups are removed.
 * Restore: import the .sql.gz in phpMyAdmin, or  gunzip -c FILE | mysql DBNAME
 */
final class Backup
{
    public const PREFIX = 'shroot-';
    private const ROWS_PER_INSERT = 200;

    public function __construct(private PDO $db, private string $dir, private int $keepDays = 14)
    {
    }

    /** @return array{file: string, tables: int, rows: int, bytes: int, removed: list<string>} */
    public function run(?int $now = null): array
    {
        $now ??= time();
        if (!is_dir($this->dir) && !mkdir($this->dir, 0700, true) && !is_dir($this->dir)) {
            throw new RuntimeException('cannot create backup folder');
        }
        @chmod($this->dir, 0700);
        $file = $this->dir . '/' . self::PREFIX . gmdate('Ymd-His', $now) . '.sql.gz';
        $tmp = $file . '.part';
        $gz = gzopen($tmp, 'wb6');
        if ($gz === false) {
            throw new RuntimeException('cannot write backup file');
        }
        @chmod($tmp, 0600);
        $tables = 0;
        $rows = 0;
        try {
            $this->db->exec('SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ');
            $this->db->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');
            $name = (string) $this->db->query('SELECT DATABASE()')->fetchColumn();
            gzwrite($gz, "-- Shroot database backup\n-- Database: $name\n-- Made (UTC): " . gmdate('Y-m-d H:i:s', $now) . "\n"
                . "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n");
            foreach ($this->db->query('SHOW FULL TABLES WHERE Table_type = \'BASE TABLE\'')->fetchAll(PDO::FETCH_NUM) as [$table]) {
                $tables++;
                $create = $this->db->query('SHOW CREATE TABLE `' . $table . '`')->fetch(PDO::FETCH_NUM)[1];
                gzwrite($gz, "DROP TABLE IF EXISTS `$table`;\n$create;\n");
                $st = $this->db->query('SELECT * FROM `' . $table . '`', PDO::FETCH_ASSOC);
                $batch = [];
                $cols = null;
                foreach ($st as $row) {
                    $cols ??= '(`' . implode('`, `', array_keys($row)) . '`)';
                    $batch[] = '(' . implode(', ', array_map(fn ($v) => $v === null ? 'NULL' : $this->db->quote((string) $v), $row)) . ')';
                    $rows++;
                    if (count($batch) === self::ROWS_PER_INSERT) {
                        gzwrite($gz, "INSERT INTO `$table` $cols VALUES\n" . implode(",\n", $batch) . ";\n");
                        $batch = [];
                    }
                }
                if ($batch) {
                    gzwrite($gz, "INSERT INTO `$table` $cols VALUES\n" . implode(",\n", $batch) . ";\n");
                }
                gzwrite($gz, "\n");
            }
            gzwrite($gz, "SET FOREIGN_KEY_CHECKS = 1;\n-- End of backup\n");
            $this->db->exec('COMMIT');
        } catch (\Throwable $e) {
            gzclose($gz);
            @unlink($tmp);
            throw $e;
        }
        gzclose($gz);
        rename($tmp, $file);                 // only complete backups get the final name
        return ['file' => $file, 'tables' => $tables, 'rows' => $rows, 'bytes' => (int) filesize($file),
            'removed' => $this->prune($now)];
    }

    /** Remove backups older than keepDays, but always keep the newest three. @return list<string> */
    public function prune(?int $now = null): array
    {
        $now ??= time();
        $files = glob($this->dir . '/' . self::PREFIX . '*.sql.gz') ?: [];
        rsort($files);                      // names sort by date: newest first
        $removed = [];
        foreach (array_slice($files, 3) as $f) {
            if (preg_match('/' . self::PREFIX . '(\d{8}-\d{6})\.sql\.gz$/', $f, $m)) {
                $made = \DateTimeImmutable::createFromFormat('Ymd-His', $m[1], new \DateTimeZone('UTC'));
                if ($made && $made->getTimestamp() < $now - $this->keepDays * 86400 && unlink($f)) {
                    $removed[] = basename($f);
                }
            }
        }
        return $removed;
    }
}
