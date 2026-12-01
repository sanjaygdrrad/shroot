<?php
declare(strict_types=1);

namespace Shroot;

use PDO;

/**
 * A signed-in student's report history. Only the numbers from the one-page summary and the SHA-256
 * fingerprint of the checked text are stored: no text, no file name, nothing that reveals the writing.
 */
final class Reports
{
    public const MAX_PER_USER = 200;        // oldest are removed beyond this
    public const MAX_PER_HOUR = 60;

    /** field => [min, max] for whole numbers, percentages are 0–100 with one decimal */
    private const COUNTS = ['words' => [1, 2000000], 'sources_compared' => [0, 1000], 'references_total' => [0, 5000],
        'reference_problems' => [0, 5000], 'citation_issues' => [0, 5000], 'style_suggestions' => [0, 5000],
        'integrity_warnings' => [0, 100]];

    public function __construct(private PDO $db)
    {
    }

    /** @param array<string, mixed>|null $in */
    public function save(array $user, ?array $in): Response
    {
        if (!is_array($in)) {
            return Response::error('invalid_request', 400);
        }
        $row = [];
        if (!is_string($in['fingerprint'] ?? null) || !preg_match('/^[0-9a-f]{64}$/', $in['fingerprint'])) {
            return Response::error('invalid_fingerprint', 422);
        }
        $row['fingerprint'] = $in['fingerprint'];
        if (!in_array($in['lang'] ?? null, ['en', 'ne'], true)) {
            return Response::error('invalid_lang', 422);
        }
        $row['lang'] = $in['lang'];
        $version = (string) ($in['shroot_version'] ?? '');
        if (!preg_match('/^\d{1,3}\.\d{1,3}\.\d{1,3}$/', $version)) {
            return Response::error('invalid_version', 422);
        }
        $row['shroot_version'] = $version;
        foreach (['similarity', 'quoted'] as $k) {
            $v = $in[$k] ?? null;
            if (!is_int($v) && !is_float($v) || $v < 0 || $v > 100) {
                return Response::error('invalid_' . $k, 422);
            }
            $row[$k] = round((float) $v, 1);
        }
        foreach (self::COUNTS as $k => [$min, $max]) {
            $v = $in[$k] ?? null;
            if (!is_int($v) || $v < $min || $v > $max) {
                return Response::error('invalid_' . $k, 422);
            }
            $row[$k] = $v;
        }
        $st = $this->db->prepare('SELECT COUNT(*) FROM reports WHERE user_id = ? AND created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR');
        $st->execute([$user['id']]);
        if ((int) $st->fetchColumn() >= self::MAX_PER_HOUR) {
            return Response::error('too_many_requests', 429);
        }
        $row['public_id'] = self::publicId();
        $row['user_id'] = $user['id'];
        $cols = array_keys($row);
        $this->db->prepare('INSERT INTO reports (' . implode(', ', $cols) . ', created_at) VALUES ('
            . implode(', ', array_fill(0, count($cols), '?')) . ', UTC_TIMESTAMP())')->execute(array_values($row));
        // keep at most MAX_PER_USER: drop the oldest beyond that
        $this->db->prepare('DELETE FROM reports WHERE user_id = ? AND id NOT IN (SELECT id FROM (
            SELECT id FROM reports WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ' . self::MAX_PER_USER . ') AS keep)')
            ->execute([$user['id'], $user['id']]);
        return Response::json(['ok' => true, 'report' => $this->one($row['public_id'], (int) $user['id'])], 201);
    }

    public function list(array $user): Response
    {
        $st = $this->db->prepare('SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100');
        $st->execute([$user['id']]);
        return Response::json(['ok' => true, 'reports' => array_map([self::class, 'shape'], $st->fetchAll())]);
    }

    /** @param array<string, mixed>|null $in */
    public function delete(array $user, ?array $in): Response
    {
        $id = (string) ($in['id'] ?? '');
        if (!preg_match('/^[A-Za-z0-9]{16}$/', $id)) {
            return Response::error('invalid_request', 400);
        }
        $st = $this->db->prepare('DELETE FROM reports WHERE public_id = ? AND user_id = ?');   // only your own
        $st->execute([$id, $user['id']]);
        return $st->rowCount() ? Response::json(['ok' => true]) : Response::error('not_found', 404);
    }

    private function one(string $publicId, int $userId): array
    {
        $st = $this->db->prepare('SELECT * FROM reports WHERE public_id = ? AND user_id = ?');
        $st->execute([$publicId, $userId]);
        return self::shape((array) $st->fetch());
    }

    private static function publicId(): string
    {
        $alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';    // no 0/O, 1/l/I
        $id = '';
        for ($i = 0; $i < 16; $i++) {
            $id .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return $id;
    }

    /** What the student sees about a saved report (no internal ids). */
    public static function shape(array $r): array
    {
        return ['id' => $r['public_id'], 'created_at' => str_replace(' ', 'T', (string) $r['created_at']) . 'Z', 'lang' => $r['lang'],
            'fingerprint' => $r['fingerprint'], 'shroot_version' => $r['shroot_version'], 'words' => (int) $r['words'],
            'similarity' => (float) $r['similarity'], 'quoted' => (float) $r['quoted'],
            'sources_compared' => (int) $r['sources_compared'], 'references_total' => (int) $r['references_total'],
            'reference_problems' => (int) $r['reference_problems'], 'citation_issues' => (int) $r['citation_issues'],
            'style_suggestions' => (int) $r['style_suggestions'], 'integrity_warnings' => (int) $r['integrity_warnings']];
    }
}
