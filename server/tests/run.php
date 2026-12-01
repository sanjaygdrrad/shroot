<?php
declare(strict_types=1);

// Server tests, no dependencies:  php tests/run.php
// Needs a MySQL/MariaDB test database: the app connects with SHROOT_TEST_USER / _PASSWORD (same privileges as
// production), and SHROOT_TEST_ADMIN_USER / _PASSWORD is used only to wipe the tables before the run.
// WARNING: drops every table in that database first. Never point it at the live database.
require dirname(__DIR__) . '/src/bootstrap.php';

use Shroot\{App, Backup, Db, Http, Mailer, Migrator};

$db = ['dsn' => getenv('SHROOT_TEST_DSN') ?: 'mysql:host=127.0.0.1;dbname=shroot_test;charset=utf8mb4',
       'user' => getenv('SHROOT_TEST_USER') ?: 'shroot_test', 'password' => getenv('SHROOT_TEST_PASSWORD') ?: ''];
if (!str_contains($db['dsn'], 'test')) {
    fwrite(STDERR, "Refusing to run: the test database name must contain 'test'.\n");
    exit(2);
}
$outbox = sys_get_temp_dir() . '/shroot-test-outbox-' . getmypid();
$config = ['db' => $db, 'secret' => str_repeat('ab', 32), 'allowed_origins' => ['https://sanjaygdrrad.github.io'],
           'app_url' => 'https://sanjaygdrrad.github.io/shroot/', 'debug' => false, 'check_mx' => false,
           'mail' => ['from' => 'no-reply@sanzay.com.np', 'from_name' => 'Shroot · स्रोत', 'outbox' => $outbox]];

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
check('first run applies all migrations', $m->run() === ['001_accounts.sql', '002_rate_limits.sql', '003_reports.sql']);
check('second run applies nothing', $m->run() === []);
$tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
sort($tables);
check('tables created', $tables === ['institutions', 'login_tokens', 'rate_limits', 'reports', 'schema_migrations', 'sessions', 'users'], implode(',', $tables));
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

echo "Sign-in by email link\n";
$app = new App($config, $pdo, new Mailer($config['mail']));
$post = static fn (string $path, array $body, array $h = []) => $app->handle(new Http('POST', $path,
    $h + ['content-type' => 'application/json', 'origin' => 'https://sanjaygdrrad.github.io'], json_encode($body), '203.0.113.7'));
$get = static fn (string $path, array $h = []) => $app->handle(new Http('GET', $path, $h, '', '203.0.113.7'));
$lastMail = static function () use ($outbox): string {
    $files = glob($outbox . '/*.eml') ?: [];
    sort($files);
    return $files ? quoted_printable_decode((string) file_get_contents(end($files))) : '';   // as a mail app shows it
};
$rawMail = static function () use ($outbox): string {
    $files = glob($outbox . '/*.eml') ?: [];
    sort($files);
    return $files ? (string) file_get_contents(end($files)) : '';
};
$tokenFrom = static fn (string $eml): string => preg_match('/#signin=([A-Za-z0-9_-]{43})/', $eml, $m) ? $m[1] : '';

check('POST without JSON is refused', $app->handle(new Http('POST', '/v1/auth/request', ['content-type' => 'application/x-www-form-urlencoded'], 'email=a@b.org'))->status === 415);
check('invalid email is refused', $post('/v1/auth/request', ['email' => 'not-an-email'])->status === 422);
$r = $post('/v1/auth/request', ['email' => '  Student@Example.ORG ']);
check('link requested', $r->status === 200 && $r->data === ['ok' => true]);
check('CORS header on POST', ($r->headers['Access-Control-Allow-Origin'] ?? '') === 'https://sanjaygdrrad.github.io');
$eml = $lastMail();
$token = $tokenFrom($eml);
check('email sent to the lower-cased address with a page link', str_contains($eml, 'To: <student@example.org>')
    && str_contains($eml, 'https://sanjaygdrrad.github.io/shroot/#signin=' . $token) && strlen($token) === 43);
