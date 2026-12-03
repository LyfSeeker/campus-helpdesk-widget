<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use DOMDocument;
use GjSchoolAi\Config\Env;
use GjSchoolAi\Services\AI\GeminiProvider;
use RuntimeException;

/**
 * Extracts and chunks clean UTF-8 text from TXT, MD, CSV, DOCX, and PDF files
 * using pure PHP 8.2 (no Python or mandatory external binaries required).
 */
final class DocumentExtractor
{
    public function extract(string $filePath, string $extension): string
    {
        $ext = strtolower($extension);

        return match ($ext) {
            'txt', 'md', 'csv' => $this->extractPlainText($filePath),
            'docx' => $this->extractDocx($filePath),
            'pdf' => $this->extractPdf($filePath),
            default => throw new RuntimeException("Unsupported file extension: .{$ext}"),
        };
    }

    /**
     * Split extracted document text into overlapping semantic chunks.
     *
     * @return array<int, string>
     */
    public function chunkText(string $text, int $chunkSize = 900, int $overlap = 150): array
    {
        $normalized = preg_replace("/\r\n|\r/", "\n", $text) ?? $text;
        $normalized = preg_replace("/[ \t]+/", " ", $normalized) ?? $normalized;
        $normalized = preg_replace("/\n{3,}/", "\n\n", $normalized) ?? $normalized;
        $normalized = trim($normalized);

        if ($normalized === '') {
            return [];
        }

        $totalLen = mb_strlen($normalized);
        if ($totalLen <= $chunkSize) {
            return [$normalized];
        }

        $chunks = [];
        $start = 0;

        while ($start < $totalLen) {
            $slice = mb_substr($normalized, $start, $chunkSize);
            if ($start + $chunkSize < $totalLen) {
                $lastBreak = max(
                    (int) mb_strrpos($slice, "\n\n"),
                    (int) mb_strrpos($slice, ". "),
                    (int) mb_strrpos($slice, "\n")
                );
                if ($lastBreak > (int) ($chunkSize * 0.45)) {
                    $slice = mb_substr($slice, 0, $lastBreak + 1);
                }
            }

            $trimmed = trim($slice);
            if ($trimmed !== '') {
                $chunks[] = $trimmed;
            }

            $advance = max(100, mb_strlen($slice) - $overlap);
            $start += $advance;
        }

        return $chunks;
    }

    private function extractPlainText(string $filePath): string
    {
        $raw = @file_get_contents($filePath);
        if ($raw === false) {
            throw new RuntimeException('Unable to read uploaded text file.');
        }

        // Strip UTF-8 BOM if present
        if (str_starts_with($raw, "\xEF\xBB\xBF")) {
            $raw = substr($raw, 3);
        }

        if (!mb_check_encoding($raw, 'UTF-8')) {
            $raw = (string) mb_convert_encoding($raw, 'UTF-8', 'ISO-8859-1,Windows-1252');
        }

        return trim($raw);
    }

    private function extractDocx(string $filePath): string
    {
        $xmlContent = $this->readZipEntry($filePath, 'word/document.xml');
        if ($xmlContent === null) {
            throw new RuntimeException('Invalid DOCX file: word/document.xml was not found.');
        }

        $dom = new DOMDocument();
        $prevUseErrors = libxml_use_internal_errors(true);
        $loaded = $dom->loadXML($xmlContent);
        libxml_clear_errors();
        libxml_use_internal_errors($prevUseErrors);

        if (!$loaded) {
            throw new RuntimeException('Unable to parse DOCX XML content.');
        }

        $paragraphs = [];
        foreach ($dom->getElementsByTagName('p') as $pNode) {
            $text = trim($pNode->textContent);
            if ($text !== '') {
                $paragraphs[] = $text;
            }
        }

        return trim(implode("\n", $paragraphs));
    }

    private function extractPdf(string $filePath): string
    {
        $bytes = @file_get_contents($filePath);
        if ($bytes === false) {
            throw new RuntimeException('Unable to read uploaded PDF file.');
        }

        $text = $this->extractPdfStreams($bytes);

        // Fallback to Gemini multimodal extraction for complex/compressed/scanned PDFs
        if (mb_strlen(trim($text)) < 40) {
            $geminiKey = trim((string) Env::get('GEMINI_API_KEY', ''));
            if ($geminiKey === '') {
                $universal = trim((string) Env::get('AI_API_KEY', ''));
                if ($universal !== '' && !str_starts_with($universal, 'sk-')) {
                    $geminiKey = $universal;
                }
            }

            if ($geminiKey !== '') {
                $gemini = new GeminiProvider($geminiKey);
                $geminiText = $gemini->extractPdfText($bytes);
                if (mb_strlen($geminiText) > mb_strlen(trim($text))) {
                    $text = $geminiText;
                }
            }
        }

        if (trim($text) === '') {
            throw new RuntimeException('Could not extract readable text from this PDF. Please upload a text-based PDF, DOCX, or TXT file.');
        }

        return trim($text);
    }

