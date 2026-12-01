<?php
declare(strict_types=1);

// Loads configuration and the small set of classes the API uses. No Composer, no framework:
// everything runs on plain shared hosting with PHP 8.3.

const SHROOT_API_VERSION = '0.5.0';

spl_autoload_register(static function (string $class): void {
    $prefix = 'Shroot\\';
    if (str_starts_with($class, $prefix)) {
        $file = __DIR__ . '/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
        if (is_file($file)) {
            require $file;
        }
    }
});

/** @return array<string, mixed> */
function shroot_config(?string $path = null): array
{
    static $config = null;
    if ($config !== null && $path === null) {
        return $config;
    }
    $path ??= getenv('SHROOT_CONFIG') ?: dirname(__DIR__) . '/config.php';
    if (!is_file($path)) {
        throw new RuntimeException('Server configuration missing: copy config.example.php to config.php');
    }
    $config = require $path;
    return $config;
}
