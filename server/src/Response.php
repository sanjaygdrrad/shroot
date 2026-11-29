<?php
declare(strict_types=1);

namespace Shroot;

/** A JSON response, with CORS headers only for the web pages allowed in config. */
final class Response
{
    /** @param array<string, string> $headers */
    public function __construct(public int $status, public mixed $data, public array $headers = [])
    {
    }

    public static function json(mixed $data, int $status = 200): self
    {
        return new self($status, $data, ['Content-Type' => 'application/json; charset=utf-8']);
    }

    public static function error(string $code, int $status, string $message = ''): self
    {
        return self::json(['ok' => false, 'error' => $code, 'message' => $message], $status);
    }

    /** CORS: only pages listed in config may read responses; credentials are sent as a header, not cookies. */
    public function withCors(?string $origin, array $allowed): self
    {
        if ($origin !== null && in_array($origin, $allowed, true)) {
            $this->headers['Access-Control-Allow-Origin'] = $origin;
            $this->headers['Vary'] = 'Origin';
            $this->headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
            $this->headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
            $this->headers['Access-Control-Max-Age'] = '600';
        }
        return $this;
    }

    public function send(): void
    {
        http_response_code($this->status);
        $this->headers += [
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy'        => 'no-referrer',
            'Cache-Control'          => 'no-store',
        ];
        foreach ($this->headers as $k => $v) {
            header($k . ': ' . $v);
        }
        if ($this->status !== 204) {
            echo json_encode($this->data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }
    }
}
