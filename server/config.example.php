<?php
// Shroot server configuration: TEMPLATE ONLY.
//
// On the server, copy this file to ~/api.sanzay.com.np/config.php (one level ABOVE public/, so no browser
// can ever download it) and fill in the real values there. config.php is never committed and the deploy
// never overwrites it.
return [
    // cPanel → MySQL Databases
    'db' => [
        'dsn'      => 'mysql:host=localhost;dbname=sanzaydot_shroot;charset=utf8mb4',
        'user'     => 'sanzaydot_shroot',
        'password' => 'PUT-THE-DATABASE-PASSWORD-HERE',
    ],

    // A long random secret used to sign tokens. Generate once on the server:
    //   php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'
    'secret' => 'PUT-64-HEX-CHARACTERS-HERE',

    // Web pages allowed to call this API from a browser (CORS). Exact origins, no trailing slash.
    'allowed_origins' => [
        'https://sanjaygdrrad.github.io',
    ],

    // Where sign-in links send people back to.
    'app_url' => 'https://sanjaygdrrad.github.io/shroot/',

    // Sign-in emails. Same mailbox as the CV emails on sanzay.com.np: copy the 'smtp' values from
    // ~/sanzay_private/config.php on the server (cPanel → Email Accounts → Connect Devices shows them too).
    'mail' => [
        'from'      => 'no-reply@sanzay.com.np',
        'from_name' => 'Shroot · स्रोत',
        'reply_to'  => '',
        'smtp' => [
            'host'   => 'mail.sanzay.com.np',
            'port'   => 465,
            'secure' => 'ssl',            // 'ssl' for port 465, 'tls' for port 587
            'user'   => 'no-reply@sanzay.com.np',
            'pass'   => 'PUT-THE-MAILBOX-PASSWORD-HERE',
        ],
    ],

    // Refuse email domains that can't receive mail (catches typos like gmial.com).
    'check_mx' => true,

    // false on the live server: errors are logged, never shown.
    'debug' => false,
];
