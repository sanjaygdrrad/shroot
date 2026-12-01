<?php
declare(strict_types=1);

namespace Shroot;

use PDO;
use Throwable;

/** Routes a request to a handler. Every handler returns a Response; errors never leak details. */
final class App
{
    /** @param array<string, mixed> $config */
    public function __construct(private array $config, private ?PDO $pdo = null, private ?Mailer $mailer = null)
    {
    }

    private function auth(Http $req): Auth
    {
        return new Auth($this->db(), $this->config, $this->mailer ??= new Mailer((array) ($this->config['mail'] ?? [])), $req->ip);
    }

    private function account(): Account
    {
        return new Account($this->db(), $this->mailer ??= new Mailer((array) ($this->config['mail'] ?? [])));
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
            if ($req->method === 'POST' && !str_starts_with((string) $req->header('content-type'), 'application/json')) {
                $res = Response::error('json_required', 415);       // also stops plain HTML-form posts from other sites
            } else {
                $res = match ([$req->method, $req->path]) {
                    ['GET', '/v1/health'] => $this->health(),
                    ['POST', '/v1/auth/request'] => $this->auth($req)->requestLink($req->json()),
                    ['POST', '/v1/auth/verify'] => $this->auth($req)->verify($req->json(), $req->header('user-agent')),
                    ['POST', '/v1/auth/logout'] => $this->auth($req)->logout($req->header('authorization')),
                    ['GET', '/v1/me'] => $this->signedIn($req, static fn (array $u) => Response::json(['ok' => true, 'user' => Auth::profile($u)])),
                    ['POST', '/v1/me'] => $this->signedIn($req, fn (array $u) => $this->auth($req)->updateProfile($u, $req->json())),
                    ['GET', '/v1/me/export'] => $this->signedIn($req, fn (array $u) => $this->account()->export($u)),
                    ['POST', '/v1/me/delete'] => $this->signedIn($req, fn (array $u) => $this->account()->delete($u, $req->json())),
                    ['GET', '/v1/reports'] => $this->signedIn($req, fn (array $u) => (new Reports($this->db()))->list($u)),
                    ['POST', '/v1/reports'] => $this->signedIn($req, fn (array $u) => (new Reports($this->db()))->save($u, $req->json())),
                    ['POST', '/v1/reports/delete'] => $this->signedIn($req, fn (array $u) => (new Reports($this->db()))->delete($u, $req->json())),
                    default => Response::error('not_found', 404),
                };
            }
        } catch (Throwable $e) {
            error_log('[shroot] ' . $e::class . ': ' . $e->getMessage());
            $res = Response::error('server_error', 500, !empty($this->config['debug']) ? $e->getMessage() : '');
        }
        return $res->withCors($origin, $allowed);
    }

    private function signedIn(Http $req, callable $then): Response
    {
        $user = $this->auth($req)->user($req->header('authorization'));
        return $user ? $then($user) : Response::error('not_signed_in', 401);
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