check('every line within the 998-character SMTP limit', max(array_map('strlen', explode("\r\n", $rawMail()))) <= 998);
check('no raw token stored', (int) $pdo->query("SELECT COUNT(*) FROM login_tokens WHERE token_hash = " . $pdo->quote($token))->fetchColumn() === 0
    && (int) $pdo->query('SELECT COUNT(*) FROM login_tokens')->fetchColumn() === 1);

$r = $post('/v1/auth/verify', ['token' => $token, 'lang' => 'ne'], ['user-agent' => 'TestBrowser/1.0']);
$session = (string) ($r->data['session'] ?? '');
check('link signs in and returns a session', $r->status === 200 && strlen($session) === 43
    && $r->data['user']['email'] === 'student@example.org' && $r->data['user']['role'] === 'student' && $r->data['user']['lang'] === 'ne');
check('no internal ids exposed', !array_key_exists('id', $r->data['user']));
check('no raw session key stored', (int) $pdo->query('SELECT COUNT(*) FROM sessions WHERE token_hash = ' . $pdo->quote($session))->fetchColumn() === 0);
check('a link works only once', $post('/v1/auth/verify', ['token' => $token])->status === 400);
check('made-up token refused', $post('/v1/auth/verify', ['token' => str_repeat('A', 43)])->status === 400);
check('malformed token refused', $post('/v1/auth/verify', ['token' => "x' OR 1=1 --"])->status === 400);
$expired = str_repeat('E', 43);
$pdo->prepare('INSERT INTO login_tokens (email, token_hash, created_at, expires_at) VALUES (?, ?, UTC_TIMESTAMP() - INTERVAL 20 MINUTE, UTC_TIMESTAMP() - INTERVAL 5 MINUTE)')
    ->execute(['late@example.org', hash_hmac('sha256', $expired, $config['secret'])]);
check('expired link refused', $post('/v1/auth/verify', ['token' => $expired])->status === 400);

$auth = ['authorization' => 'Bearer ' . $session];
$r = $get('/v1/me', $auth);
check('profile with session', $r->status === 200 && $r->data['user']['email'] === 'student@example.org');
check('profile without session is 401', $get('/v1/me')->status === 401);
check('profile with wrong session is 401', $get('/v1/me', ['authorization' => 'Bearer ' . str_repeat('Z', 43)])->status === 401);
$r = $post('/v1/me', ['name' => "  Asha\u{0007} Gurung  ", 'university' => 'Pokhara University', 'level' => 'master', 'lang' => 'en'], $auth);
check('profile updated and cleaned', $r->status === 200 && $r->data['user']['name'] === 'Asha  Gurung' && $r->data['user']['level'] === 'master'
    && $r->data['user']['university'] === 'Pokhara University' && $r->data['user']['lang'] === 'en');
check('invalid level refused', $post('/v1/me', ['level' => 'professor'], $auth)->status === 422);
check('long names are shortened', mb_strlen((string) $post('/v1/me', ['name' => str_repeat('न', 300)], $auth)->data['user']['name']) === 120);

$post('/v1/auth/request', ['email' => 'student@example.org']);
$r = $post('/v1/auth/verify', ['token' => $tokenFrom($lastMail())]);
check('signing in again keeps the same account', $r->status === 200 && $r->data['user']['level'] === 'master'
    && (int) $pdo->query("SELECT COUNT(*) FROM users WHERE email = 'student@example.org'")->fetchColumn() === 1);
check('sign out', $post('/v1/auth/logout', [], $auth)->status === 200);
check('signed-out session no longer works', $get('/v1/me', $auth)->status === 401);
check('the other session still works', $get('/v1/me', ['authorization' => 'Bearer ' . $r->data['session']])->status === 200);

