<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use RuntimeException;

/**
 * Multi-tenant file-backed knowledge store for uploaded school documents & chunks.
 * Strictly isolates every document and retrieval query by validated school_code.
 */
final class KnowledgeStoreService
{
    private string $baseStorage;

    public function __construct()
    {
        $this->baseStorage = dirname(__DIR__, 2) . '/storage';
    }

    public function validateSchoolCode(string $schoolCode): string
    {
        $clean = strtoupper(trim($schoolCode));
        if (preg_match('/^[A-Z0-9_]{3,32}$/', $clean) !== 1) {
            throw new RuntimeException('Invalid school_code format.');
        }
        return $clean;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listDocuments(string $schoolCode): array
    {
        $code = $this->validateSchoolCode($schoolCode);
        $records = $this->readIndex($code);

        return array_map(static function (array $doc): array {
            return [
                'id' => $doc['id'],
                'school_code' => $doc['school_code'],
                'document_name' => $doc['document_name'],
                'extension' => $doc['extension'],
                'file_size_bytes' => $doc['file_size_bytes'],
                'chunk_count' => count($doc['chunks'] ?? []),
                'status' => $doc['status'] ?? 'indexed',
                'preview' => $doc['preview'] ?? '',
                'created_at' => $doc['created_at'],
            ];
        }, $records);
    }

    /**
     * Save uploaded file, extract text, chunk it, and persist tenant-isolated index.
     *
     * @return array<string, mixed>
     */
    public function addUploadedDocument(string $schoolCode, array $uploadedFile, ?string $customTitle = null): array
    {
        $code = $this->validateSchoolCode($schoolCode);

        $error = (int) ($uploadedFile['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw new RuntimeException('File upload failed with error code ' . $error . '.');
        }

        $tmpPath = (string) ($uploadedFile['tmp_name'] ?? '');
        $origName = basename((string) ($uploadedFile['name'] ?? 'document.txt'));
        $sizeBytes = (int) ($uploadedFile['size'] ?? 0);

        if ($sizeBytes <= 0 || $sizeBytes > 10 * 1024 * 1024) {
            throw new RuntimeException('File size must be between 1 byte and 10 MB.');
        }

        $ext = strtolower((string) pathinfo($origName, PATHINFO_EXTENSION));
        if (!in_array($ext, ['pdf', 'docx', 'txt', 'md', 'csv'], true)) {
            throw new RuntimeException('Only PDF, DOCX, TXT, MD, and CSV files are allowed.');
        }

        $uploadDir = $this->baseStorage . '/uploads/' . $code;
        if (!is_dir($uploadDir)) {
            @mkdir($uploadDir, 0775, true);
        }

        $docId = 'doc_' . bin2hex(random_bytes(6));
        $safeStoredName = $docId . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $origName);
        $destPath = $uploadDir . '/' . $safeStoredName;

        $moved = is_uploaded_file($tmpPath)
            ? move_uploaded_file($tmpPath, $destPath)
            : copy($tmpPath, $destPath);

        if (!$moved) {
            throw new RuntimeException('Failed to store uploaded file.');
        }

        try {
            $extractor = new DocumentExtractor();
            $text = $extractor->extract($destPath, $ext);
            $chunks = $extractor->chunkText($text, 900, 150);

            if ($chunks === []) {
                throw new RuntimeException('The uploaded document appears to be empty.');
            }

            $title = trim((string) $customTitle) !== '' ? trim((string) $customTitle) : $origName;

            $record = [
                'id' => $docId,
                'school_code' => $code,
                'document_name' => $title,
                'original_filename' => $origName,
                'stored_path' => $destPath,
                'extension' => $ext,
                'file_size_bytes' => $sizeBytes,
                'status' => 'indexed',
                'preview' => mb_substr($chunks[0], 0, 180),
                'chunks' => $chunks,
                'created_at' => gmdate('c'),
            ];

            $index = $this->readIndex($code);
            array_unshift($index, $record);
            $this->writeIndex($code, $index);

            return [
                'id' => $record['id'],
                'school_code' => $record['school_code'],
                'document_name' => $record['document_name'],
                'extension' => $record['extension'],
                'file_size_bytes' => $record['file_size_bytes'],
                'chunk_count' => count($chunks),
                'status' => 'indexed',
                'preview' => $record['preview'],
                'created_at' => $record['created_at'],
            ];
        } catch (\Throwable $e) {
            @unlink($destPath);
            throw $e;
        }
    }

    public function deleteDocument(string $schoolCode, string $docId): bool
    {
        $code = $this->validateSchoolCode($schoolCode);
        $index = $this->readIndex($code);
        $remaining = [];
        $deleted = false;

        foreach ($index as $doc) {
            if (($doc['id'] ?? '') === $docId) {
                $deleted = true;
                if (!empty($doc['stored_path']) && is_file($doc['stored_path'])) {
                    @unlink($doc['stored_path']);
                }
                continue;
            }
            $remaining[] = $doc;
        }

        if ($deleted) {
            $this->writeIndex($code, $remaining);
        }

        return $deleted;
    }

    /**
     * Retrieve top relevant chunks from uploaded documents for a given query.
     *
     * @return array<int, array{source: string, content: string}>
     */
    public function retrieveRelevantSections(string $schoolCode, string $query, int $topK = 5): array
    {
        $code = $this->validateSchoolCode($schoolCode);
        $docs = $this->readIndex($code);
        if ($docs === []) {
            return [];
        }

        $qLower = mb_strtolower($query);
        $tokens = preg_split('/[^\p{L}\p{N}]+/u', $qLower, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $keywords = array_values(array_unique(array_filter(
            $tokens,
            static fn(string $t): bool => mb_strlen($t) >= 2
        )));

        $scored = [];
        foreach ($docs as $doc) {
            $docName = (string) ($doc['document_name'] ?? 'Uploaded Document');
            foreach ((array) ($doc['chunks'] ?? []) as $idx => $chunk) {
                $cLower = mb_strtolower((string) $chunk);
                $score = 0.0;

                if ($qLower !== '' && str_contains($cLower, $qLower)) {
                    $score += 10.0;
                }
                foreach ($keywords as $kw) {
                    if (str_contains($cLower, $kw)) {
                        $score += 2.0;
                    }
                    if (str_contains(mb_strtolower($docName), $kw)) {
                        $score += 1.5;
                    }
                }

                // Always give small base score so recently uploaded docs stay discoverable on broad queries
                $score += 0.1 / ($idx + 1);

                $scored[] = [
                    'score' => $score,
                    'source' => $docName,
                    'content' => (string) $chunk,
                ];
            }
        }

        usort($scored, static fn(array $a, array $b): int => $b['score'] <=> $a['score']);
        $top = array_slice($scored, 0, $topK);

        return array_map(static fn(array $item): array => [
            'source' => $item['source'],
            'content' => $item['content'],
        ], $top);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function readIndex(string $schoolCode): array
    {
        $file = $this->indexPath($schoolCode);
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
     * @param array<int, array<string, mixed>> $records
     */
    private function writeIndex(string $schoolCode, array $records): void
    {
        $file = $this->indexPath($schoolCode);
        $dir = dirname($file);
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        file_put_contents($file, json_encode($records, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    }

    private function indexPath(string $schoolCode): string
    {
        return $this->baseStorage . '/knowledge/' . $schoolCode . '/documents.json';
    }
}
