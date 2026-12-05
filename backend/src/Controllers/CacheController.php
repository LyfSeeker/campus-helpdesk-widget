<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Core\AdminAuth;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\ResponseCacheService;

/**
 * Admin endpoint to clear cached FAQ responses after ES/MySQL school data updates.
 */
final class CacheController
{
    public function invalidate(Request $request): void
    {
        AdminAuth::requireAdmin($request);

        $schoolCode = strtoupper(trim((string) $request->input('school_code', '')));
        $cache = new ResponseCacheService();

        if ($schoolCode !== '') {
            $cache->invalidateSchool($schoolCode);
            Response::json([
                'success' => true,
                'message' => "Cleared FAQ response cache for {$schoolCode}.",
                'school_code' => $schoolCode,
            ]);
        }

        $cleared = $cache->invalidateAll();
        Response::json([
            'success' => true,
            'message' => 'Cleared FAQ response cache for all schools.',
            'schools_cleared' => $cleared,
        ]);
    }
}
