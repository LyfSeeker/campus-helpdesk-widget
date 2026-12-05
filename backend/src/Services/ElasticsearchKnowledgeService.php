<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Env;

/**
 * Pure-PHP Elasticsearch client for tenant-isolated school knowledge retrieval.
 * Activates automatically when ES_URL is configured in .env.
 */
final class ElasticsearchKnowledgeService
{
    private string $baseUrl;
    private string $indexPattern;
    private bool $indexPerSchool;
    private string $apiKey;
    private string $username;
    private string $password;
    private string $schoolField;
    private string $titleField;
    private string $contentField;
    private string $urlField;
    private int $timeoutSeconds;

    public function __construct(?string $overrideBaseUrl = null)
    {
        $this->baseUrl = rtrim($overrideBaseUrl ?? (string) Env::get('ES_URL', ''), '/');
        $this->indexPattern = trim((string) Env::get('ES_INDEX', 'school_knowledge'));
        $this->indexPerSchool = Env::bool('ES_INDEX_PER_SCHOOL', false);
        $this->apiKey = trim((string) Env::get('ES_API_KEY', ''));
        $this->username = trim((string) Env::get('ES_USERNAME', ''));
        $this->password = (string) Env::get('ES_PASSWORD', '');
        $this->schoolField = trim((string) Env::get('ES_SCHOOL_FIELD', 'school_code')) ?: 'school_code';
        $this->titleField = trim((string) Env::get('ES_TITLE_FIELD', 'title')) ?: 'title';
        $this->contentField = trim((string) Env::get('ES_CONTENT_FIELD', 'content')) ?: 'content';
        $this->urlField = trim((string) Env::get('ES_URL_FIELD', 'url')) ?: 'url';
        $this->timeoutSeconds = max(2, (int) Env::get('ES_TIMEOUT_SECONDS', '5'));
    }

    public function isConfigured(): bool
    {
        return $this->baseUrl !== '';
    }

    /**
     * Query Elasticsearch for the top matching school-specific knowledge snippets.
     *
     * @return array<int, array{source: string, content: string}>
     */
    public function search(string $schoolCode, string $query, int $limit = 4): array
    {
        if (!$this->isConfigured()) {
            return [];
        }

        $cleanCode = strtoupper(trim($schoolCode));
        $cleanQuery = trim($query);
        if ($cleanCode === '' || $cleanQuery === '') {
            return [];
        }

        $index = $this->resolveIndex($cleanCode);
        $searchQuery = $this->appendMalayalamKeywords($cleanQuery);
        $size = max(1, min(10, $limit));

        $mustClauses = [
            [
                'multi_match' => [
                    'query' => $searchQuery,
                    'fields' => [$this->titleField . '^2', $this->contentField],
                    'type' => 'best_fields',
                    'fuzziness' => 'AUTO',
                ],
            ],
        ];

        $filterClauses = [];
        if (!$this->indexPerSchool && !str_contains($this->indexPattern, '{school_code}')) {
            $lowerCode = strtolower($cleanCode);
            $filterClauses[] = [
                'bool' => [
                    'should' => [
                        ['term' => [$this->schoolField => $cleanCode]],
                        ['term' => [$this->schoolField => $lowerCode]],
                        ['term' => [$this->schoolField . '.keyword' => $cleanCode]],
                        ['term' => [$this->schoolField . '.keyword' => $lowerCode]],
                    ],
                    'minimum_should_match' => 1,
                ],
            ];
        }

        $payload = [
            'size' => $size,
            '_source' => [$this->titleField, $this->contentField, $this->urlField],
            'query' => [
                'bool' => [
                    'must' => $mustClauses,
                    'filter' => $filterClauses,
                ],
            ],
        ];

        $endpoint = $this->baseUrl . '/' . rawurlencode($index) . '/_search';
        $response = $this->postJson($endpoint, $payload);
        if ($response === null) {
            return [];
        }

        $hits = $response['hits']['hits'] ?? [];
        if (!is_array($hits)) {
            return [];
        }

        $sections = [];
        foreach ($hits as $hit) {
            $src = is_array($hit['_source'] ?? null) ? $hit['_source'] : [];
            $content = trim((string) ($src[$this->contentField] ?? ''));
            if ($content === '') {
                continue;
            }
            $title = trim((string) ($src[$this->titleField] ?? ''));
            $url = trim((string) ($src[$this->urlField] ?? ''));
            $sourceLabel = $title !== '' ? $title : ($url !== '' ? $url : 'School Knowledge');
            if ($url !== '' && $title !== '' && !str_contains($content, $url)) {
                $content .= "\nReference: " . $url;
            }

            $sections[] = [
                'source' => $sourceLabel,
                'content' => mb_substr($content, 0, 1800),
            ];
        }

        return $sections;
    }

    private function resolveIndex(string $cleanCode): string
    {
        $lower = strtolower($cleanCode);
        if (str_contains($this->indexPattern, '{school_code}')) {
            return str_replace('{school_code}', $lower, $this->indexPattern);
        }
        if ($this->indexPerSchool) {
            return $lower;
        }
        return $this->indexPattern !== '' ? $this->indexPattern : 'school_knowledge';
    }

    private function appendMalayalamKeywords(string $query): string
    {
        $qLower = mb_strtolower($query);
        $map = [
            'ഫീസ്' => 'fee fees tuition',
            'അഡ്മിഷൻ' => 'admission admissions',
            'പ്രവേശനം' => 'admission admissions',
            'സമയം' => 'timing timings hours',
            'ബസ്' => 'bus transport route',
            'യാത്ര' => 'bus transport',
            'ട്രാൻസ്പോർട്ട്' => 'transport bus',
            'ഫോൺ' => 'contact phone email',
            'വിലാസം' => 'contact address location',
            'സൗകര്യ' => 'facilities library lab',
            'അവധി' => 'holiday vacation calendar',
        ];

        $extra = [];
        foreach ($map as $needle => $english) {
            if (str_contains($qLower, $needle)) {
                $extra[] = $english;
            }
        }

        return $extra === [] ? $query : ($query . ' ' . implode(' ', $extra));
    }

    /**
     * @return array<string, mixed>|null
     */
    private function postJson(string $url, array $payload): ?array
    {
        $ch = curl_init($url);
        if ($ch === false) {
            return null;
        }

        $headers = ['Content-Type: application/json'];
        if ($this->apiKey !== '') {
            $headers[] = 'Authorization: ApiKey ' . $this->apiKey;
        } elseif ($this->username !== '') {
            $headers[] = 'Authorization: Basic ' . base64_encode($this->username . ':' . $this->password);
        }

        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $this->timeoutSeconds,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);

        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false || $status >= 400) {
            UsageService::logError(sprintf(
                'Elasticsearch query failed (%s): %s',
                $status > 0 ? "HTTP {$status}" : 'curl',
                $err !== '' ? $err : substr((string) $raw, 0, 200)
            ));
            return null;
        }

        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : null;
    }
}
