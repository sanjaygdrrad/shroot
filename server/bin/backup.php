<?php
declare(strict_types=1);

// Daily database backup:  php bin/backup.php
// Run it from a cPanel cron job once a day. Backups go to ~/shroot-backups (outside the website folder,
// so the deploy never touches them and nobody can download them), and are kept for 14 days.
// Prints one line; exits 1 on failure, which makes cron email you.
require dirname(__DIR__) . '/src/bootstrap.php';

$config = shroot_config();
$dir = (string) ($config['backup']['dir'] ?? (dirname(__DIR__, 2) . '/shroot-backups'));
$keep = (int) ($config['backup']['keep_days'] ?? 14);
try {
    $r = (new Shroot\Backup(Shroot\Db::connect($config['db']), $dir, $keep))->run();
    printf("Backup ok: %s (%d tables, %d rows, %s KB)%s\n", basename($r['file']), $r['tables'], $r['rows'],
        number_format($r['bytes'] / 1024, 1), $r['removed'] ? '; removed ' . implode(', ', $r['removed']) : '');
} catch (Throwable $e) {
    fwrite(STDERR, 'Backup FAILED: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}
