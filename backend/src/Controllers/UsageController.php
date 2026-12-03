<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Core\AdminAuth;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\UsageService;

final class UsageController
{
    public function summary(Request $request): void
    {
        AdminAuth::requireAdmin($request);

        $schoolCode = trim((string) $request->input('school_code', ''));
        $summary = UsageService::buildUsageSummary($schoolCode !== '' ? $schoolCode : null);

        Response::json([
            'success' => true,
            'data' => $summary,
        ]);
    }
}
