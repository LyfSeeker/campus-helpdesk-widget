<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/src/bootstrap.php';

use GjSchoolAi\Config\Env;
use GjSchoolAi\Controllers\ChatController;
use GjSchoolAi\Controllers\DocumentController;
use GjSchoolAi\Controllers\HealthController;
use GjSchoolAi\Controllers\UsageController;
use GjSchoolAi\Controllers\WidgetConfigController;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Router;
use GjSchoolAi\Services\SchoolRepository;

// CORS & Security Headers
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOriginsRaw = (string) Env::get('ALLOWED_ORIGINS', 'http://localhost:4200,http://127.0.0.1:4200');
$allowedOrigins = array_map('trim', explode(',', $allowedOriginsRaw));

$reqSchoolCode = $_SERVER['HTTP_X_SCHOOL_CODE'] ?? ($_GET['school'] ?? ($_GET['school_code'] ?? null));
$isAllowedOrigin = $origin !== '' && (
    in_array($origin, $allowedOrigins, true)
    || Env::get('APP_ENV', 'local') === 'local'
    || (new SchoolRepository())->isAllowedDomain($origin, is_string($reqSchoolCode) ? $reqSchoolCode : null)
);

if ($isAllowedOrigin) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Key, X-School-Code');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$router = new Router();

// Phase 1 & 2 Core Endpoints
$router->get('/api/health', [new HealthController(), 'check']);
$router->get('/api/widget/config', [new WidgetConfigController(), 'show']);
$router->post('/api/chat', [new ChatController(), 'send']);

// Phase 4: School Document Upload & Knowledge Retrieval
$docController = new DocumentController();
$router->get('/api/documents', [$docController, 'index']);
$router->post('/api/documents/upload', [$docController, 'upload']);
$router->delete('/api/documents/{id}', [$docController, 'delete']);

// Protected Token Usage & Cost Estimation Summary
$router->get('/api/usage/summary', [new UsageController(), 'summary']);

$router->dispatch(Request::capture());
