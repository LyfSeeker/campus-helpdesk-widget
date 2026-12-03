<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Env;

/**
 * Shared rate limiting and AI usage/error logging service.
 */
final class UsageService
{
    public static function checkRateLimit(string $scope = 'chat'): bool
    {
        $limit = max(5, (int) Env::get('CHAT_RATE_LIMIT_PER_MINUTE', '30'));
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $bucketDir = dirname(__DIR__, 2) . '/storage/logs/ratelimit';
        if (!is_dir($bucketDir)) {
            @mkdir($bucketDir, 0775, true);
        }

        $file = $bucketDir . '/' . md5($scope . '_' . $ip) . '_' . gmdate('YmdHi') . '.cnt';
        $count = is_file($file) ? (int) @file_get_contents($file) : 0;
        if ($count >= $limit) {
            return false;
        }
        @file_put_contents($file, (string) ($count + 1));
        return true;
    }

    public static function logAiUsage(
        string $schoolCode,
        string $provider,
        string $model,
        int $inputTokens,
        int $outputTokens
    ): void {
        $logFile = dirname(__DIR__, 2) . '/storage/logs/ai_usage.jsonl';
        $entry = json_encode([
            'timestamp' => gmdate('c'),
            'school_code' => $schoolCode,
            'provider' => $provider,
            'model' => $model,
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
        ], JSON_UNESCAPED_SLASHES);

        if ($entry !== false) {
            @file_put_contents($logFile, $entry . "\n", FILE_APPEND);
        }
    }

    public static function logError(string $message): void
    {
        $logFile = dirname(__DIR__, 2) . '/storage/logs/app.log';
        @file_put_contents($logFile, sprintf("[%s] %s\n", gmdate('c'), $message), FILE_APPEND);
    }
}