$a = $post('/v1/auth/request', ['email' => 'student@example.org']);
$b = $post('/v1/auth/request', ['email' => 'brand-new@example.org']);
check('same answer for existing and new emails', $a->status === $b->status && $a->data === $b->data);
$post('/v1/auth/request', ['email' => 'limit@example.org', 'lang' => 'ne']);
$ne = $lastMail();
check('Nepali email', str_contains($ne, 'साइन इन') && str_contains($ne, '&lang=ne') && str_contains($ne, '=?UTF-8?'));
$post('/v1/auth/request', ['email' => 'limit@example.org']);
$post('/v1/auth/request', ['email' => 'limit@example.org']);
check('4th link in an hour for one email is refused', $post('/v1/auth/request', ['email' => 'limit@example.org'])->status === 429);
check('rate-limit table holds no emails', (int) $pdo->query("SELECT COUNT(*) FROM rate_limits WHERE bucket LIKE '%@%'")->fetchColumn() === 0);

$broken = new App(['mail' => ['from' => 'no-reply@sanzay.com.np', 'smtp' => ['host' => '127.0.0.1', 'port' => 1, 'secure' => '', 'user' => 'x', 'pass' => 'x']]] + $config, $pdo);
$r = $broken->handle(new Http('POST', '/v1/auth/request', ['content-type' => 'application/json'], json_encode(['email' => 'x@example.org']), '198.51.100.1'));
check('mail failure is reported, without details', $r->status === 503 && $r->data['error'] === 'mail_failed' && $r->data['message'] === '');

echo "Report history\n";
$signIn = static function (string $email) use ($post, $lastMail, $tokenFrom): array {
    $post('/v1/auth/request', ['email' => $email]);
    return ['authorization' => 'Bearer ' . $post('/v1/auth/verify', ['token' => $tokenFrom($lastMail())])->data['session']];
};
$asha = $signIn('asha@example.org');
$bina = $signIn('bina@example.org');
$summary = ['fingerprint' => str_repeat('a1', 32), 'lang' => 'ne', 'shroot_version' => '0.8.0', 'words' => 5123, 'similarity' => 12.34,
    'quoted' => 4, 'sources_compared' => 7, 'references_total' => 42, 'reference_problems' => 3, 'citation_issues' => 2,
    'style_suggestions' => 5, 'integrity_warnings' => 0];
check('saving needs sign-in', $post('/v1/reports', $summary)->status === 401);
$r = $post('/v1/reports', $summary, $asha);
$id = (string) ($r->data['report']['id'] ?? '');
check('report saved', $r->status === 201 && strlen($id) === 16 && $r->data['report']['similarity'] === 12.3 && $r->data['report']['words'] === 5123);
check('no internal ids or user ids in the answer', !array_key_exists('user_id', $r->data['report']) && preg_match('/^[A-Za-z0-9]{16}$/', $id) === 1);
foreach (['fingerprint' => 'not-a-hash', 'similarity' => 140, 'words' => -5, 'lang' => 'fr', 'shroot_version' => '<b>x</b>',
          'citation_issues' => 'many', 'reference_problems' => 2.5] as $k => $bad) {
    check("invalid $k refused", $post('/v1/reports', [$k => $bad] + $summary, $asha)->status === 422);
}
$cols = $pdo->query('SHOW COLUMNS FROM reports')->fetchAll(PDO::FETCH_COLUMN);
check('the table has no column for text or file names', !array_intersect($cols, ['text', 'title', 'file_name', 'filename', 'name', 'body']));
$list = $get('/v1/reports', $asha)->data['reports'] ?? [];
check('history lists the report', count($list) === 1 && $list[0]['id'] === $id && $list[0]['fingerprint'] === str_repeat('a1', 32));
check("another student can't see it", ($get('/v1/reports', $bina)->data['reports'] ?? null) === []);
check("another student can't delete it", $post('/v1/reports/delete', ['id' => $id], $bina)->status === 404
    && count($get('/v1/reports', $asha)->data['reports']) === 1);
check('the owner can delete it', $post('/v1/reports/delete', ['id' => $id], $asha)->status === 200
    && $get('/v1/reports', $asha)->data['reports'] === []);
$uid = (int) $pdo->query("SELECT id FROM users WHERE email = 'asha@example.org'")->fetchColumn();
$ins = $pdo->prepare("INSERT INTO reports (public_id, user_id, created_at, lang, fingerprint, shroot_version, words, similarity, quoted,
    sources_compared, references_total, reference_problems, citation_issues, style_suggestions, integrity_warnings)
    VALUES (?, ?, UTC_TIMESTAMP() - INTERVAL 2 HOUR - INTERVAL ? SECOND, 'en', ?, '0.8.0', 100, 1, 0, 0, 0, 0, 0, 0, 0)");
