<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Config\Env;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\SchoolRepository;

final class WidgetConfigController
{
    public function show(Request $request): void
    {
        $schoolCode = trim((string) $request->input('school', 'SCHOOL_001'));
        if ($schoolCode === '') {
            Response::error('School code is required.', 422, 'VALIDATION_ERROR');
        }

        $repo = new SchoolRepository();
        $config = $repo->findActiveSchoolConfig($schoolCode);

        if ($config === null) {
            Response::error('School not found or inactive.', 404, 'SCHOOL_NOT_FOUND');
        }

        $config['allow_file_uploads'] = Env::bool('ALLOW_VISITOR_FILE_UPLOADS', true);

        header('Cache-Control: public, max-age=300');
        Response::json([
            'success' => true,
            'data' => $config,
        ]);
    }
}
