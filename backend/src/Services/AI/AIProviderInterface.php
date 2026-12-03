<?php

declare(strict_types=1);

namespace GjSchoolAi\Services\AI;

/**
 * Provider-independent AI abstraction so Gemini, OpenAI, or other providers
 * can be swapped without modifying controllers or RAG orchestration.
 */
interface AIProviderInterface
{
    /**
     * Generate a conversational response from system prompt, history, and user query.
     *
     * @param array<int, array{role: string, content: string}> $messages
     * @param array<string, mixed> $options
     * @return array{
     *   text: string,
     *   model: string,
     *   input_tokens: int,
     *   output_tokens: int
     * }
     */
    public function generateChatResponse(string $systemPrompt, array $messages, array $options = []): array;

    /**
     * Generate a dense vector embedding for semantic retrieval (Phase 4).
     *
     * @return array<int, float>
     */
    public function createEmbedding(string $text): array;
}
