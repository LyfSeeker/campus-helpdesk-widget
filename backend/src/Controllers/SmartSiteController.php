<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\AI\AIProviderFactory;
use GjSchoolAi\Services\AI\GeminiProvider;
use GjSchoolAi\Services\DemoKnowledgeService;
use GjSchoolAi\Services\DocumentExtractor;
use GjSchoolAi\Services\KnowledgeStoreService;
use GjSchoolAi\Services\UsageService;
use RuntimeException;
use Throwable;

/**
 * Powers on-site AI features beyond the floating chatbot:
 * 1) AI Smart Search across school records
 * 2) AI Admission, Fee & Bus Planner
 * 3) AI School Notice / Circular Summarizer & Malayalam/English Translator
 */
final class SmartSiteController
{
    public function smartSearch(Request $request): void
    {
        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));
        $query = trim((string) $request->input('query', ''));

        if ($query === '' || mb_strlen($query) > 400) {
            Response::error('Please enter a search query (up to 400 characters).', 422, 'VALIDATION_ERROR');
        }

        if (!UsageService::checkRateLimit('search')) {
            Response::error('Too many search requests. Please wait a moment.', 429, 'RATE_LIMITED');
        }

        $demo = new DemoKnowledgeService();
        $schoolConfig = $demo->getSchoolConfig($schoolCode);
        if ($schoolConfig === null) {
            Response::error('School not found.', 404, 'SCHOOL_NOT_FOUND');
        }

        $store = new KnowledgeStoreService();
        $sections = array_merge(
            $store->retrieveRelevantSections($schoolCode, $query, 4),
            $demo->getKnowledgeSections($schoolCode)
        );

        $resolvedAi = AIProviderFactory::resolve();
        if ($resolvedAi['provider'] !== null) {
            try {
                $context = $this->formatSections($sections);
                $phone = (string) ($schoolConfig['contact_phone'] ?? '+91 480 282 5678');
                $email = (string) ($schoolConfig['contact_email'] ?? 'info@abcpublicschool.edu.in');

                $systemPrompt = <<<PROMPT
You are the AI Smart Search engine for {$schoolConfig['school_name']} ({$schoolConfig['location']}).
Answer the visitor's search query strictly from [SCHOOL CONTENT]. NEVER guess or invent facts.
If the answer is not in [SCHOOL CONTENT], set "found" to false and set "summary" to:
"No exact match found in school records. Please call {$phone} or email {$email} for assistance."

Reply in the same language the user searched in (English or Malayalam).
Choose matching page anchor links ONLY from: "#admissions", "#facilities", "#smart-tools", "#contact".
Respond strictly as valid JSON with:
- "found" (boolean)
- "headline" (short 4-8 word title)
- "summary" (concise 2-3 sentence factual answer)
- "highlights" (array of 0-4 short bullet strings)
- "sources" (array of exact source names from [SCHOOL CONTENT])
- "related_links" (array of objects {"label": string, "anchor": "#admissions"|"#facilities"|"#smart-tools"|"#contact"})

[SCHOOL CONTENT]
{$context}
PROMPT;

                $res = $resolvedAi['provider']->generateChatResponse(
                    $systemPrompt,
                    [['role' => 'user', 'content' => $query]],
                    [
                        'temperature' => 0.1,
                        'max_output_tokens' => 650,
                        'response_mime_type' => 'application/json',
                        'response_schema' => [
                            'type' => 'OBJECT',
                            'properties' => [
                                'found' => ['type' => 'BOOLEAN'],
                                'headline' => ['type' => 'STRING'],
                                'summary' => ['type' => 'STRING'],
                                'highlights' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                                'sources' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                                'related_links' => [
                                    'type' => 'ARRAY',
                                    'items' => [
                                        'type' => 'OBJECT',
                                        'properties' => [
                                            'label' => ['type' => 'STRING'],
                                            'anchor' => ['type' => 'STRING'],
                                        ],
                                    ],
                                ],
                            ],
                            'required' => ['found', 'headline', 'summary', 'highlights', 'sources', 'related_links'],
                        ],
                    ]
                );

                $parsed = json_decode($res['text'], true);
                if (is_array($parsed) && !empty($parsed['summary'])) {
                    UsageService::logAiUsage($schoolCode, $resolvedAi['name'], $res['model'], $res['input_tokens'], $res['output_tokens']);
                    Response::json([
                        'success' => true,
                        'data' => [
                            'found' => (bool) ($parsed['found'] ?? true),
                            'headline' => (string) ($parsed['headline'] ?? 'Search Result'),
                            'summary' => (string) $parsed['summary'],
                            'highlights' => array_slice((array) ($parsed['highlights'] ?? []), 0, 4),
                            'sources' => (array) ($parsed['sources'] ?? []),
                            'related_links' => $this->sanitizeLinks((array) ($parsed['related_links'] ?? [])),
                            'mode' => $resolvedAi['name'] . '_ai',
                        ],
                    ]);
                }
            } catch (Throwable) {
                // Fall back cleanly below
            }
        }

        $fallback = $demo->answerDemoQuestion($schoolCode, $query);
        Response::json([
            'success' => true,
            'data' => [
                'found' => $fallback['answered'],
                'headline' => $fallback['answered'] ? 'School Information' : 'Contact Support',
                'summary' => $fallback['answer'],
                'highlights' => [],
                'sources' => $fallback['sources'],
                'related_links' => [['label' => 'Admissions & Fees', 'anchor' => '#admissions']],
                'mode' => 'demo_faq',
            ],
        ]);
    }

    public function admissionPlanner(Request $request): void
    {
        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));
        $grade = trim((string) $request->input('grade', ''));
        $pickupArea = trim((string) $request->input('pickup_area', ''));
        $notes = trim((string) $request->input('notes', ''));

        if ($grade === '') {
            Response::error('Please select the applying class.', 422, 'VALIDATION_ERROR');
        }

        if (!UsageService::checkRateLimit('planner')) {
            Response::error('Too many requests. Please wait a moment.', 429, 'RATE_LIMITED');
        }

        $demo = new DemoKnowledgeService();
        $schoolConfig = $demo->getSchoolConfig($schoolCode);
        if ($schoolConfig === null) {
            Response::error('School not found.', 404, 'SCHOOL_NOT_FOUND');
        }

        $resolvedAi = AIProviderFactory::resolve();
        if ($resolvedAi['provider'] === null) {
            Response::error('AI provider is not configured.', 503, 'AI_UNAVAILABLE');
        }

        $context = $this->formatSections($demo->getKnowledgeSections($schoolCode));
        $phone = (string) ($schoolConfig['contact_phone'] ?? '+91 480 282 5678');

        $userPrompt = "Applying Class: {$grade}\n" .
            ($pickupArea !== '' ? "Bus Pickup Area: {$pickupArea}\n" : "Bus Pickup Area: Not requested\n") .
            ($notes !== '' ? "Parent Notes: {$notes}\n" : '');

        $systemPrompt = <<<PROMPT
