<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Database;
use GjSchoolAi\Config\Env;
use PDO;
use Throwable;

/**
 * Multi-tenant MySQL repository for schools, branding settings, FAQs, domain checks,
 * and chat/usage logging, with automatic DemoKnowledgeService fallback for SCHOOL_001.
 */
final class SchoolRepository
{
    private DemoKnowledgeService $demoService;

    public function __construct(?DemoKnowledgeService $demoService = null)
    {
        $this->demoService = $demoService ?? new DemoKnowledgeService();
    }

    public function findActiveSchoolConfig(string $schoolCode): ?array
    {
        $code = strtoupper(trim($schoolCode));
        if ($code === '') {
            return null;
        }

        $pdo = Database::connection($code);
        if ($pdo !== null) {
            try {
                $stmt = $pdo->prepare(
                    'SELECT s.school_code, s.school_name, s.board, s.location,
                            s.contact_email, s.contact_phone,
                            a.assistant_name, a.assistant_subtitle, a.logo_url,
                            a.primary_color, a.welcome_message, a.suggested_questions,
                            a.default_language, a.supported_languages, a.widget_position
                     FROM schools s
                     LEFT JOIN school_ai_settings a ON a.school_id = s.id
                     WHERE UPPER(s.school_code) = :code AND s.status = :status
                     LIMIT 1'
                );
                $stmt->execute([
                    ':code' => $code,
                    ':status' => 'active',
                ]);
                $row = $stmt->fetch(PDO::FETCH_ASSOC);

                if (is_array($row)) {
                    $mapped = $this->mapDbConfigRow($row);
                    $domains = $this->fetchActiveDomains($pdo, $code);
                    $this->writeSnapshot($code, [
                        'config' => $mapped,
                        'domains' => $domains,
                    ]);
                    return $mapped;
                }
            } catch (Throwable $e) {
                UsageService::logError('MySQL school lookup failed: ' . $e->getMessage());
            }
        }

        $snap = $this->readSnapshot($code);
        if (is_array($snap['config'] ?? null)) {
            return $snap['config'];
        }

        return $this->demoService->getSchoolConfig($code);
    }

    /**
     * @return array<int, array{source: string, content: string}>
     */
    public function getKnowledgeSections(string $schoolCode): array
    {
        $code = strtoupper(trim($schoolCode));
        $sections = [];
        $pdo = Database::connection($code);

        if ($pdo !== null) {
            try {
                $schoolStmt = $pdo->prepare(
                    'SELECT id, school_name, board, location, contact_email, contact_phone
                     FROM schools
                     WHERE UPPER(school_code) = :code AND status = :status
                     LIMIT 1'
                );
                $schoolStmt->execute([':code' => $code, ':status' => 'active']);
                $school = $schoolStmt->fetch(PDO::FETCH_ASSOC);

                if (is_array($school)) {
                    $schoolId = (int) $school['id'];
                    $sections[] = [
                        'source' => 'School Profile',
                        'content' => sprintf(
                            '%s (%s) located in %s. Contact phone: %s. Email: %s.',
                            (string) $school['school_name'],
                            (string) ($school['board'] ?: 'Affiliated School'),
                            (string) ($school['location'] ?: 'India'),
                            (string) ($school['contact_phone'] ?: 'school office'),
                            (string) ($school['contact_email'] ?: 'school office email')
                        ),
                    ];

                    $faqStmt = $pdo->prepare(
                        'SELECT category, question, answer
                         FROM school_faqs
                         WHERE school_id = :sid AND is_active = 1
                         ORDER BY id ASC'
                    );
                    $faqStmt->execute([':sid' => $schoolId]);
                    while ($faq = $faqStmt->fetch(PDO::FETCH_ASSOC)) {
                        $sections[] = [
                            'source' => (string) ($faq['category'] ?: 'School FAQ'),
                            'content' => trim((string) $faq['question']) . "\n" . trim((string) $faq['answer']),
                        ];
                    }

                    $chunkStmt = $pdo->prepare(
                        'SELECT d.document_name, c.chunk_content
                         FROM document_chunks c
                         INNER JOIN school_documents d ON d.id = c.document_id
                         WHERE c.school_id = :sid AND d.processing_status = :status
                         ORDER BY c.id ASC
                         LIMIT 30'
                    );
                    $chunkStmt->execute([':sid' => $schoolId, ':status' => 'indexed']);
                    while ($chunk = $chunkStmt->fetch(PDO::FETCH_ASSOC)) {
                        $sections[] = [
                            'source' => (string) ($chunk['document_name'] ?: 'School Document'),
                            'content' => (string) $chunk['chunk_content'],
                        ];
                    }
                }
            } catch (Throwable $e) {
                UsageService::logError('MySQL knowledge lookup failed: ' . $e->getMessage());
            }
        }

        if ($sections !== []) {
            $this->writeSnapshot($code, ['sections' => $sections]);
            return $sections;
        }

        $snap = $this->readSnapshot($code);
        if (!empty($snap['sections']) && is_array($snap['sections'])) {
            return $snap['sections'];
        }

        return $this->demoService->getKnowledgeSections($code);
    }

