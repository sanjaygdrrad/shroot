<?php
declare(strict_types=1);

namespace Shroot;

use PDO;
use Throwable;

/** Routes a request to a handler. Every handler returns a Response; errors never leak details. */
final class App
{
    /** @param array<string, mixed> $config */
    public function __construct(private array $config, private ?PDO $pdo = null)
    {
    }

    private function db(): PDO
    {
        return $this->pdo ??= Db::connect($this->config['db']);
    }

    public function handle(Http $req): Response
    {
        $origin = $req->header('origin');
        $allowed = $this->config['allowed_origins'] ?? [];
        if ($req->method === 'OPTIONS') {                       // CORS preflight
            return (new Response(204, null))->withCors($origin, $allowed);
        }
        try {
            $res = match ([$req->method, $req->path]) {
                ['GET', '/v1/health'] => $this->health(),
                default => Response::error('not_found', 404),
            };
        } catch (Throwable $e) {
            error_log('[shroot] ' . $e::class . ': ' . $e->getMessage());
            $res = Response::error('server_error', 500, !empty($this->config['debug']) ? $e->getMessage() : '');
        }
        return $res->withCors($origin, $allowed);
    }

    /** Is the API up, and can it reach its database? Says nothing else. */
    private function health(): Response
    {
        $dbOk = false;
        try {
            $dbOk = (int) $this->db()->query('SELECT 1')->fetchColumn() === 1;
        } catch (Throwable $e) {
            error_log('[shroot] health: database unreachable: ' . $e->getMessage());
        }
        return Response::json(['ok' => $dbOk, 'service' => 'shroot-api', 'version' => SHROOT_API_VERSION,
            'database' => $dbOk ? 'ok' : 'unavailable'], $dbOk ? 200 : 503);
    }
}
