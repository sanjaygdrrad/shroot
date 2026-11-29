<?php
declare(strict_types=1);

namespace Shroot;

use PDO;

/** One PDO connection per request, with safe defaults (exceptions, real prepared statements, UTF-8). */
final class Db
{
    /** @var array<string, PDO> one connection per DSN + user, so different settings never share one */
    private static array $pool = [];

    /** @param array{dsn: string, user: string, password: string} $cfg */
    public static function connect(array $cfg): PDO
    {
        $key = $cfg['dsn'] . '|' . $cfg['user'];
        if (!isset(self::$pool[$key])) {
            $pdo = new PDO($cfg['dsn'], $cfg['user'], $cfg['password'], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
            $pdo->exec('SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci');
            $pdo->exec("SET time_zone = '+00:00'");        // all times stored in UTC
            self::$pool[$key] = $pdo;
        }
        return self::$pool[$key];
    }
}