    /**
     * Retrieve top relevant knowledge sections for a school query (MySQL/files/Elasticsearch).
     *
     * @return array{
     *   selected: array<int, array{source: string, content: string}>,
     *   pool: array<int, array{source: string, content: string}>
     * }
     */
    public function searchKnowledgeSections(string $schoolCode, string $query, int $limit): array
    {
        $driver = strtolower(trim((string) Env::get('KNOWLEDGE_DRIVER', 'auto')));
        $es = new ElasticsearchKnowledgeService();
        $esSections = [];
        if ($es->isConfigured() && in_array($driver, ['auto', 'elasticsearch', 'hybrid'], true)) {
            $esSections = $es->search($schoolCode, $query, $limit);
        }

        $uploadedSections = (new KnowledgeStoreService())->retrieveRelevantSections($schoolCode, $query, $limit);
        if ($driver === 'elasticsearch' && $esSections !== []) {
            $pool = array_merge($esSections, $uploadedSections);
        } else {
            $pool = array_merge($esSections, $uploadedSections, $this->getKnowledgeSections($schoolCode));
        }

        if (count($pool) <= $limit) {
            return ['selected' => $pool, 'pool' => $pool];
        }

        $profile = null;
        $rest = [];
        foreach ($pool as $sec) {
            if ($profile === null && str_contains(mb_strtolower($sec['source']), 'profile')) {
                $profile = $sec;
                continue;
            }
            $rest[] = $sec;
        }

        $remaining = max(1, $limit - ($profile !== null ? 1 : 0));
        $ranked = $this->rankMatchingSections($rest, $query, $remaining, 0.0);
        $selected = $profile !== null ? array_merge([$profile], $ranked) : $ranked;

        return ['selected' => $selected, 'pool' => $pool];
    }

