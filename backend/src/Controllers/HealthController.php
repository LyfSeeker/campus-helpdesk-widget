<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Config\Database;
use GjSchoolAi\Config\Env;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\AI\AIProviderFactory;
use GjSchoolAi\Services\ElasticsearchKnowledgeService;

final class HealthController
{
    public function check(Request $request): void
    {
        $dbConnected = Database::connection() !== null;
        $resolvedAi = AIProviderFactory::resolve();
        $esConfigured = (new ElasticsearchKnowledgeService())->isConfigured();

        Response::json([
            'success' => true,
            'service' => Env::get('APP_NAME', 'GJ School AI Assistant'),
            'status' => 'ok',
            'phase' => 'Phase 1-3 (Multi-Provider AI + Standalone Widget)',
            'database_connected' => $dbConnected,
            'knowledge_driver' => Env::get('KNOWLEDGE_DRIVER', 'auto'),
            'elasticsearch_configured' => $esConfigured,
            'ai_provider_setting' => Env::get('AI_PROVIDER', 'auto'),
            'active_ai_provider' => $resolvedAi['name'],
            'active_model' => AIProviderFactory::activeModel($resolvedAi['name']),
            'failover_providers' => AIProviderFactory::failoverProviderNames(),
            'ai_configured' => $resolvedAi['provider'] !== null,
            'admin_api_configured' => trim((string) Env::get('ADMIN_API_KEY', '')) !== '',
            'timestamp' => gmdate('c'),
        ]);
    }
}
