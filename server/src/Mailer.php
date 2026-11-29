<?php
declare(strict_types=1);

namespace Shroot;

/**
 * Sends email through an authenticated SMTP mailbox (SSL on 465 or STARTTLS on 587). No dependencies.
 * Same approach as the CV emails on sanzay.com.np, which already work on this server.
 * With config 'mail' => ['outbox' => '/path'] it writes .eml files instead (tests and local development).
 */
final class Mailer
{
    /** @param array<string, mixed> $cfg the 'mail' section of config.php */
    public function __construct(private array $cfg)
    {
    }

    public function send(string $to, string $subject, string $text, string $html): bool
    {
        $from = (string) $this->cfg['from'];
        $boundary = 'b' . bin2hex(random_bytes(12));
        $headers = [
            'From: ' . mb_encode_mimeheader((string) ($this->cfg['from_name'] ?? 'Shroot'), 'UTF-8') . ' <' . $from . '>',
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
            'X-Auto-Response-Suppress: All',
        ];
        if (!empty($this->cfg['reply_to'])) {
            $headers[] = 'Reply-To: ' . $this->cfg['reply_to'];
        }
        // Quoted-printable keeps every line under the 998-character SMTP limit (the HTML part is one long line)
        // and carries Nepali text safely through any mail server.
        $qp = static fn (string $s): string => quoted_printable_encode(str_replace(["\r\n", "\r"], "\n", $s));
        $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n"
              . $qp($text) . "\r\n"
              . "--$boundary\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n"
              . $qp($html) . "\r\n"
              . "--$boundary--\r\n";
        $subject = mb_encode_mimeheader($subject, 'UTF-8');
        $domain = substr((string) strrchr($from, '@'), 1);
        $full = array_merge(['Date: ' . date('r'), 'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
            'To: <' . $to . '>', 'Subject: ' . $subject], $headers);
        $message = implode("\r\n", $full) . "\r\n\r\n" . $body;

        if (!empty($this->cfg['outbox'])) {
            @mkdir((string) $this->cfg['outbox'], 0750, true);
            $file = $this->cfg['outbox'] . '/' . microtime(true) . '-' . bin2hex(random_bytes(3)) . '.eml';
            return (bool) file_put_contents($file, $message);
        }
        return $this->smtp((array) $this->cfg['smtp'], $from, $to, $message);
    }

    /** @param array<string, mixed> $s */
    private function smtp(array $s, string $from, string $to, string $message): bool
    {
        $host = (string) $s['host'];
        $port = (int) ($s['port'] ?? 465);
        $secure = $s['secure'] ?? 'ssl';
        $ctx = stream_context_create(['ssl' => ['peer_name' => $host, 'verify_peer' => true, 'verify_peer_name' => true]]);
        $errno = 0;
        $errstr = '';
        $fp = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, 15,
            STREAM_CLIENT_CONNECT, $ctx);
        if (!$fp) {
            return $this->fail("connect $host:$port failed: $errstr ($errno)");
        }
        stream_set_timeout($fp, 20);
        $read = static function () use ($fp): string {
            $out = '';
            while (($line = fgets($fp, 1024)) !== false) {
                $out .= $line;
                if (strlen($line) < 4 || $line[3] !== '-') {
                    break;                                    // last line of a multi-line reply
                }
            }
            return $out;
        };
        $cmd = static function (?string $line, int $expect) use ($fp, $read): ?string {
            if ($line !== null) {
                fwrite($fp, $line . "\r\n");
            }
            $resp = $read();
            if ((int) substr($resp, 0, 3) === $expect) {
                return null;
            }
            return trim($resp) !== '' ? trim($resp) : 'no reply';    // never an empty string: '' would read as success
        };
        $ehlo = 'EHLO ' . (gethostname() ?: 'localhost');
        foreach ([[null, 220], [$ehlo, 250]] as [$l, $e]) {
            if ($err = $cmd($l, $e)) {
                fclose($fp);
                return $this->fail("greeting: $err");
            }
        }
        if ($secure === 'tls') {
            if ($err = $cmd('STARTTLS', 220)) {
                fclose($fp);
                return $this->fail("STARTTLS: $err");
            }
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                fclose($fp);
                return $this->fail('TLS handshake failed');
            }
            if ($err = $cmd($ehlo, 250)) {
                fclose($fp);
                return $this->fail("EHLO after TLS: $err");
            }
        }
        $steps = [['AUTH LOGIN', 334], [base64_encode((string) $s['user']), 334], [base64_encode((string) $s['pass']), 235],
            ["MAIL FROM:<$from>", 250], ["RCPT TO:<$to>", 250], ['DATA', 354]];
        foreach ($steps as [$l, $e]) {
            if ($err = $cmd($l, $e)) {
                fclose($fp);
                return $this->fail((str_starts_with($l, 'AUTH') || $e === 235 ? 'login' : strtok($l, ':')) . ": $err");
            }
        }
        $message = (string) preg_replace('/(?<!\r)\n/', "\r\n", $message);
        $message = (string) preg_replace('/^\./m', '..', $message);       // dot-stuffing
        if ($err = $cmd($message . "\r\n.", 250)) {
            fclose($fp);
            return $this->fail("DATA: $err");
        }
        $cmd('QUIT', 221);
        fclose($fp);
        return true;
    }

    private function fail(string $msg): bool
    {
        error_log('[shroot] mail: ' . $msg);                 // never includes the password
        return false;
    }
}