    /**
     * Multi-school offline FAQ & document fallback used when AI providers fail or reach quota.
     *
     * @param array<string, mixed> $schoolConfig
     * @param array<int, array{source: string, content: string}> $candidateSections
     * @return array{answer: string, sources: array<int, string>, answered: bool}
     */
    public function buildFallbackReply(
        string $schoolCode,
        string $message,
        array $schoolConfig,
        array $candidateSections = []
    ): array {
        $code = strtoupper(trim($schoolCode));
        $pool = $candidateSections !== [] ? $candidateSections : $this->getKnowledgeSections($code);

        // Score non-profile sections first across uploaded documents and MySQL/snapshot FAQs
        $bestMatches = $this->rankMatchingSections($pool, $message, 2, 2.0);
        if ($bestMatches !== []) {
            $answers = [];
            $sources = [];
            foreach ($bestMatches as $sec) {
                $answers[] = trim($sec['content']);
                $sources[] = $sec['source'];
            }
            return [
                'answer' => implode("\n\n", $answers),
                'sources' => array_values(array_unique($sources)),
                'answered' => true,
            ];
        }

        if ($code === 'SCHOOL_001') {
            return $this->demoService->answerDemoQuestion($code, $message);
        }

        $name = (string) ($schoolConfig['school_name'] ?? 'our school');
        $phone = (string) ($schoolConfig['contact_phone'] ?? '');
        $email = (string) ($schoolConfig['contact_email'] ?? '');
        $contact = trim(implode(' or ', array_filter([$phone, $email])));
        $suffix = $contact !== '' ? " Please contact {$contact}." : '';

        return [
            'answer' => "I'm sorry, I could not reach the AI service or find a direct match in {$name}'s resources right now.{$suffix}",
            'sources' => [],
            'answered' => false,
        ];
    }

