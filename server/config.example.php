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

    // false on the live server: errors are logged, never shown.
    'debug' => false,
];
