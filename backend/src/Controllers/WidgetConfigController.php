<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\DemoKnowledgeService;

final class WidgetConfigController
{
    public function show(Request $request): void
    {
        $schoolCode = trim((string) $request->input('school', 'SCHOOL_001'));
        if ($schoolCode === '') {
            Response::error('School code is required.', 422, 'VALIDATION_ERROR');
        }

        $service = new DemoKnowledgeService();
        $config = $service->getSchoolConfig($schoolCode);

        if ($config === null) {
            Response::error('School not found or inactive.', 404, 'SCHOOL_NOT_FOUND');
        }

        Response::json([
            'success' => true,
            'data' => $config,
        ]);
    }
}
