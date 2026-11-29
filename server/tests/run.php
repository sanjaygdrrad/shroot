<?php
declare(strict_types=1);

// Server tests, no dependencies:  php tests/run.php
// Needs a MySQL/MariaDB test database: the app connects with SHROOT_TEST_USER / _PASSWORD (same privileges as
// production), and SHROOT_TEST_ADMIN_USER / _PASSWORD is used only to wipe the tables before the run.
// WARNING: drops every table in that database first. Never point it at the live database.
require dirname(__DIR__) . '/src/bootstrap.php';

use Shroot\{App, Db, Http, Migrator};

$db = ['dsn' => getenv('SHROOT_TEST_DSN') ?: 'mysql:host=127.0.0.1;dbname=shroot_test;charset=utf8mb4',
       'user' => getenv('SHROOT_TEST_USER') ?: 'shroot_test', 'password' => getenv('SHROOT_TEST_PASSWORD') ?: ''];
if (!str_contains($db['dsn'], 'test')) {
    fwrite(STDERR, "Refusing to run: the test database name must contain 'test'.\n");
    exit(2);
}
$config = ['db' => $db, 'secret' => str_repeat('ab', 32), 'allowed_origins' => ['https://sanjaygdrrad.github.io'],
           'app_url' => 'https://sanjaygdrrad.github.io/shroot/', 'debug' => false];

$failed = 0; $passed = 0;
function check(string $name, bool $ok, string $detail = ''): void
{
    global $failed, $passed;
    $ok ? $passed++ : $failed++;
    echo ($ok ? '  ok    ' : '  FAIL  ') . $name . ($ok || $detail === '' ? '' : "  ($detail)") . PHP_EOL;
}

// --- fresh database: wiped with an admin login, because the app's user (like production) may not DROP ---
$admin = new PDO($db['dsn'], getenv('SHROOT_TEST_ADMIN_USER') ?: 'root', getenv('SHROOT_TEST_ADMIN_PASSWORD') ?: '',
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$admin->exec('SET FOREIGN_KEY_CHECKS = 0');
foreach ($admin->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $t) {
    $admin->exec('DROP TABLE `' . $t . '`');
}
$admin->exec('SET FOREIGN_KEY_CHECKS = 1');
$admin = null;
$pdo = Db::connect($db);          // everything below runs with the restricted user

echo "Migrations\n";
$m = new Migrator($pdo, dirname(__DIR__) . '/migrations');
check('first run applies 001_accounts.sql', $m->run() === ['001_accounts.sql']);
check('second run applies nothing', $m->run() === []);
$tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
sort($tables);
check('tables created', $tables === ['institutions', 'login_tokens', 'schema_migrations', 'sessions', 'users'], implode(',', $tables));
$pdo->exec("INSERT INTO users (email, created_at) VALUES ('a@example.org', UTC_TIMESTAMP())");
$dup = false;
try { $pdo->exec("INSERT INTO users (email, created_at) VALUES ('a@example.org', UTC_TIMESTAMP())"); } catch (PDOException) { $dup = true; }
check('emails are unique', $dup);
check('new users are students by default', $pdo->query("SELECT role FROM users WHERE email='a@example.org'")->fetchColumn() === 'student');

echo "Health and routing\n";
$app = new App($config, $pdo);
$r = $app->handle(new Http('GET', '/v1/health', ['origin' => 'https://sanjaygdrrad.github.io']));
check('health 200 with database', $r->status === 200 && $r->data['ok'] === true && $r->data['database'] === 'ok');
check('CORS allows the Shroot page', ($r->headers['Access-Control-Allow-Origin'] ?? '') === 'https://sanjaygdrrad.github.io');
$r = $app->handle(new Http('GET', '/v1/health', ['origin' => 'https://evil.example']));
check('CORS refuses other pages', !isset($r->headers['Access-Control-Allow-Origin']));
$r = $app->handle(new Http('OPTIONS', '/v1/anything', ['origin' => 'https://sanjaygdrrad.github.io']));
check('preflight answered with 204', $r->status === 204 && isset($r->headers['Access-Control-Allow-Methods']));
$r = $app->handle(new Http('GET', '/v1/nope'));
check('unknown route is 404', $r->status === 404 && $r->data['error'] === 'not_found');
$down = new App(['db' => ['dsn' => 'mysql:host=127.0.0.1;port=1;dbname=x', 'user' => 'x', 'password' => 'x']] + $config);
$r = $down->handle(new Http('GET', '/v1/health'));
check('health 503 when the database is down, without details', $r->status === 503 && $r->data['database'] === 'unavailable'
    && !str_contains(json_encode($r->data), 'SQLSTATE'));

echo PHP_EOL . "$passed passed, $failed failed" . PHP_EOL;
exit($failed ? 1 : 0);
