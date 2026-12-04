<?php

declare(strict_types=1);

namespace GjSchoolAi\Services\AI;

use GjSchoolAi\Config\Env;
use RuntimeException;

/**
 * OpenAI-compatible API implementation of AIProviderInterface.
 * Works with OpenAI, Ollama (via OPENAI_BASE_URL), Groq, or OpenRouter with zero code edits.
 */
final class OpenAIProvider implements AIProviderInterface
{
    private string $apiKey;
    private string $baseUrl;
    private string $chatModel;
    private string $embeddingModel;
    private int $timeoutSeconds;

    public function __construct(?string $overrideApiKey = null, ?string $overrideBaseUrl = null, ?string $overrideModel = null)
    {
        $this->apiKey = $overrideApiKey ?? (string) Env::get('OPENAI_API_KEY', '');
        $this->baseUrl = rtrim($overrideBaseUrl ?? (string) Env::get('OPENAI_BASE_URL', 'https://api.openai.com/v1'), '/');
        $this->chatModel = $overrideModel ?? (string) Env::get('OPENAI_CHAT_MODEL', 'gpt-4o-mini');
        $this->embeddingModel = (string) Env::get('OPENAI_EMBEDDING_MODEL', 'text-embedding-3-small');
        $this->timeoutSeconds = max(5, (int) Env::get('OPENAI_TIMEOUT_SECONDS', (string) Env::get('GEMINI_TIMEOUT_SECONDS', '30')));
    }

    public function isConfigured(): bool
    {
        if ($this->apiKey !== '') {
            return true;
        }
        // Local endpoints (e.g. Ollama) do not require an external bearer token
        $host = strtolower((string) (parse_url($this->baseUrl, PHP_URL_HOST) ?: ''));
        return in_array($host, ['localhost', '127.0.0.1'], true);
    }

    public function modelName(): string
    {
        return $this->chatModel;
    }

    public function generateChatResponse(string $systemPrompt, array $messages, array $options = []): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }

        $openAiMessages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        $lastIndex = count($messages) - 1;
        $attachments = is_array($options['attachments'] ?? null) ? $options['attachments'] : [];

        foreach ($messages as $idx => $msg) {
            $role = ($msg['role'] ?? 'user') === 'assistant' ? 'assistant' : 'user';
            $text = (string) ($msg['content'] ?? '');

            if ($idx === $lastIndex && $role === 'user' && $attachments !== []) {
                $contentParts = [['type' => 'text', 'text' => $text]];
                foreach ($attachments as $att) {
                    $mime = (string) ($att['mime_type'] ?? '');
                    if (str_starts_with($mime, 'image/') && !empty($att['base64'])) {
                        $contentParts[] = [
                            'type' => 'image_url',
                            'image_url' => [
                                'url' => 'data:' . $mime . ';base64,' . $att['base64'],
                            ],
                        ];
                    }
                }
                $openAiMessages[] = ['role' => $role, 'content' => $contentParts];
                continue;
            }

            $openAiMessages[] = [
                'role' => $role,
                'content' => $text,
            ];
        }

        $payload = [
            'model' => $this->chatModel,
            'messages' => $openAiMessages,
            'temperature' => (float) ($options['temperature'] ?? 0.3),
            'max_tokens' => (int) ($options['max_output_tokens'] ?? 700),
        ];

        if (($options['response_mime_type'] ?? '') === 'application/json') {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $data = $this->postJson($this->baseUrl . '/chat/completions', $payload);
        $text = $data['choices'][0]['message']['content'] ?? '';
        $usage = $data['usage'] ?? [];

        return [
            'text' => trim((string) $text),
            'model' => (string) ($data['model'] ?? $this->chatModel),
            'input_tokens' => (int) ($usage['prompt_tokens'] ?? 0),
            'output_tokens' => (int) ($usage['completion_tokens'] ?? 0),
        ];
    }

    public function createEmbedding(string $text): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }

        $data = $this->postJson($this->baseUrl . '/embeddings', [
            'model' => $this->embeddingModel,
            'input' => $text,
        ]);

        return $data['data'][0]['embedding'] ?? [];
    }

    private function postJson(string $url, array $payload): array
    {
        $maxAttempts = 2;
        $lastErr = 'OpenAI-compatible request failed.';
        $headers = ['Content-Type: application/json'];
        if ($this->apiKey !== '') {
            $headers[] = 'Authorization: Bearer ' . $this->apiKey;
        }

        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            $ch = curl_init($url);
            if ($ch === false) {
                throw new RuntimeException('Failed to initialize HTTP client.');
            }

            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => $this->timeoutSeconds,
                CURLOPT_HTTPHEADER => $headers,
                CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
            ]);

            $raw = curl_exec($ch);
            $statusCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlError = curl_error($ch);
            curl_close($ch);

            if ($raw === false) {
                $lastErr = 'OpenAI request failed: ' . $curlError;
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
            $lastErr = 'OpenAI API error: ' . $errMsg;

            if (in_array($statusCode, [429, 500, 502, 503, 504], true) && $attempt < $maxAttempts) {
                usleep(450000);
                continue;
            }

            throw new RuntimeException($lastErr);
        }

        throw new RuntimeException($lastErr);
    }
}
