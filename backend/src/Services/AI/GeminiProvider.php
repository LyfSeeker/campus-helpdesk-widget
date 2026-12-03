<?php

declare(strict_types=1);

namespace GjSchoolAi\Services\AI;

use GjSchoolAi\Config\Env;
use RuntimeException;

/**
 * Google Gemini API implementation of AIProviderInterface.
 */
final class GeminiProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $chatModel;
    private string $embeddingModel;
    private int $timeoutSeconds;

    public function __construct(?string $overrideApiKey = null)
    {
        $this->apiKey = $overrideApiKey ?? (string) Env::get('GEMINI_API_KEY', '');
        $this->chatModel = (string) Env::get('GEMINI_CHAT_MODEL', 'gemini-2.5-flash');
        $this->embeddingModel = (string) Env::get('GEMINI_EMBEDDING_MODEL', 'text-embedding-004');
        $this->timeoutSeconds = max(5, (int) Env::get('GEMINI_TIMEOUT_SECONDS', '30'));
    }

    public function isConfigured(): bool
    {
        return $this->apiKey !== '';
    }

    public function generateChatResponse(string $systemPrompt, array $messages, array $options = []): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('GEMINI_API_KEY is not configured.');
        }

        $contents = [];
        $lastIndex = count($messages) - 1;
        $attachments = is_array($options['attachments'] ?? null) ? $options['attachments'] : [];

        foreach ($messages as $idx => $msg) {
            $role = ($msg['role'] ?? 'user') === 'assistant' ? 'model' : 'user';
            $parts = [['text' => (string) ($msg['content'] ?? '')]];

            if ($idx === $lastIndex && $role === 'user' && $attachments !== []) {
                foreach ($attachments as $att) {
                    if (!empty($att['mime_type']) && !empty($att['base64'])) {
                        $parts[] = [
                            'inlineData' => [
                                'mimeType' => (string) $att['mime_type'],
                                'data' => (string) $att['base64'],
                            ],
                        ];
                    }
                }
            }

            $contents[] = [
                'role' => $role,
                'parts' => $parts,
            ];
        }

        $generationConfig = [
            'temperature' => (float) ($options['temperature'] ?? 0.3),
            'maxOutputTokens' => (int) ($options['max_output_tokens'] ?? 700),
        ];

        // Disable hidden reasoning tokens on Gemini 2.5 models for faster, low-cost FAQ replies
        if (str_contains($this->chatModel, '2.5')) {
            $budget = max(0, (int) Env::get('GEMINI_THINKING_BUDGET', '0'));
            $generationConfig['thinkingConfig'] = ['thinkingBudget' => $budget];
        }

        if (!empty($options['response_mime_type'])) {
            $generationConfig['responseMimeType'] = (string) $options['response_mime_type'];
        }
        if (!empty($options['response_schema']) && is_array($options['response_schema'])) {
            $generationConfig['responseSchema'] = $options['response_schema'];
        }

        $payload = [
            'systemInstruction' => [
                'parts' => [['text' => $systemPrompt]],
            ],
            'contents' => $contents,
            'generationConfig' => $generationConfig,
        ];

        $url = sprintf(
            'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent',
            rawurlencode($this->chatModel)
        );

        $data = $this->postJson($url, $payload);
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        $usage = $data['usageMetadata'] ?? [];

        return [
            'text' => trim((string) $text),
            'model' => $this->chatModel,
            'input_tokens' => (int) ($usage['promptTokenCount'] ?? 0),
            'output_tokens' => (int) ($usage['candidatesTokenCount'] ?? 0) + (int) ($usage['thoughtsTokenCount'] ?? 0),
        ];
    }

    public function createEmbedding(string $text): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('GEMINI_API_KEY is not configured.');
        }

        $url = sprintf(
            'https://generativelanguage.googleapis.com/v1beta/models/%s:embedContent',
            rawurlencode($this->embeddingModel)
        );

        $data = $this->postJson($url, [
            'model' => 'models/' . $this->embeddingModel,
            'content' => ['parts' => [['text' => $text]]],
        ]);

        return $data['embedding']['values'] ?? [];
    }

    /**
     * Extract text from complex/scanned PDF bytes using Gemini multimodal input during upload.
     */
    public function extractPdfText(string $pdfBytes): string
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('GEMINI_API_KEY is not configured.');
        }

        $url = sprintf(
            'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent',
            rawurlencode($this->chatModel)
        );

        $data = $this->postJson($url, [
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        [
                            'inlineData' => [
                                'mimeType' => 'application/pdf',
                                'data' => base64_encode($pdfBytes),
                            ],
                        ],
                        [
                            'text' => 'Extract all text content from this school document verbatim as clean plain text. Preserve lists, numbers, fees, dates, and headings. Do not add commentary.',
                        ],
                    ],
                ],
            ],
            'generationConfig' => [
                'temperature' => 0.0,
                'maxOutputTokens' => 4096,
            ],
        ]);

        return trim((string) ($data['candidates'][0]['content']['parts'][0]['text'] ?? ''));
    }

    private function postJson(string $url, array $payload): array
    {
        $maxAttempts = 2;
        $lastErr = 'Gemini request failed.';

        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            $ch = curl_init($url);
            if ($ch === false) {
                throw new RuntimeException('Failed to initialize HTTP client.');
            }

            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => $this->timeoutSeconds,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'x-goog-api-key: ' . $this->apiKey,
                ],
                CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
            ]);

            $raw = curl_exec($ch);
            $statusCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlError = curl_error($ch);
            curl_close($ch);

            if ($raw === false) {
                $lastErr = 'AI service request failed: ' . $curlError;
                if ($attempt < $maxAttempts) {
                    usleep(450000);
                    continue;
                }
                throw new RuntimeException($lastErr);
            }

            $decoded = json_decode($raw, true);
            if (is_array($decoded) && $statusCode < 400) {
                return $decoded;
            }

            $errMsg = $decoded['error']['message'] ?? "HTTP {$statusCode}";
            $lastErr = 'Gemini API error: ' . $errMsg;

            if (in_array($statusCode, [429, 500, 502, 503, 504], true) && $attempt < $maxAttempts) {
                usleep(450000);
                continue;
            }

            throw new RuntimeException($lastErr);
        }

        throw new RuntimeException($lastErr);
    }
}
