<?php

declare(strict_types=1);

namespace GjSchoolAi\Services\AI;

use GjSchoolAi\Config\Env;

/**
 * Resolves primary + backup AI providers from .env so Gemini, OpenAI, or
 * OpenAI-compatible endpoints (Ollama/Groq/OpenRouter) switch & fail over cleanly.
 */
final class AIProviderFactory
{
    /**
     * @return array{name: string, provider: ?AIProviderInterface}
     */
    public static function resolve(?string $schoolCode = null): array
    {
        $ordered = self::resolveOrdered($schoolCode);
        return $ordered[0] ?? ['name' => 'none', 'provider' => null];
    }

    /**
     * Returns all configured providers in priority order [primary, backup...].
     *
     * @return array<int, array{name: string, provider: AIProviderInterface}>
     */
    public static function resolveOrdered(?string $schoolCode = null): array
    {
        $candidates = [];
        $seenNames = [];

        $push = static function (string $name, AIProviderInterface $provider) use (&$candidates, &$seenNames): void {
            if (isset($seenNames[$name])) {
                return;
            }
            $seenNames[$name] = true;
            $candidates[] = ['name' => $name, 'provider' => $provider];
        };

        // 1. Optional per-school override keys first
        if ($schoolCode !== null && trim($schoolCode) !== '') {
            $prefix = strtoupper(preg_replace('/[^A-Z0-9_]/i', '', $schoolCode) ?? '') . '_';
            $schoolUniversal = trim((string) Env::get($prefix . 'AI_API_KEY', ''));
            $schoolGemini = trim((string) Env::get($prefix . 'GEMINI_API_KEY', ''));
            $schoolOpenAi = trim((string) Env::get($prefix . 'OPENAI_API_KEY', ''));

            if ($schoolUniversal !== '') {
                if (str_starts_with($schoolUniversal, 'sk-')) {
                    $push('openai', new OpenAIProvider($schoolUniversal));
                } else {
                    $push('gemini', new GeminiProvider($schoolUniversal));
                }
            }
            if ($schoolOpenAi !== '') {
                $push('openai', new OpenAIProvider($schoolOpenAi));
            }
            if ($schoolGemini !== '') {
                $push('gemini', new GeminiProvider($schoolGemini));
            }
        }

        $configuredProvider = strtolower(trim((string) Env::get('AI_PROVIDER', 'auto')));
        $universalKey = trim((string) Env::get('AI_API_KEY', ''));
        $geminiKey = trim((string) Env::get('GEMINI_API_KEY', ''));
        $openAiKey = trim((string) Env::get('OPENAI_API_KEY', ''));
        $openAiProvider = new OpenAIProvider();
        $openAiAvailable = $openAiKey !== '' || $openAiProvider->isConfigured();

        // 2. Unified AI_API_KEY takes primary preference if filled
        if ($universalKey !== '') {
            $isOpenAiKey = str_starts_with($universalKey, 'sk-');
            if ($configuredProvider === 'openai' || ($configuredProvider === 'auto' && $isOpenAiKey)) {
                $push('openai', new OpenAIProvider($universalKey));
            } else {
                $push('gemini', new GeminiProvider($universalKey));
            }
        }

        // 3. Explicit AI_PROVIDER preference next, followed by any configured backup key
        if ($configuredProvider === 'openai') {
            if ($openAiAvailable) {
                $push('openai', $openAiProvider);
            }
            if ($geminiKey !== '') {
                $push('gemini', new GeminiProvider($geminiKey));
            }
        } else {
            if ($geminiKey !== '') {
                if (str_starts_with($geminiKey, 'sk-')) {
                    $push('openai', new OpenAIProvider($geminiKey));
                } else {
                    $push('gemini', new GeminiProvider($geminiKey));
                }
            }
            if ($openAiAvailable) {
                $push('openai', $openAiProvider);
            }
        }

        return $candidates;
    }

    /**
     * @return array<int, string>
     */
    public static function failoverProviderNames(?string $schoolCode = null): array
    {
        $ordered = self::resolveOrdered($schoolCode);
        if (count($ordered) <= 1) {
            return [];
        }
        return array_values(array_map(
            static fn(array $item): string => $item['name'],
            array_slice($ordered, 1)
        ));
    }

    public static function activeModel(string $providerName): ?string
    {
        return match ($providerName) {
            'gemini' => (string) Env::get('GEMINI_CHAT_MODEL', 'gemini-2.5-flash'),
            'openai' => (string) Env::get('OPENAI_CHAT_MODEL', 'gpt-4o-mini'),
            default => null,
        };
    }
}
