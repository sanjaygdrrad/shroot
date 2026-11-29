<?php
declare(strict_types=1);

namespace Shroot;

use PDO;

/**
 * Sign-in by email link, sessions and the user's own profile.
 *
 * - The emailed link opens the Shroot page (…/shroot/#signin=TOKEN); the page posts the token here.
 *   (Email scanners that "click" links to check them don't run the page's script, so they can't use it up.)
 * - Tokens and session keys are random 256-bit values; only an HMAC of each (keyed with config 'secret')
 *   is stored, so the database alone can't be used to sign in.
 * - Requesting a link answers the same way whether or not an account exists.
 */
final class Auth
{
    public const LINK_MINUTES = 15;
    public const SESSION_DAYS = 30;
    private const LEVELS = ['bachelor', 'master', 'mphil', 'phd', 'other'];

    /** @param array<string, mixed> $config */
    public function __construct(private PDO $db, private array $config, private Mailer $mailer, private string $ip)
    {
    }

    private function hash(string $value): string
    {
        return hash_hmac('sha256', $value, (string) $this->config['secret']);
    }

    private static function newToken(): string
    {
        return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    }

    /** Fixed-window counter; true while under the limit. Keys are hashed, so no emails or IPs are stored here. */
    private function allow(string $key, int $seconds, int $limit): bool
    {
        $window = gmdate('Y-m-d H:i:s', intdiv(time(), $seconds) * $seconds);
        $bucket = $this->hash('rate|' . $key . '|' . $seconds);
        $this->db->prepare('INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?, ?, 1)
                            ON DUPLICATE KEY UPDATE hits = hits + 1')->execute([$bucket, $window]);
        $st = $this->db->prepare('SELECT hits FROM rate_limits WHERE bucket = ? AND window_start = ?');
        $st->execute([$bucket, $window]);
        return (int) $st->fetchColumn() <= $limit;
    }

    /** @param array<string, mixed>|null $in */
    public function requestLink(?array $in): Response
    {
        $email = strtolower(trim((string) ($in['email'] ?? '')));
        $lang = ($in['lang'] ?? '') === 'ne' ? 'ne' : 'en';
        if ($email === '' || strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            return Response::error('invalid_email', 422);
        }
        $domain = substr((string) strrchr($email, '@'), 1);
        if (($this->config['check_mx'] ?? true) && !checkdnsrr($domain, 'MX') && !checkdnsrr($domain, 'A')) {
            return Response::error('invalid_email', 422);             // a domain that can't receive mail (typo)
        }
        if (!$this->allow('ip|' . $this->ip, 3600, 20) || !$this->allow('email|' . $email, 3600, 3)
            || !$this->allow('email|' . $email, 86400, 10)) {
            return Response::error('too_many_requests', 429);
        }
        $this->db->exec('DELETE FROM login_tokens WHERE expires_at < UTC_TIMESTAMP() - INTERVAL 1 DAY');
        $this->db->exec('DELETE FROM rate_limits WHERE window_start < UTC_TIMESTAMP() - INTERVAL 2 DAY');

        $token = self::newToken();
        $this->db->prepare('INSERT INTO login_tokens (email, token_hash, created_at, expires_at)
                            VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL ? MINUTE)')
            ->execute([$email, $this->hash($token), self::LINK_MINUTES]);
        $link = rtrim((string) $this->config['app_url'], '#') . '#signin=' . $token . ($lang === 'ne' ? '&lang=ne' : '');
        [$subject, $text, $html] = Emails::signIn($link, $lang, self::LINK_MINUTES);
        if (!$this->mailer->send($email, $subject, $text, $html)) {
            return Response::error('mail_failed', 503);
        }
        return Response::json(['ok' => true]);
    }

    /** @param array<string, mixed>|null $in */
    public function verify(?array $in, ?string $userAgent): Response
    {
        $token = (string) ($in['token'] ?? '');
        if (!preg_match('/^[A-Za-z0-9_-]{43}$/', $token)) {
            return Response::error('invalid_link', 400);
        }
        $lang = ($in['lang'] ?? '') === 'ne' ? 'ne' : 'en';
        $this->db->beginTransaction();
        try {
            $st = $this->db->prepare('SELECT id, email FROM login_tokens
                                      WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP() FOR UPDATE');
            $st->execute([$this->hash($token)]);
            $row = $st->fetch();
            if (!$row) {                                            // unknown, used or expired: one answer for all
                $this->db->rollBack();
                return Response::error('invalid_link', 400);
            }
            $this->db->prepare('UPDATE login_tokens SET used_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$row['id']]);
            $this->db->prepare('INSERT INTO users (email, lang, created_at, last_login_at)
                                VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())
                                ON DUPLICATE KEY UPDATE last_login_at = UTC_TIMESTAMP()')->execute([$row['email'], $lang]);
            $user = $this->userByEmail((string) $row['email']);
            $session = self::newToken();
            $this->db->prepare('INSERT INTO sessions (user_id, token_hash, created_at, expires_at, last_seen_at, user_agent)
                                VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL ? DAY, UTC_TIMESTAMP(), ?)')
                ->execute([$user['id'], $this->hash($session), self::SESSION_DAYS, mb_substr((string) $userAgent, 0, 200)]);
            $this->db->commit();
        } catch (\Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
        return Response::json(['ok' => true, 'session' => $session, 'expires_in_days' => self::SESSION_DAYS,
            'user' => self::profile($user)]);
    }

    /** The signed-in user for an "Authorization: Bearer …" header, or null. */
    public function user(?string $authorization): ?array
    {
        if (!$authorization || !preg_match('/^Bearer\s+([A-Za-z0-9_-]{43})$/', trim($authorization), $m)) {
            return null;
        }
        $st = $this->db->prepare('SELECT u.*, s.id AS session_id, s.last_seen_at FROM sessions s JOIN users u ON u.id = s.user_id
                                  WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()');
        $st->execute([$this->hash($m[1])]);
        $user = $st->fetch() ?: null;
        if ($user && strtotime($user['last_seen_at'] . ' UTC') < time() - 300) {   // don't write on every request
            $this->db->prepare('UPDATE sessions SET last_seen_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$user['session_id']]);
        }
        return $user;
    }

    /** @param array<string, mixed>|null $in */
    public function updateProfile(array $user, ?array $in): Response
    {
        if (!is_array($in)) {
            return Response::error('invalid_request', 400);
        }
        $set = [];
        $clean = static fn ($v, int $max): ?string => ($v = trim((string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string) $v))) === ''
            ? null : mb_substr($v, 0, $max);
        if (array_key_exists('name', $in)) {
            $set['name'] = $clean($in['name'], 120);
        }
        if (array_key_exists('university', $in)) {
            $set['university'] = $clean($in['university'], 200);
        }
        if (array_key_exists('level', $in)) {
            if ($in['level'] !== null && !in_array($in['level'], self::LEVELS, true)) {
                return Response::error('invalid_level', 422);
            }
            $set['level'] = $in['level'];
        }
        if (array_key_exists('lang', $in)) {
            if (!in_array($in['lang'], ['en', 'ne'], true)) {
                return Response::error('invalid_lang', 422);
            }
            $set['lang'] = $in['lang'];
        }
        if ($set) {
            $cols = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($set)));
            $this->db->prepare("UPDATE users SET $cols WHERE id = ?")->execute([...array_values($set), $user['id']]);
        }
        return Response::json(['ok' => true, 'user' => self::profile($this->userByEmail((string) $user['email']))]);
    }

    public function logout(?string $authorization): Response
    {
        if ($authorization && preg_match('/^Bearer\s+([A-Za-z0-9_-]{43})$/', trim($authorization), $m)) {
            $this->db->prepare('DELETE FROM sessions WHERE token_hash = ?')->execute([$this->hash($m[1])]);
        }
        return Response::json(['ok' => true]);
    }

    /** @return array<string, mixed> */
    private function userByEmail(string $email): array
    {
        $st = $this->db->prepare('SELECT * FROM users WHERE email = ?');
        $st->execute([$email]);
        return (array) $st->fetch();
    }

    /** What the user may see about themselves (no internal ids). */
    public static function profile(array $u): array
    {
        return ['email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'], 'university' => $u['university'],
            'level' => $u['level'], 'lang' => $u['lang'], 'member_since' => substr((string) $u['created_at'], 0, 10)];
    }
}
