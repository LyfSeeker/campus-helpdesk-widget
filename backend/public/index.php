<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/src/bootstrap.php';

use GjSchoolAi\Config\Env;
use GjSchoolAi\Controllers\ChatController;
use GjSchoolAi\Controllers\DocumentController;
use GjSchoolAi\Controllers\HealthController;
use GjSchoolAi\Controllers\SmartSiteController;
use GjSchoolAi\Controllers\WidgetConfigController;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Router;

// CORS & Security Headers
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOriginsRaw = (string) Env::get('ALLOWED_ORIGINS', 'http://localhost:4200,http://127.0.0.1:4200');
$allowedOrigins = array_map('trim', explode(',', $allowedOriginsRaw));

if ($origin !== '' && (in_array($origin, $allowedOrigins, true) || Env::get('APP_ENV', 'local') === 'local')) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-School-Code');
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

// On-Site AI Features (Smart Search, Admission Planner, Circular Summarizer)
$smartController = new SmartSiteController();
$router->post('/api/smart-search', [$smartController, 'smartSearch']);
$router->post('/api/smart-tools/admission-plan', [$smartController, 'admissionPlanner']);
$router->post('/api/smart-tools/summarize-notice', [$smartController, 'summarizeNotice']);

$router->dispatch(Request::capture());
