<?php

declare(strict_types=1);

namespace GjSchoolAi\Core;

use GjSchoolAi\Config\Env;

/**
 * Fail-closed admin API key verification for school document management routes.
 */
final class AdminAuth
{
    public static function requireAdmin(Request $request): void
    {
        $expected = trim((string) Env::get('ADMIN_API_KEY', ''));
        if ($expected === '') {
            Response::error(
                'Admin API key is not configured on the server.',
                503,
                'ADMIN_NOT_CONFIGURED'
            );
        }

        $provided = self::extractToken($request);
        if ($provided === '' || !hash_equals($expected, $provided)) {
            Response::error(
                'Unauthorized. Provide a valid X-Admin-Key header or Bearer token.',
                401,
                'UNAUTHORIZED'
            );
        }
    }

    private static function extractToken(Request $request): string
    {
        $xAdmin = trim((string) ($request->headers['x-admin-key'] ?? ''));
        if ($xAdmin !== '') {
            return $xAdmin;
        }

        $auth = trim((string) ($request->headers['authorization'] ?? ''));
        if (stripos($auth, 'Bearer ') === 0) {
            return trim(substr($auth, 7));
        }

        return '';
    }
}
