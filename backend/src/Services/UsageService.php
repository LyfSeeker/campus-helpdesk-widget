<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Database;
use GjSchoolAi\Config\Env;
use PDO;
use Throwable;

/**
 * Shared peak-safe rate limiting, monthly school token quota enforcement,
 * AI usage/cache telemetry logging, and live token/cost estimation service.
 */
final class UsageService
{
    private const INR_PER_USD = 85.0;

    /**
     * Checks generous per-IP burst shield (protects against floods while allowing many
     * parents on shared school Wi-Fi) plus an optional per-session throttle.
     */
    public static function checkRateLimit(string $scope = 'chat', string $sessionId = ''): bool
    {
        $ip = self::clientIp();
        $ipLimit = max(30, (int) Env::get('CHAT_IP_BURST_PER_MINUTE', '120'));
        if (!self::incrementBucket('ip_' . $scope . '_' . $ip, $ipLimit)) {
            return false;
        }

        if ($sessionId !== '') {
            $sessionLimit = max(5, (int) Env::get('CHAT_RATE_LIMIT_PER_MINUTE', '25'));
            return self::incrementBucket('sess_' . $scope . '_' . $sessionId, $sessionLimit);
        }

        return true;
    }

    public static function isWithinMonthlyQuota(string $schoolCode): bool
    {
        $limit = self::getMonthlyTokenLimit($schoolCode);
        if ($limit <= 0) {
            return true;
        }
        return self::getCurrentMonthTokens($schoolCode) < $limit;
    }

    public static function getMonthlyTokenLimit(string $schoolCode): int
    {
        $defaultLimit = max(0, (int) Env::get('DEFAULT_MONTHLY_TOKEN_LIMIT', '1000000'));
        $pdo = Database::connection($schoolCode);
        if ($pdo === null) {
            return $defaultLimit;
        }
        try {
            $stmt = $pdo->prepare(
                'SELECT monthly_token_limit FROM schools WHERE UPPER(school_code) = :code LIMIT 1'
            );
            $stmt->execute([':code' => strtoupper(trim($schoolCode))]);
            $val = $stmt->fetchColumn();
            if ($val !== false && (int) $val > 0) {
                return (int) $val;
            }
        } catch (Throwable) {
            // Use default limit cleanly
        }
        return $defaultLimit;
    }

    public static function getCurrentMonthTokens(string $schoolCode): int
    {
        $code = strtoupper(trim($schoolCode));
        $pdo = Database::connection($code);
        if ($pdo !== null) {
            try {
                $stmt = $pdo->prepare(
                    "SELECT COALESCE(SUM(u.input_tokens + u.output_tokens), 0)
                     FROM ai_usage u
                     INNER JOIN schools s ON s.id = u.school_id
                     WHERE UPPER(s.school_code) = :code
                       AND u.created_at >= DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-01 00:00:00')"
                );
                $stmt->execute([':code' => $code]);
                return (int) $stmt->fetchColumn();
            } catch (Throwable) {
                // Fall through to file-backed JSONL calculation
            }
        }

        $monthPrefix = gmdate('Y-m');
        $total = 0;
        foreach (self::readJsonlUsage() as $row) {
            if (
                strtoupper((string) ($row['school_code'] ?? '')) === $code
                && str_starts_with((string) ($row['timestamp'] ?? ''), $monthPrefix)
            ) {
                $total += (int) ($row['input_tokens'] ?? 0) + (int) ($row['output_tokens'] ?? 0);
            }
        }
        return $total;
    }

    public static function logAiUsage(
        string $schoolCode,
        string $provider,
        string $model,
        int $inputTokens,
        int $outputTokens,
        string $mode = 'ai'
    ): void {
        $logFile = dirname(__DIR__, 2) . '/storage/logs/ai_usage.jsonl';
        $dir = dirname($logFile);
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }

