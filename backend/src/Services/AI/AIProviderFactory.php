<?php

declare(strict_types=1);

namespace GjSchoolAi\Services\AI;

use GjSchoolAi\Config\Env;

/**
 * Resolves the active AI provider solely from .env configuration so the
 * GJ web development team can switch between Gemini and OpenAI without code edits.
 */
final class AIProviderFactory
{
    /**
     * @return array{name: string, provider: ?AIProviderInterface}
     */
    public static function resolve(?string $schoolCode = null): array
    {
        // Optional per-school override (e.g. SCHOOL_002_GEMINI_API_KEY) if a school uses separate billing
        if ($schoolCode !== null && trim($schoolCode) !== '') {
            $prefix = strtoupper(preg_replace('/[^A-Z0-9_]/i', '', $schoolCode) ?? '') . '_';
            $schoolUniversal = trim((string) Env::get($prefix . 'AI_API_KEY', ''));
            $schoolGemini = trim((string) Env::get($prefix . 'GEMINI_API_KEY', ''));
            $schoolOpenAi = trim((string) Env::get($prefix . 'OPENAI_API_KEY', ''));
            if ($schoolUniversal !== '') {
                return str_starts_with($schoolUniversal, 'sk-')
                    ? ['name' => 'openai', 'provider' => new OpenAIProvider($schoolUniversal)]
                    : ['name' => 'gemini', 'provider' => new GeminiProvider($schoolUniversal)];
            }
            if ($schoolOpenAi !== '') {
                return ['name' => 'openai', 'provider' => new OpenAIProvider($schoolOpenAi)];
            }
            if ($schoolGemini !== '') {
                return ['name' => 'gemini', 'provider' => new GeminiProvider($schoolGemini)];
            }
        }

        $configuredProvider = strtolower(trim((string) Env::get('AI_PROVIDER', 'auto')));
        $universalKey = trim((string) Env::get('AI_API_KEY', ''));
        $geminiKey = trim((string) Env::get('GEMINI_API_KEY', ''));
        $openAiKey = trim((string) Env::get('OPENAI_API_KEY', ''));

        // 1. If a unified AI_API_KEY is pasted, auto-detect OpenAI ('sk-...') vs Gemini
        if ($universalKey !== '') {
            $isOpenAiKey = str_starts_with($universalKey, 'sk-');
            if ($configuredProvider === 'openai' || ($configuredProvider === 'auto' && $isOpenAiKey)) {
                return ['name' => 'openai', 'provider' => new OpenAIProvider($universalKey)];
            }
            return ['name' => 'gemini', 'provider' => new GeminiProvider($universalKey)];
        }

        // 2. Respect explicit AI_PROVIDER if its matching key is present
        if ($configuredProvider === 'openai' && $openAiKey !== '') {
            return ['name' => 'openai', 'provider' => new OpenAIProvider($openAiKey)];
        }
        if ($configuredProvider === 'gemini' && $geminiKey !== '') {
            // Convenience safeguard: if someone pasted an OpenAI sk-... key into GEMINI_API_KEY
            if (str_starts_with($geminiKey, 'sk-')) {
                return ['name' => 'openai', 'provider' => new OpenAIProvider($geminiKey)];
            }
            return ['name' => 'gemini', 'provider' => new GeminiProvider($geminiKey)];
        }

        // 3. Auto-fallback: if a developer cleared GEMINI_API_KEY and filled OPENAI_API_KEY
        //    (or vice versa) without updating AI_PROVIDER, pick whichever key is configured.
        if ($openAiKey !== '') {
            return ['name' => 'openai', 'provider' => new OpenAIProvider($openAiKey)];
        }
        if ($geminiKey !== '') {
            if (str_starts_with($geminiKey, 'sk-')) {
                return ['name' => 'openai', 'provider' => new OpenAIProvider($geminiKey)];
            }
            return ['name' => 'gemini', 'provider' => new GeminiProvider($geminiKey)];
        }

        return ['name' => 'none', 'provider' => null];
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