for ($i = 0; $i < 200; $i++) {
    $ins->execute([sprintf('old%013d', $i), $uid, $i, str_repeat('b2', 32)]);
}
$post('/v1/reports', $summary, $asha);
check('at most 200 kept: the oldest is dropped', (int) $pdo->query("SELECT COUNT(*) FROM reports WHERE user_id = $uid")->fetchColumn() === 200
    && (int) $pdo->query("SELECT COUNT(*) FROM reports WHERE public_id = 'old0000000000199'")->fetchColumn() === 0);
$pdo->exec("DELETE FROM users WHERE email = 'bina@example.org'");
check('deleting an account deletes its reports and sessions', (int) $pdo->query(
    "SELECT COUNT(*) FROM sessions s LEFT JOIN users u ON u.id = s.user_id WHERE u.id IS NULL")->fetchColumn() === 0);

echo "Download my data and delete my account\n";
$chandra = $signIn('Chandra@Example.org');
$post('/v1/me', ['name' => 'Chandra Rai', 'university' => 'Pokhara University', 'level' => 'master', 'lang' => 'ne'], $chandra);
$post('/v1/reports', $summary, $chandra);
$post('/v1/reports', ['similarity' => 3.5] + $summary, $chandra);
$chandraPhone = $signIn('chandra@example.org');
check('export needs sign-in', $get('/v1/me/export')->status === 401);
$r = $get('/v1/me/export', $chandra);
$x = $r->data['export'] ?? [];
check('export has the profile', $r->status === 200 && ($x['account']['email'] ?? '') === 'chandra@example.org'
    && $x['account']['name'] === 'Chandra Rai' && $x['account']['language'] === 'ne' && str_ends_with((string) $x['account']['created_at'], 'Z'));
check('export has every report', count($x['reports'] ?? []) === 2 && $x['reports'][0]['similarity'] === 3.5);
check('export lists both signed-in browsers, marking this one', count($x['signed_in_browsers'] ?? []) === 2
    && count(array_filter($x['signed_in_browsers'], static fn ($s) => $s['this_browser'])) === 1);
$json = json_encode($x);
check('export has no internal ids or hashes', !preg_match('/"(user_id|id|token_hash|session_id)":\s*\d/', $json)
    && !preg_match('/[0-9a-f]{64}/', str_replace(str_repeat('a1', 32), '', $json)));
check("another student's export doesn't include them", !str_contains(json_encode($get('/v1/me/export', $asha)->data), 'chandra'));

check('delete needs sign-in', $post('/v1/me/delete', ['confirm_email' => 'chandra@example.org'])->status === 401);
check('delete refused without the email typed', $post('/v1/me/delete', [], $chandra)->status === 422);
check('delete refused with a different email', $post('/v1/me/delete', ['confirm_email' => 'asha@example.org'], $chandra)->status === 422
    && (int) $pdo->query("SELECT COUNT(*) FROM users WHERE email = 'chandra@example.org'")->fetchColumn() === 1);
$post('/v1/auth/request', ['email' => 'chandra@example.org']);          // an unused link waiting
$r = $post('/v1/me/delete', ['confirm_email' => '  CHANDRA@example.org '], $chandra);
check('delete works with the email typed (any case, spaces)', $r->status === 200 && $r->data['deleted'] === ['reports' => 2, 'signed_in_browsers' => 2]);
$left = static fn (string $q): int => (int) $pdo->query($q)->fetchColumn();
check('nothing left: user, reports, sessions, sign-in links', $left("SELECT COUNT(*) FROM users WHERE email = 'chandra@example.org'") === 0
    && $left('SELECT COUNT(*) FROM reports r LEFT JOIN users u ON u.id = r.user_id WHERE u.id IS NULL') === 0
    && $left('SELECT COUNT(*) FROM sessions s LEFT JOIN users u ON u.id = s.user_id WHERE u.id IS NULL') === 0
    && $left("SELECT COUNT(*) FROM login_tokens WHERE email = 'chandra@example.org'") === 0);
