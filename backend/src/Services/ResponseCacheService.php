<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Env;

/**
 * Per-school file-backed FAQ response cache to serve repeated admission/timings/bus
 * queries with zero AI token cost and minimal latency during peak traffic.
 */
final class ResponseCacheService
{
    private string $cacheRoot;
    private int $ttlSeconds;

    public function __construct()
    {
        $this->cacheRoot = dirname(__DIR__, 2) . '/storage/cache';
        $this->ttlSeconds = max(0, (int) Env::get('CHAT_CACHE_TTL_SECONDS', '86400'));
    }

    public function isEnabled(): bool
    {
        return $this->ttlSeconds > 0;
    }

    /**
     * @return array{answer: string, sources: array<int, string>, answered: bool, model: string}|null
     */
    public function get(string $schoolCode, string $question): ?array
    {
        if (!$this->isEnabled()) {
            return null;
        }

        $file = $this->cacheFile($schoolCode, $question);
        if (!is_file($file)) {
            return null;
        }

        $raw = @file_get_contents($file);
        if ($raw === false) {
            return null;
        }

        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            return null;
        }

        $createdAt = (int) ($decoded['created_at'] ?? 0);
        if ($createdAt <= 0 || (time() - $createdAt) > $this->ttlSeconds) {
            @unlink($file);
            return null;
        }

        if (empty($decoded['answer']) || empty($decoded['answered'])) {
            return null;
        }

        return [
            'answer' => (string) $decoded['answer'],
            'sources' => array_values(array_map('strval', (array) ($decoded['sources'] ?? []))),
            'answered' => true,
            'model' => (string) ($decoded['model'] ?? 'cached'),
        ];
    }

    /**
     * @param array<int, string> $sources
     */
    public function put(
        string $schoolCode,
        string $question,
        string $answer,
        array $sources,
        string $model
    ): void {
        if (!$this->isEnabled() || trim($answer) === '') {
            return;
        }

        $file = $this->cacheFile($schoolCode, $question);
        $dir = dirname($file);
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }

        $payload = json_encode([
            'question' => $this->normalizeQuestion($question),
            'answer' => $answer,
            'sources' => array_values($sources),
            'answered' => true,
            'model' => $model,
            'created_at' => time(),
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        if ($payload !== false) {
            @file_put_contents($file, $payload, LOCK_EX);
        }
    }

    public function invalidateSchool(string $schoolCode): void
    {
        $clean = preg_replace('/[^A-Z0-9_]/', '', strtoupper(trim($schoolCode)));
        if ($clean === '') {
            return;
        }
        $dir = $this->cacheRoot . '/' . $clean;
        if (!is_dir($dir)) {
            return;
        }
        $files = glob($dir . '/*.json');
        if ($files === false) {
            return;
        }
        foreach ($files as $f) {
            @unlink($f);
        }
    }

    public function invalidateAll(): int
    {
        if (!is_dir($this->cacheRoot)) {
            return 0;
        }
        $dirs = glob($this->cacheRoot . '/*', GLOB_ONLYDIR);
        if ($dirs === false) {
            return 0;
        }
        $count = 0;
        foreach ($dirs as $dir) {
            $name = basename($dir);
            if ($name === 'snapshots' || $name === '' || $name[0] === '.') {
                continue;
            }
            $this->invalidateSchool($name);
            $count++;
        }
        return $count;
    }

    private function cacheFile(string $schoolCode, string $question): string
    {
        $cleanCode = preg_replace('/[^A-Z0-9_]/', '', strtoupper(trim($schoolCode))) ?: 'SCHOOL_001';
        $normalized = $this->normalizeQuestion($question);
        return $this->cacheRoot . '/' . $cleanCode . '/' . sha1($cleanCode . '|' . $normalized) . '.json';
    }

    private function normalizeQuestion(string $question): string
    {
        $q = mb_strtolower(trim($question));
        $q = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $q) ?? $q;
        $q = preg_replace('/\s+/u', ' ', $q) ?? $q;
        $q = trim($q);

        // Collapse common FAQ question wrappers (e.g., "what is the fee structure" -> "fee structure")
        // so quick-chip taps and typed variations share the same 0-token cache entry.
        $stripped = preg_replace(
            '/^(?:please\s+)?(?:can you\s+|could you\s+|would you\s+)?(?:tell me|let me know|give me|share|what is|what are|where is|explain|details of|details about|info on|information on|information about|about)\s+(?:the\s+|our\s+|your\s+|school\s+)?/u',
            '',
            $q
        );
        if (is_string($stripped)) {
            $stripped = trim($stripped);
            if (mb_strlen($stripped) >= 5) {
                $q = $stripped;
            }
        }

        return $q;
    }
}
