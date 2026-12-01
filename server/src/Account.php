<?php
declare(strict_types=1);

namespace Shroot;

use PDO;
use Throwable;

/**
 * A student's own data: download everything the server holds about them, or delete it all.
 * What the server holds is small on purpose: the profile, signed-in browsers and report summaries (numbers and a
 * fingerprint, never text). Sign-in tokens are hashed and expire within a day; rate-limit keys are hashed.
 */
final class Account
{
    public function __construct(private PDO $db, private Mailer $mailer)
    {
    }

    public function export(array $user): Response
    {
        $uid = (int) $user['id'];
        $st = $this->db->prepare('SELECT * FROM users WHERE id = ?');
        $st->execute([$uid]);
        $u = (array) $st->fetch();
        $st = $this->db->prepare('SELECT id, created_at, last_seen_at, expires_at, user_agent FROM sessions
                                  WHERE user_id = ? AND expires_at > UTC_TIMESTAMP() ORDER BY created_at DESC');
        $st->execute([$uid]);
        $sessions = array_map(static fn (array $s): array => [
            'signed_in_at' => self::iso($s['created_at']), 'last_seen_at' => self::iso($s['last_seen_at']),
            'expires_at' => self::iso($s['expires_at']), 'browser' => $s['user_agent'],
            'this_browser' => (int) $s['id'] === (int) $user['session_id']], $st->fetchAll());
        $st = $this->db->prepare('SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC, id DESC');
        $st->execute([$uid]);
        $reports = array_map([Reports::class, 'shape'], $st->fetchAll());
        return Response::json(['ok' => true, 'export' => [
            'service' => 'Shroot (https://sanjaygdrrad.github.io/shroot/)',
            'exported_at' => gmdate('Y-m-d\TH:i:s\Z'),
            'account' => ['email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'], 'university' => $u['university'],
                'level' => $u['level'], 'language' => $u['lang'], 'created_at' => self::iso($u['created_at']),
                'last_sign_in_at' => $u['last_login_at'] ? self::iso($u['last_login_at']) : null],
            'signed_in_browsers' => $sessions,
            'reports' => $reports,
            'not_stored' => 'Shroot never receives the text of your papers, their file names or your sources. '
                . 'Each report above is only the summary numbers and the SHA-256 fingerprint of the checked text.',
        ]]);
    }

    /**
     * Delete the account, its reports and every signed-in browser. The student must type their email address,
     * so a borrowed, still signed-in browser can't do it by one click.
     * @param array<string, mixed>|null $in
     */
    public function delete(array $user, ?array $in): Response
    {
        $typed = mb_strtolower(trim((string) ($in['confirm_email'] ?? '')));
        if ($typed === '' || $typed !== mb_strtolower((string) $user['email'])) {
            return Response::error('confirm_email_mismatch', 422);
        }
        $uid = (int) $user['id'];
        $count = function (string $table) use ($uid): int {
            $st = $this->db->prepare("SELECT COUNT(*) FROM $table WHERE user_id = ?");
            $st->execute([$uid]);
            return (int) $st->fetchColumn();
        };
        $deleted = ['reports' => $count('reports'), 'signed_in_browsers' => $count('sessions')];
        $this->db->beginTransaction();
        try {
            $this->db->prepare('DELETE FROM login_tokens WHERE email = ?')->execute([$user['email']]);
            $this->db->prepare('DELETE FROM users WHERE id = ?')->execute([$uid]);     // reports and sessions cascade
            $this->db->commit();
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
        [$subject, $text, $html] = Emails::deleted((string) $user['lang'], $deleted['reports']);
        if (!$this->mailer->send((string) $user['email'], $subject, $text, $html)) {      // a notice only: never blocks
            error_log('[shroot] account deleted, but the notice email could not be sent');
        }
        return Response::json(['ok' => true, 'deleted' => $deleted]);
    }

    private static function iso(string $dt): string
    {
        return str_replace(' ', 'T', $dt) . 'Z';
    }
}
