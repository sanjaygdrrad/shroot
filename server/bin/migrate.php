<?php
declare(strict_types=1);

// Apply new database migrations:  php bin/migrate.php
// Run by the deploy after the files are copied; safe to run any number of times.
require dirname(__DIR__) . '/src/bootstrap.php';

$applied = (new Shroot\Migrator(Shroot\Db::connect(shroot_config()['db']), dirname(__DIR__) . '/migrations'))->run();
echo $applied ? 'Applied: ' . implode(', ', $applied) . PHP_EOL : 'Database is up to date.' . PHP_EOL;