check('the other browser is signed out too', $get('/v1/me', $chandraPhone)->status === 401 && $get('/v1/me/export', $chandra)->status === 401);
$mail = $lastMail();
check('a notice email is sent in their language', str_contains($mail, 'chandra@example.org') && str_contains($mail, 'खाता, २ वटा प्रतिवेदनको सारांश')
    && str_contains($mail, 'मेटिए'));
check("other students' data is untouched", $left("SELECT COUNT(*) FROM users WHERE email = 'asha@example.org'") === 1
    && $left("SELECT COUNT(*) FROM reports r JOIN users u ON u.id = r.user_id WHERE u.email = 'asha@example.org'") === 200);
$pdo->exec('DELETE FROM rate_limits');                                // the test used up this hour's sign-in links
check('signing in again makes a fresh, empty account', ($get('/v1/reports', $signIn('chandra@example.org'))->data['reports'] ?? null) === []);

echo "Daily backup\n";
$snapshot = static function () use ($pdo): array {
    $out = [];
    foreach ($pdo->query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")->fetchAll(PDO::FETCH_NUM) as [$t]) {
        $out[$t] = $pdo->query("SELECT * FROM `$t` ORDER BY 1")->fetchAll(PDO::FETCH_ASSOC);
    }
    return $out;
};
$pdo->exec("UPDATE users SET name = 'O''Brien \\\\ \"quoted\"; DROP TABLE users; -- नेपाली' WHERE email = 'asha@example.org'");   // awkward text survives
$before = $snapshot();
$bdir = sys_get_temp_dir() . '/shroot-test-backups-' . getmypid();
$r = (new Backup($pdo, $bdir))->run();
check('backup made with the restricted database user', is_file($r['file']) && $r['tables'] === count($before) && $r['rows'] > 200);
check('backup file is private (600) and complete', (fileperms($r['file']) & 0777) === 0600 && !glob($bdir . '/*.part')
    && str_contains((string) gzdecode((string) file_get_contents($r['file'])), '-- End of backup'));
$pdo->exec("DELETE FROM users WHERE email = 'asha@example.org'");                  // something goes wrong…
$pdo->exec("INSERT INTO users (email, created_at) VALUES ('intruder@example.org', UTC_TIMESTAMP())");
$admin = new PDO($db['dsn'], getenv('SHROOT_TEST_ADMIN_USER') ?: 'root', getenv('SHROOT_TEST_ADMIN_PASSWORD') ?: '',
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$admin->exec((string) gzdecode((string) file_get_contents($r['file'])));           // …restore, as phpMyAdmin would
$admin = null;
check('restoring the backup brings every table back exactly', $snapshot() === $before);
// keep 14 days: older backups go, the newest three always stay
$day = 86400; $now = time();
foreach ([1, 5, 13, 15, 20, 40] as $age) {
    touch($bdir . '/shroot-' . gmdate('Ymd-His', $now - $age * $day) . '.sql.gz');
}
$removed = (new Backup($pdo, $bdir, 14))->prune($now);
check('backups older than 14 days are removed', count($removed) === 3 && count(glob($bdir . '/shroot-*.sql.gz')) === 4);
array_map('unlink', glob($bdir . '/*') ?: []);
foreach ([30, 40, 50, 60] as $age) {
    touch($bdir . '/shroot-' . gmdate('Ymd-His', $now - $age * $day) . '.sql.gz');
}
(new Backup($pdo, $bdir, 14))->prune($now);
check('…but the newest three are always kept (if the backup job stopped)', count(glob($bdir . '/shroot-*.sql.gz')) === 3);
array_map('unlink', glob($bdir . '/*') ?: []);
@rmdir($bdir);

array_map('unlink', glob($outbox . '/*.eml') ?: []);
@rmdir($outbox);

echo PHP_EOL . "$passed passed, $failed failed" . PHP_EOL;
exit($failed ? 1 : 0);
