<?php
declare(strict_types=1);

namespace Shroot;

/** The sign-in email, in English and Nepali. Plain text and simple HTML, nothing that looks like marketing. */
final class Emails
{
    /** @return array{0: string, 1: string, 2: string} subject, text, html */
    public static function signIn(string $link, string $lang, int $minutes): array
    {
        $t = $lang === 'ne' ? [
            'subject' => 'स्रोतमा साइन इन गर्नुहोस्',
            'hello'   => 'नमस्ते,',
            'body'    => "स्रोत (Shroot) मा साइन इन गर्न तलको लिंक खोल्नुहोस्। यो लिंक {$minutes} मिनेटसम्म र एक पटक मात्र चल्छ।",
            'button'  => 'साइन इन गर्नुहोस्',
            'ignore'  => 'तपाईंले यो माग गर्नुभएको होइन भने यो इमेललाई बेवास्ता गर्नुहोस्। कसैले पनि तपाईंको खातामा पहुँच पाउने छैन।',
            'sign'    => 'स्रोत · निःशुल्क शोधपत्र आत्म-जाँच',
        ] : [
            'subject' => 'Sign in to Shroot',
            'hello'   => 'Hello,',
            'body'    => "Open the link below to sign in to Shroot. It works once, for {$minutes} minutes.",
            'button'  => 'Sign in',
            'ignore'  => "If you didn't ask for this, ignore this email. Nobody can get into your account without this link.",
            'sign'    => 'Shroot · free thesis self-check',
        ];
        $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
        $text = "{$t['hello']}\n\n{$t['body']}\n\n$link\n\n{$t['ignore']}\n\n— {$t['sign']}\n";
        $html = '<!doctype html><html lang="' . ($lang === 'ne' ? 'ne' : 'en') . '"><body style="margin:0;padding:24px;'
            . 'font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#1f2933;background:#ffffff">'
            . '<div style="max-width:480px;margin:0 auto">'
            . '<p>' . $e($t['hello']) . '</p><p>' . $e($t['body']) . '</p>'
            . '<p style="margin:28px 0"><a href="' . $e($link) . '" style="background:#11695c;color:#ffffff;'
            . 'padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">' . $e($t['button']) . '</a></p>'
            . '<p style="font-size:13px;color:#66727c;word-break:break-all">' . $e($link) . '</p>'
            . '<p style="font-size:13px;color:#66727c">' . $e($t['ignore']) . '</p>'
            . '<p style="font-size:13px;color:#66727c">— ' . $e($t['sign']) . '</p></div></body></html>';
        return [$t['subject'], $text, $html];
    }
}
