<?php

declare(strict_types=1);

namespace GjSchoolAi\Config;

use PDO;
use PDOException;

/**
 * Lazy PDO MySQL connection manager supporting one shared multi-tenant database
 * (default) or optional per-school databases configured in .env (e.g. SCHOOL_002_DB_DATABASE).
 */
final class Database
{
    /** @var array<string, PDO> */
    private static array $connections = [];

    public static function connection(?string $schoolCode = null): ?PDO
    {
        $cleanCode = $schoolCode !== null
            ? strtoupper(preg_replace('/[^A-Z0-9_]/i', '', trim($schoolCode)) ?? '')
            : '';
        $prefix = $cleanCode !== '' && Env::get($cleanCode . '_DB_DATABASE') !== null
            ? $cleanCode . '_'
            : '';

        $cacheKey = $prefix !== '' ? $cleanCode : 'DEFAULT';
        if (isset(self::$connections[$cacheKey])) {
            return self::$connections[$cacheKey];
        }

        $host = Env::get($prefix . 'DB_HOST', Env::get('DB_HOST', '127.0.0.1'));
        $port = Env::get($prefix . 'DB_PORT', Env::get('DB_PORT', '3306'));
        $db   = Env::get($prefix . 'DB_DATABASE', Env::get('DB_DATABASE', 'gj_school_ai'));
        $user = Env::get($prefix . 'DB_USERNAME', Env::get('DB_USERNAME', 'root'));
        $pass = Env::get($prefix . 'DB_PASSWORD', Env::get('DB_PASSWORD', ''));

        $dsn = "mysql:host={$host};port={$port};dbname={$db};charset=utf8mb4";

        try {
            self::$connections[$cacheKey] = new PDO($dsn, (string) $user, (string) $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            return self::$connections[$cacheKey];
        } catch (PDOException) {
            return null;
        }
    }
}