        $entry = json_encode([
            'timestamp' => gmdate('c'),
            'school_code' => strtoupper(trim($schoolCode)),
            'provider' => $provider,
            'model' => $model,
            'mode' => $mode,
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
        $dir = dirname($logFile);
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        @file_put_contents($logFile, sprintf("[%s] %s\n", gmdate('c'), $message), FILE_APPEND);
    }

    /**
     * Summarize token consumption, cache savings, and USD/INR cost projections.
     *
     * @return array<string, mixed>
     */
    public static function buildUsageSummary(?string $schoolCode = null): array
    {
        $filterCode = $schoolCode !== null && trim($schoolCode) !== ''
            ? strtoupper(trim($schoolCode))
            : null;

        $rows = self::readJsonlUsage();
        if ($filterCode !== null) {
            $rows = array_values(array_filter(
                $rows,
                static fn(array $r): bool => strtoupper((string) ($r['school_code'] ?? '')) === $filterCode
            ));
        }

        $totalRequests = count($rows);
        $aiRequests = 0;
        $zeroTokenRequests = 0;
        $totalIn = 0;
        $totalOut = 0;
        $totalCostUsd = 0.0;
        $monthPrefix = gmdate('Y-m');
        $monthTokens = 0;
        $lastModel = (string) Env::get('GEMINI_CHAT_MODEL', 'gemini-2.5-flash');

        foreach ($rows as $row) {
            $inTok = (int) ($row['input_tokens'] ?? 0);
            $outTok = (int) ($row['output_tokens'] ?? 0);
            $model = (string) ($row['model'] ?? $lastModel);
            $mode = (string) ($row['mode'] ?? (($inTok === 0 && $outTok === 0) ? 'cache_hit' : 'ai'));

            if ($inTok === 0 && $outTok === 0 || in_array($mode, ['cache_hit', 'instant_greeting', 'fallback'], true)) {
                $zeroTokenRequests++;
            } else {
                $aiRequests++;
                $lastModel = $model;
            }

            $totalIn += $inTok;
            $totalOut += $outTok;
            if (str_starts_with((string) ($row['timestamp'] ?? ''), $monthPrefix)) {
                $monthTokens += $inTok + $outTok;
            }

            $rates = self::modelRatesUsdPer1M($model);
            $totalCostUsd += ($inTok / 1_000_000) * $rates['in'] + ($outTok / 1_000_000) * $rates['out'];
        }

        $avgIn = $aiRequests > 0 ? (int) round($totalIn / $aiRequests) : 450;
        $avgOut = $aiRequests > 0 ? (int) round($totalOut / $aiRequests) : 95;
        $activeRates = self::modelRatesUsdPer1M($lastModel);

        $per1kAiUsd = (($avgIn * 1000) / 1_000_000) * $activeRates['in']
            + (($avgOut * 1000) / 1_000_000) * $activeRates['out'];

        // Typical school admission site sees ~50% repeat FAQ/greeting hits handled locally at zero tokens
        $per1kWith50PctCacheUsd = $per1kAiUsd * 0.5;

        return [
            'school_filter' => $filterCode ?? 'ALL_SCHOOLS',
            'active_model_reference' => $lastModel,
            'rates_usd_per_1m' => $activeRates,
            'requests' => [
                'total_logged' => $totalRequests,
                'paid_ai_calls' => $aiRequests,
                'zero_token_cache_or_greetings' => $zeroTokenRequests,
                'zero_token_share_percent' => $totalRequests > 0
                    ? round(($zeroTokenRequests / $totalRequests) * 100, 1)
                    : 0.0,
            ],
            'tokens' => [
                'total_input_tokens' => $totalIn,
                'total_output_tokens' => $totalOut,
                'current_month_tokens' => $monthTokens,
                'monthly_limit_per_school' => self::getMonthlyTokenLimit($filterCode ?? 'SCHOOL_001'),
                'avg_input_per_ai_call' => $avgIn,
                'avg_output_per_ai_call' => $avgOut,
            ],
            'estimated_cost' => [
                'logged_total_usd' => round($totalCostUsd, 6),
                'logged_total_inr' => round($totalCostUsd * self::INR_PER_USD, 2),
                'per_1000_ai_only_chats_usd' => round($per1kAiUsd, 4),
                'per_1000_ai_only_chats_inr' => round($per1kAiUsd * self::INR_PER_USD, 2),
                'per_1000_chats_with_50pct_cache_usd' => round($per1kWith50PctCacheUsd, 4),
                'per_1000_chats_with_50pct_cache_inr' => round($per1kWith50PctCacheUsd * self::INR_PER_USD, 2),
            ],
        ];
    }

    /**
     * @return array{in: float, out: float}
     */
    private static function modelRatesUsdPer1M(string $model): array
    {
        $m = strtolower($model);
        if (str_contains($m, 'flash-lite')) {
            return ['in' => 0.10, 'out' => 0.40];
        }
        if (str_contains($m, 'gpt-4o-mini')) {
            return ['in' => 0.15, 'out' => 0.60];
        }
        return ['in' => 0.30, 'out' => 2.50];
    }

    private static function incrementBucket(string $key, int $limit): bool
    {
        $bucketDir = dirname(__DIR__, 2) . '/storage/logs/ratelimit';
        if (!is_dir($bucketDir)) {
            @mkdir($bucketDir, 0775, true);
        }
        $file = $bucketDir . '/' . md5($key) . '_' . gmdate('YmdHi') . '.cnt';
        $count = is_file($file) ? (int) @file_get_contents($file) : 0;
        if ($count >= $limit) {
            return false;
        }
        @file_put_contents($file, (string) ($count + 1), LOCK_EX);
        return true;
    }

    private static function clientIp(): string
    {
        $forwarded = trim((string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''));
        if ($forwarded !== '') {
            $first = trim(explode(',', $forwarded)[0]);
            if ($first !== '') {
                return $first;
            }
        }
        return (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private static function readJsonlUsage(): array
    {
        $logFile = dirname(__DIR__, 2) . '/storage/logs/ai_usage.jsonl';
        if (!is_file($logFile)) {
            return [];
        }
        $lines = @file($logFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (!is_array($lines)) {
            return [];
        }
        $rows = [];
        foreach ($lines as $line) {
            $decoded = json_decode($line, true);
            if (is_array($decoded)) {
                $rows[] = $decoded;
            }
        }
        return $rows;
    }
}
