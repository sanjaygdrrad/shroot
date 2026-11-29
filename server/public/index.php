<?php
declare(strict_types=1);

// Every request comes here (see .htaccess). The code and config.php live one folder up,
// outside the web root, so they can never be downloaded.
require dirname(__DIR__) . '/src/bootstrap.php';

$config = shroot_config();
ini_set('display_errors', !empty($config['debug']) ? '1' : '0');
(new Shroot\App($config))->handle(Shroot\Http::fromGlobals())->send();