You are preparing a structured Admission, Fee & Transport Brief for a parent applying to {$schoolConfig['school_name']}.
Use ONLY facts from [SCHOOL KNOWLEDGE BASE]. NEVER invent fees, bus routes, age limits, or policies.
If the requested pickup area is not explicitly in the bus route list, state clearly that route availability for that stop can be confirmed with the transport office at {$phone}.

Respond strictly as valid JSON with:
- "annual_fee_summary" (string — exact fee for that grade and instalment schedule)
- "transport_note" (string — whether the pickup area is covered and monthly range if available)
- "required_documents" (array of strings — exact checklist for this class)
- "next_steps" (string — concise 2-sentence guidance on how/when to apply)

[SCHOOL KNOWLEDGE BASE]
{$context}
PROMPT;

        try {
            $res = $resolvedAi['provider']->generateChatResponse(
                $systemPrompt,
                [['role' => 'user', 'content' => $userPrompt]],
                [
                    'temperature' => 0.1,
                    'max_output_tokens' => 650,
                    'response_mime_type' => 'application/json',
                    'response_schema' => [
                        'type' => 'OBJECT',
                        'properties' => [
                            'annual_fee_summary' => ['type' => 'STRING'],
                            'transport_note' => ['type' => 'STRING'],
                            'required_documents' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                            'next_steps' => ['type' => 'STRING'],
                        ],
                        'required' => ['annual_fee_summary', 'transport_note', 'required_documents', 'next_steps'],
                    ],
                ]
            );

            $parsed = json_decode($res['text'], true);
            if (!is_array($parsed)) {
                throw new RuntimeException('Unexpected AI response format.');
            }
            UsageService::logAiUsage($schoolCode, $resolvedAi['name'], $res['model'], $res['input_tokens'], $res['output_tokens']);

            Response::json([
                'success' => true,
                'data' => $parsed,
            ]);
        } catch (Throwable $e) {
            UsageService::logError('Admission planner AI fallback triggered: ' . $e->getMessage());
            Response::json([
                'success' => true,
                'data' => $this->buildFallbackAdmissionPlan($grade, $pickupArea, $phone),
            ]);
        }
    }

    public function summarizeNotice(Request $request): void
    {
        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));
        $noticeText = trim((string) $request->input('notice_text', ''));
        $language = strtolower(trim((string) $request->input('language', 'en'))) === 'ml' ? 'Malayalam' : 'English';

        if (!UsageService::checkRateLimit('notice')) {
            Response::error('Too many requests. Please wait a moment.', 429, 'RATE_LIMITED');
        }

        $resolvedAi = AIProviderFactory::resolve();
        if ($resolvedAi['provider'] === null) {
            Response::error('AI provider is not configured.', 503, 'AI_UNAVAILABLE');
        }

        $attachments = [];
        $extractedText = $noticeText;

        if (!empty($_FILES['file']) && is_array($_FILES['file']) && (int) ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
            $file = $_FILES['file'];
            $origName = basename((string) ($file['name'] ?? 'notice'));
            $ext = strtolower((string) pathinfo($origName, PATHINFO_EXTENSION));
            $tmpPath = (string) ($file['tmp_name'] ?? '');
            $size = (int) ($file['size'] ?? 0);

            if ($size <= 0 || $size > 10 * 1024 * 1024) {
                Response::error('File must be under 10 MB.', 422, 'VALIDATION_ERROR');
            }

            if (in_array($ext, ['png', 'jpg', 'jpeg', 'webp'], true)) {
                $bytes = @file_get_contents($tmpPath);
                if ($bytes !== false) {
                    $attachments[] = [
                        'mime_type' => $ext === 'jpg' ? 'image/jpeg' : 'image/' . $ext,
                        'base64' => base64_encode($bytes),
                    ];
                }
            } elseif ($ext === 'pdf' && $resolvedAi['provider'] instanceof GeminiProvider) {
                $bytes = @file_get_contents($tmpPath);
                if ($bytes !== false) {
                    $attachments[] = ['mime_type' => 'application/pdf', 'base64' => base64_encode($bytes)];
                }
            } elseif (in_array($ext, ['pdf', 'docx', 'txt', 'md', 'csv'], true)) {
                $extractedText .= "\n\n" . (new DocumentExtractor())->extract($tmpPath, $ext);
            } else {
                Response::error('Allowed formats: PDF, DOCX, TXT, CSV, PNG, JPG, WEBP.', 422, 'VALIDATION_ERROR');
            }
        }

        $extractedText = trim($extractedText);
        if ($extractedText === '' && $attachments === []) {
            Response::error('Please paste a circular/notice or attach a file.', 422, 'VALIDATION_ERROR');
        }

        $systemPrompt = <<<PROMPT
