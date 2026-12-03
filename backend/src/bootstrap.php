<?php

declare(strict_types=1);

use GjSchoolAi\Config\Env;
use GjSchoolAi\Core\Response;

$backendRoot = dirname(__DIR__);
$projectRoot = dirname($backendRoot);

// Load Composer autoloader if present, otherwise use PSR-4 fallback for GjSchoolAi\
$composerAutoload = $backendRoot . '/vendor/autoload.php';
if (is_file($composerAutoload)) {
    require_once $composerAutoload;
} else {
    spl_autoload_register(static function (string $class) use ($backendRoot): void {
        $prefix = 'GjSchoolAi\\';
        if (!str_starts_with($class, $prefix)) {
            return;
        }
        $relative = substr($class, strlen($prefix));
        $file = $backendRoot . '/src/' . str_replace('\\', '/', $relative) . '.php';
        if (is_file($file)) {
            require_once $file;
        }
    });
}

// Load .env from project root (fallback to backend/.env if present)
if (is_file($projectRoot . '/.env')) {
    Env::load($projectRoot . '/.env');
} elseif (is_file($backendRoot . '/.env')) {
    Env::load($backendRoot . '/.env');
}

// Never expose raw stack traces in API responses
set_exception_handler(static function (\Throwable $e): void {
    $debug = Env::bool('APP_DEBUG', false);
    $logDir = dirname(__DIR__) . '/storage/logs';
    if (is_dir($logDir)) {
        @file_put_contents(
            $logDir . '/app.log',
            sprintf("[%s] %s: %s in %s:%d\n", gmdate('c'), $e::class, $e->getMessage(), $e->getFile(), $e->getLine()),
            FILE_APPEND
        );
    }

    Response::json([
        'success' => false,
        'error' => [
            'code' => 'INTERNAL_ERROR',
            'message' => $debug ? $e->getMessage() : 'An unexpected server error occurred.',
        ],
    ], 500);
});