    /**
     * Pure-PHP PDF stream decompressor for standard text PDFs.
     */
    private function extractPdfStreams(string $bytes): string
    {
        $chunks = [];
        if (preg_match_all('/stream\r?\n(.*?)\r?\nendstream/s', $bytes, $matches) === false) {
            return '';
        }

        foreach ($matches[1] as $rawStream) {
            $decoded = @gzuncompress($rawStream);
            if ($decoded === false) {
                $decoded = @gzinflate($rawStream);
            }
            if ($decoded === false) {
                $decoded = $rawStream;
            }

            if (preg_match_all('/\(([^()]*)\)\s*Tj/s', $decoded, $tjMatches)) {
                foreach ($tjMatches[1] as $str) {
                    $chunks[] = $this->unescapePdfString($str);
                }
            }

            if (preg_match_all('/\[(.*?)\]\s*TJ/s', $decoded, $tjArrays)) {
                foreach ($tjArrays[1] as $arrBody) {
                    if (preg_match_all('/\(([^()]*)\)/s', $arrBody, $inner)) {
                        $chunks[] = $this->unescapePdfString(implode('', $inner[1]));
                    }
                }
            }
        }

        return trim(preg_replace('/\s+/', ' ', implode(' ', $chunks)) ?? '');
    }

    private function unescapePdfString(string $str): string
    {
        return str_replace(
            ['\\(', '\\)', '\\\\', '\\n', '\\r', '\\t'],
            ['(', ')', '\\', "\n", "\r", "\t"],
            $str
        );
    }

    /**
     * Pure-PHP PKZIP Central Directory reader so DOCX extraction works without ext-zip.
     */
    private function readZipEntry(string $zipPath, string $targetName): ?string
    {
        $data = @file_get_contents($zipPath);
        if ($data === false || strlen($data) < 22) {
            return null;
        }

        // Locate End of Central Directory (PK\x05\x06)
        $eocdPos = strrpos($data, "\x50\x4b\x05\x06");
        if ($eocdPos === false || $eocdPos + 22 > strlen($data)) {
            return null;
        }

        $eocd = unpack('vtotalEntries/VcdSize/VcdOffset', substr($data, $eocdPos + 10, 10));
        if (!is_array($eocd)) {
            return null;
        }

        $offset = $eocd['cdOffset'];
        $entries = $eocd['totalEntries'];

        for ($i = 0; $i < $entries; $i++) {
            if ($offset + 46 > strlen($data) || substr($data, $offset, 4) !== "\x50\x4b\x01\x02") {
                break;
            }

            $cd = unpack(
                'vmethod/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen/vcommentLen',
                substr($data, $offset + 10, 22)
            );
            // unpack offsets: cd+10 has method(2), time(2), date(2), crc(4), comp(4), uncomp(4), nameLen(2), extraLen(2), commentLen(2)
            $hdr = unpack(
                'vmethod/vtime/vdate/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen/vcommentLen/vdisk/vintAttr/VextAttr/VlocalOffset',
                substr($data, $offset + 10, 36)
            );
            if (!is_array($hdr)) {
                break;
            }

            $name = substr($data, $offset + 46, $hdr['nameLen']);
            $nextOffset = $offset + 46 + $hdr['nameLen'] + $hdr['extraLen'] + $hdr['commentLen'];

            if ($name === $targetName) {
                $lhOffset = $hdr['localOffset'];
                if ($lhOffset + 30 > strlen($data) || substr($data, $lhOffset, 4) !== "\x50\x4b\x03\x04") {
                    return null;
                }
                $lh = unpack('vnameLen/vextraLen', substr($data, $lhOffset + 26, 4));
                if (!is_array($lh)) {
                    return null;
                }
                $payloadStart = $lhOffset + 30 + $lh['nameLen'] + $lh['extraLen'];
                $compressed = substr($data, $payloadStart, $hdr['compSize']);

                if ($hdr['method'] === 0) {
                    return $compressed;
                }
                if ($hdr['method'] === 8) {
                    $inflated = @gzinflate($compressed);
                    return $inflated !== false ? $inflated : null;
                }
                return null;
            }

            $offset = $nextOffset;
        }

        return null;
    }
}