You are a helpful school communication assistant.
Summarize the school notice or attached circular cleanly in {$language}.
Use ONLY facts stated in the provided text or attached file. Never invent dates, amounts, or rules.
Respond strictly as valid JSON with:
- "title" (short clear heading in {$language})
- "summary" (2-sentence plain summary in {$language})
- "key_points" (array of 3-5 concise action items / dates / fees in {$language})
PROMPT;

        $promptBody = $extractedText !== ''
            ? "Notice text:\n" . mb_substr($extractedText, 0, 12000)
            : 'Please summarize the attached school notice or circular.';

        try {
            $res = $resolvedAi['provider']->generateChatResponse(
                $systemPrompt,
                [['role' => 'user', 'content' => $promptBody]],
                [
                    'temperature' => 0.1,
                    'max_output_tokens' => 700,
                    'attachments' => $attachments,
                    'response_mime_type' => 'application/json',
                    'response_schema' => [
                        'type' => 'OBJECT',
                        'properties' => [
                            'title' => ['type' => 'STRING'],
                            'summary' => ['type' => 'STRING'],
                            'key_points' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                        ],
                        'required' => ['title', 'summary', 'key_points'],
                    ],
                ]
            );

            $parsed = json_decode($res['text'], true);
            if (!is_array($parsed) || empty($parsed['summary'])) {
                throw new RuntimeException('Could not summarize circular.');
            }
            UsageService::logAiUsage($schoolCode, $resolvedAi['name'], $res['model'], $res['input_tokens'], $res['output_tokens']);

            Response::json([
                'success' => true,
                'data' => $parsed,
            ]);
        } catch (Throwable $e) {
            UsageService::logError('Notice summarizer fallback triggered: ' . $e->getMessage());
            if ($extractedText !== '') {
                Response::json([
                    'success' => true,
                    'data' => $this->buildFallbackNoticeSummary($extractedText),
                ]);
            }
            Response::error('Unable to summarize notice: ' . $e->getMessage(), 502, 'AI_ERROR');
        }
    }

    /**
     * @param array<int, array{source: string, content: string}> $sections
     */
    private function formatSections(array $sections): string
    {
        $blocks = [];
        foreach ($sections as $sec) {
            $blocks[] = "### SOURCE: {$sec['source']}\n{$sec['content']}";
        }
        return implode("\n\n", $blocks);
    }

    /**
     * @param array<int, mixed> $links
     * @return array<int, array{label: string, anchor: string}>
     */
    private function sanitizeLinks(array $links): array
    {
        $allowedAnchors = ['#admissions', '#facilities', '#smart-tools', '#contact'];
        $clean = [];
        foreach ($links as $item) {
            if (!is_array($item)) {
                continue;
            }
            $anchor = (string) ($item['anchor'] ?? '');
            $label = trim((string) ($item['label'] ?? ''));
            if ($label !== '' && in_array($anchor, $allowedAnchors, true)) {
                $clean[] = ['label' => $label, 'anchor' => $anchor];
            }
        }
        return array_slice($clean, 0, 3);
    }

    /**
     * Deterministic fallback when upstream AI experiences temporary demand spikes.
     *
     * @return array{
     *   annual_fee_summary: string,
     *   transport_note: string,
     *   required_documents: array<int, string>,
     *   next_steps: string
     * }
     */
    private function buildFallbackAdmissionPlan(string $grade, string $pickupArea, string $phone): array
    {
        $g = mb_strtolower($grade);
        $fee = 'Annual Tuition: Kindergarten ₹28,000, Primary (I–V) ₹34,000, Middle (VI–VIII) ₹38,000, High/Senior Secondary (IX–XII) ₹44,000 (plus ₹5,000 one-time registration for new admissions), payable in 3 term instalments (June, October, January).';

        if (str_contains($g, 'kindergarten') || str_contains($g, 'lkg') || str_contains($g, 'ukg')) {
            $fee = 'Kindergarten (LKG & UKG): ₹28,000/year plus a one-time ₹5,000 admission registration fee, payable in 3 term instalments (June, October, January).';
        } elseif (str_contains($g, 'primary')) {
            $fee = 'Primary (Classes I–V): ₹34,000/year plus a one-time ₹5,000 admission registration fee, payable in 3 term instalments (June, October, January).';
        } elseif (str_contains($g, 'middle')) {
            $fee = 'Middle School (Classes VI–VIII): ₹38,000/year plus a one-time ₹5,000 admission registration fee, payable in 3 term instalments (June, October, January).';
        } elseif (str_contains($g, 'high') || str_contains($g, 'senior')) {
            $fee = 'High & Senior Secondary (Classes IX–XII): ₹44,000/year plus a one-time ₹5,000 admission registration fee, payable in 3 term instalments (June, October, January).';
        }

        $knownAreas = ['irinjalakuda', 'kallettumkara', 'chalakudy', 'kodungallur', 'mala', 'pudukkad', 'ollur', 'triprayar', 'mapranam', 'thrissur'];
        $areaClean = trim($pickupArea);
        $transport = '14 GPS-enabled buses operate across Irinjalakuda, Chalakudy, Kodungallur, Mala, Pudukkad, Ollur, Triprayar, and Thrissur (₹1,200–₹2,400/month based on distance).';
        if ($areaClean !== '') {
            $matched = false;
            foreach ($knownAreas as $ka) {
                if (str_contains(mb_strtolower($areaClean), $ka)) {
                    $matched = true;
                    break;
                }
            }
            $transport = $matched
                ? "Yes, {$areaClean} is on our active GPS-enabled school bus network (₹1,200–₹2,400/month depending on exact stop distance)."
                : "Route coverage for {$areaClean} can be confirmed directly with the campus transport office at {$phone} (standard bus fees are ₹1,200–₹2,400/month).";
        }

        $docs = [
            'Birth Certificate (original for verification + photocopy)',
            'Previous academic year Report Card / Progress Report',
            '3 recent passport-size photographs of the student',
            'Aadhaar copy of student and parents (optional for KYC)',
        ];
        if (!str_contains($g, 'kindergarten')) {
            array_splice($docs, 1, 0, ['Previous school Transfer Certificate (TC) for Class II and above']);
        }

        return [
            'annual_fee_summary' => $fee,
            'transport_note' => $transport,
            'required_documents' => $docs,
            'next_steps' => "Applications open every January online or at the Irinjalakuda campus office (9:00 AM – 3:30 PM, Mon–Fri). For immediate assistance, call {$phone}.",
        ];
    }

    /**
     * @return array{title: string, summary: string, key_points: array<int, string>}
     */
    private function buildFallbackNoticeSummary(string $text): array
    {
        $sentences = preg_split('/(?<=[.!?])\s+|\r?\n+/', trim($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $summary = implode(' ', array_slice($sentences, 0, 2));
        $points = array_slice($sentences, 0, 4);

        return [
            'title' => 'Notice Highlights',
            'summary' => $summary !== '' ? $summary : mb_substr(trim($text), 0, 240),
            'key_points' => $points,
        ];
    }
}