    /**
     * Rank knowledge sections by keyword overlap against a visitor query.
     *
     * @param array<int, array{source: string, content: string}> $sections
     * @return array<int, array{source: string, content: string}>
     */
    public function rankMatchingSections(
        array $sections,
        string $query,
        int $limit,
        float $minScore = 0.0
    ): array {
        $qLower = mb_strtolower(trim($query));
        $tokens = preg_split('/[^\p{L}\p{N}]+/u', $qLower, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $stopwords = [
            'what', 'when', 'where', 'which', 'who', 'whom', 'why', 'how',
            'are', 'is', 'was', 'were', 'am', 'be', 'been', 'being',
            'the', 'and', 'for', 'with', 'from', 'that', 'this', 'these', 'those',
            'can', 'could', 'would', 'should', 'will', 'shall', 'may',
            'you', 'your', 'our', 'about', 'tell', 'give', 'please', 'need', 'want',
            'have', 'has', 'had', 'does', 'did', 'school', 'college', 'details',
            'info', 'information', 'know', 'here', 'there', 'any',
        ];

        $keywords = [];
        foreach (array_unique($tokens) as $tok) {
            if (mb_strlen($tok) < 2 || in_array($tok, $stopwords, true)) {
                continue;
            }
            $keywords[] = $tok;
        }
        $keywords = $this->expandMultilingualKeywords($keywords, $qLower);
        if ($keywords === []) {
            $keywords = array_values(array_unique(array_filter(
                $tokens,
                static fn(string $t): bool => mb_strlen($t) >= 2
            )));
        }

        $scored = [];
        foreach ($sections as $idx => $sec) {
            $srcLower = mb_strtolower($sec['source']);
            if ($minScore > 0.0 && str_contains($srcLower, 'profile')) {
                continue;
            }
            $bodyLower = mb_strtolower($sec['content']);
            $score = 0.0;
            foreach ($keywords as $kw) {
                $stem = (mb_strlen($kw) >= 4 && str_ends_with($kw, 's'))
                    ? (str_ends_with($kw, 'ies') && mb_strlen($kw) >= 5
                        ? substr($kw, 0, -3) . 'y'
                        : substr($kw, 0, -1))
                    : $kw;

                if (str_contains($srcLower, $kw) || ($stem !== $kw && str_contains($srcLower, $stem))) {
                    $score += 4.0;
                }
                if (str_contains($bodyLower, $kw) || ($stem !== $kw && str_contains($bodyLower, $stem))) {
                    $score += 2.0;
                }
            }
            if ($minScore <= 0.0) {
                $score += 0.05 / ($idx + 1);
            }
            if ($score >= $minScore) {
                $scored[] = ['score' => $score, 'section' => $sec];
            }
        }

        usort($scored, static fn(array $a, array $b): int => $b['score'] <=> $a['score']);

        return array_map(
            static fn(array $item): array => $item['section'],
            array_slice($scored, 0, max(1, $limit))
        );
    }

    public function isAllowedDomain(string $origin, ?string $schoolCode = null): bool
    {
        $host = parse_url($origin, PHP_URL_HOST);
        if (!is_string($host) || $host === '') {
            return false;
        }
        $port = parse_url($origin, PHP_URL_PORT);
        $hostLower = strtolower($host);
        $hostWithPort = $port !== null ? $hostLower . ':' . $port : $hostLower;
        $altHost = str_starts_with($hostLower, 'www.')
            ? substr($hostLower, 4)
            : 'www.' . $hostLower;
        $altHostWithPort = $port !== null ? $altHost . ':' . $port : $altHost;
        $cleanCode = $schoolCode !== null && trim($schoolCode) !== ''
            ? strtoupper(trim($schoolCode))
            : null;

        $pdo = Database::connection($cleanCode);
        if ($pdo !== null) {
            try {
                $sql = 'SELECT d.domain
                        FROM school_domains d
                        INNER JOIN schools s ON s.id = d.school_id
                        WHERE s.status = :s_status AND d.status = :d_status';
                $params = [
                    ':s_status' => 'active',
                    ':d_status' => 'active',
                ];
                if ($cleanCode !== null) {
                    $sql .= ' AND UPPER(s.school_code) = :code';
                    $params[':code'] = $cleanCode;
                }

                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
                $rows = $stmt->fetchAll(PDO::FETCH_COLUMN);
                if (is_array($rows) && $this->matchesDomainList($rows, $hostLower, $hostWithPort, $altHost, $altHostWithPort)) {
                    return true;
                }
            } catch (Throwable) {
                // Fall through to snapshot domains if DB query fails
            }
        }

        if ($cleanCode !== null) {
            $snap = $this->readSnapshot($cleanCode);
            $snapDomains = $snap['domains'] ?? null;
            if (is_array($snapDomains) && $this->matchesDomainList($snapDomains, $hostLower, $hostWithPort, $altHost, $altHostWithPort)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<int, string>
     */
    private function fetchActiveDomains(PDO $pdo, string $schoolCode): array
    {
        try {
            $stmt = $pdo->prepare(
                'SELECT d.domain
                 FROM school_domains d
                 INNER JOIN schools s ON s.id = d.school_id
                 WHERE UPPER(s.school_code) = :code AND s.status = :s_status AND d.status = :d_status'
            );
            $stmt->execute([
                ':code' => $schoolCode,
                ':s_status' => 'active',
                ':d_status' => 'active',
            ]);
            $rows = $stmt->fetchAll(PDO::FETCH_COLUMN);
            return is_array($rows) ? array_values(array_map('strval', $rows)) : [];
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * @param array<int, mixed> $domains
     */
    private function matchesDomainList(
        array $domains,
        string $hostLower,
        string $hostWithPort,
        string $altHost,
        string $altHostWithPort
    ): bool {
        $candidates = array_unique([$hostLower, $hostWithPort, $altHost, $altHostWithPort]);
        foreach ($domains as $raw) {
            $pattern = strtolower(trim((string) $raw));
            if ($pattern === '') {
                continue;
            }
            if (in_array($pattern, $candidates, true)) {
                return true;
            }
            if (str_starts_with($pattern, '*.')) {
                $base = substr($pattern, 2);
                if ($base !== '' && ($hostLower === $base || str_ends_with($hostLower, '.' . $base))) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Expand common Malayalam / Manglish school keywords to English equivalents for section ranking.
     *
     * @param array<int, string> $keywords
     * @return array<int, string>
     */
    private function expandMultilingualKeywords(array $keywords, string $queryLower): array
    {
        $map = [
            'ഫീസ്' => ['fee', 'fees', 'tuition'],
            'അഡ്മിഷൻ' => ['admission', 'admissions', 'apply'],
            'പ്രവേശനം' => ['admission', 'admissions'],
            'സമയം' => ['timing', 'timings', 'hours'],
            'ബസ്' => ['bus', 'transport', 'route'],
            'യാത്ര' => ['bus', 'transport'],
            'ട്രാൻസ്പോർട്ട്' => ['transport', 'bus'],
            'ഫോൺ' => ['contact', 'phone', 'email'],
            'വിലാസം' => ['contact', 'address', 'location'],
            'ബന്ധപ്പെട' => ['contact', 'phone', 'email'],
            'സൗകര്യ' => ['facilities', 'facility', 'library', 'lab'],
            'അവധി' => ['holiday', 'vacation', 'calendar'],
            'പ്രിൻസിപ്പൽ' => ['principal', 'contact'],
        ];

        foreach ($map as $needle => $expansions) {
            if (str_contains($queryLower, $needle)) {
                foreach ($expansions as $exp) {
                    $keywords[] = $exp;
                }
            }
        }

        return array_values(array_unique($keywords));
    }

    public function recordChatInteraction(
        string $schoolCode,
        string $sessionIdentifier,
        ?string $originDomain,
        string $userMessage,
        string $assistantReply,
        array $sources,
        bool $wasAnswered,
        string $provider,
        string $model,
        int $inputTokens,
        int $outputTokens
    ): void {
        $pdo = Database::connection($schoolCode);
        if ($pdo === null) {
            return;
        }

        try {
            $schoolStmt = $pdo->prepare('SELECT id FROM schools WHERE UPPER(school_code) = :code LIMIT 1');
            $schoolStmt->execute([':code' => strtoupper(trim($schoolCode))]);
            $schoolId = $schoolStmt->fetchColumn();
            if ($schoolId === false) {
                return;
            }
            $sid = (int) $schoolId;

            $sessInsert = $pdo->prepare(
                'INSERT INTO chat_sessions (school_id, session_identifier, origin_domain)
                 VALUES (:sid, :ident, :origin)
                 ON DUPLICATE KEY UPDATE last_activity_at = CURRENT_TIMESTAMP'
            );
            $sessInsert->execute([
                ':sid' => $sid,
                ':ident' => substr($sessionIdentifier, 0, 100),
                ':origin' => $originDomain !== null ? substr($originDomain, 0, 255) : null,
            ]);

            $sessLookup = $pdo->prepare(
                'SELECT id FROM chat_sessions WHERE school_id = :sid AND session_identifier = :ident LIMIT 1'
            );
            $sessLookup->execute([':sid' => $sid, ':ident' => substr($sessionIdentifier, 0, 100)]);
            $chatSessionId = (int) $sessLookup->fetchColumn();

            if ($chatSessionId > 0) {
                $msgInsert = $pdo->prepare(
                    'INSERT INTO chat_messages (school_id, session_id, role, message, sources_json, was_answered)
                     VALUES (:sid, :cid, :role, :msg, :sources, :answered)'
                );
                $msgInsert->execute([
                    ':sid' => $sid,
                    ':cid' => $chatSessionId,
                    ':role' => 'user',
                    ':msg' => $userMessage,
                    ':sources' => null,
                    ':answered' => 1,
                ]);
                $msgInsert->execute([
                    ':sid' => $sid,
                    ':cid' => $chatSessionId,
                    ':role' => 'assistant',
                    ':msg' => $assistantReply,
                    ':sources' => json_encode(array_values($sources), JSON_UNESCAPED_SLASHES),
                    ':answered' => $wasAnswered ? 1 : 0,
                ]);
            }

            if ($inputTokens > 0 || $outputTokens > 0) {
                $usageInsert = $pdo->prepare(
                    'INSERT INTO ai_usage (school_id, provider, model, operation_type, input_tokens, output_tokens)
                     VALUES (:sid, :provider, :model, :op, :in_tok, :out_tok)'
                );
                $usageInsert->execute([
                    ':sid' => $sid,
                    ':provider' => substr($provider, 0, 40),
                    ':model' => substr($model, 0, 80),
                    ':op' => 'chat',
                    ':in_tok' => max(0, $inputTokens),
                    ':out_tok' => max(0, $outputTokens),
                ]);
            }
        } catch (Throwable $e) {
            UsageService::logError('MySQL chat logging failed: ' . $e->getMessage());
        }
    }

    private function mapDbConfigRow(array $row): array
    {
        $appUrl = rtrim((string) Env::get('APP_URL', 'http://127.0.0.1:8000'), '/');
        $rawLogo = trim((string) ($row['logo_url'] ?? ''));
        if ($rawLogo === '') {
            $logoUrl = $appUrl . '/assets/abc-school-logo.svg';
        } elseif (str_starts_with($rawLogo, '/')) {
            $logoUrl = $appUrl . $rawLogo;
        } else {
            $logoUrl = $rawLogo;
        }

        $suggested = $this->decodeJsonArray($row['suggested_questions'] ?? null, [
            'Admission Information',
            'Fee Structure',
            'School Timings',
            'Facilities & Contact',
        ]);
        $languages = $this->decodeJsonArray($row['supported_languages'] ?? null, ['en']);

        return [
            'school_code' => (string) $row['school_code'],
            'school_name' => (string) $row['school_name'],
            'board' => (string) ($row['board'] ?? 'Affiliated School'),
            'location' => (string) ($row['location'] ?? ''),
            'contact_phone' => (string) ($row['contact_phone'] ?? ''),
            'contact_email' => (string) ($row['contact_email'] ?? ''),
            'office_hours' => 'Mon–Sat, 8:30 AM – 4:00 PM',
            'assistant_name' => (string) ($row['assistant_name'] ?: $row['school_name']),
            'assistant_subtitle' => (string) ($row['assistant_subtitle'] ?? ''),
            'logo_url' => $logoUrl,
            'primary_color' => (string) ($row['primary_color'] ?: '#1B4BB8'),
            'widget_position' => ($row['widget_position'] ?? 'bottom-right') === 'bottom-left'
                ? 'bottom-left'
                : 'bottom-right',
            'default_language' => (string) ($row['default_language'] ?: 'en'),
            'supported_languages' => $languages,
            'welcome_message' => (string) (
                $row['welcome_message']
                ?: ('Welcome to ' . $row['school_name'] . '! How can we help you today?')
            ),
            'suggested_questions' => $suggested,
        ];
    }

    /**
     * @param array<int, string> $default
     * @return array<int, string>
     */
    private function decodeJsonArray(mixed $raw, array $default): array
    {
        if (is_array($raw)) {
            return $raw !== [] ? $raw : $default;
        }
        if (is_string($raw) && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded) && $decoded !== []) {
                return array_values(array_map('strval', $decoded));
            }
        }
        return $default;
    }

    private function snapshotPath(string $schoolCode): string
    {
        $clean = preg_replace('/[^A-Z0-9_]/', '', strtoupper(trim($schoolCode))) ?: 'SCHOOL_001';
        return dirname(__DIR__, 2) . '/storage/cache/snapshots/' . $clean . '.json';
    }

    /**
     * @return array<string, mixed>
     */
    private function readSnapshot(string $schoolCode): array
    {
        $file = $this->snapshotPath($schoolCode);
        if (!is_file($file)) {
            return [];
        }
        $raw = @file_get_contents($file);
        if ($raw === false) {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @param array<string, mixed> $patch
     */
    private function writeSnapshot(string $schoolCode, array $patch): void
    {
        $existing = $this->readSnapshot($schoolCode);
        $merged = array_merge($existing, $patch, ['updated_at' => gmdate('c')]);
        $file = $this->snapshotPath($schoolCode);
        $dir = dirname($file);
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $encoded = json_encode($merged, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($encoded !== false) {
            @file_put_contents($file, $encoded, LOCK_EX);
        }
    }
}
