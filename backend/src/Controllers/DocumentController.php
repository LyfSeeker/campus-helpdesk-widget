<?php

declare(strict_types=1);

namespace GjSchoolAi\Controllers;

use GjSchoolAi\Core\AdminAuth;
use GjSchoolAi\Core\Request;
use GjSchoolAi\Core\Response;
use GjSchoolAi\Services\KnowledgeStoreService;
use GjSchoolAi\Services\ResponseCacheService;
use GjSchoolAi\Services\SchoolRepository;
use Throwable;

final class DocumentController
{
    public function index(Request $request): void
    {
        AdminAuth::requireAdmin($request);

        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));
        $repo = new SchoolRepository();
        if ($repo->findActiveSchoolConfig($schoolCode) === null) {
            Response::error('School not found.', 404, 'SCHOOL_NOT_FOUND');
        }

        $store = new KnowledgeStoreService();
        Response::json([
            'success' => true,
            'data' => $store->listDocuments($schoolCode),
        ]);
    }

    public function upload(Request $request): void
    {
        AdminAuth::requireAdmin($request);

        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));
        $customTitle = trim((string) $request->input('document_name', ''));

        $repo = new SchoolRepository();
        if ($repo->findActiveSchoolConfig($schoolCode) === null) {
            Response::error('School not found.', 404, 'SCHOOL_NOT_FOUND');
        }

        if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
            Response::error('Please choose a PDF, DOCX, or TXT file to upload.', 422, 'VALIDATION_ERROR');
        }

        try {
            $store = new KnowledgeStoreService();
            $doc = $store->addUploadedDocument($schoolCode, $_FILES['file'], $customTitle);
            (new ResponseCacheService())->invalidateSchool($schoolCode);
            Response::json([
                'success' => true,
                'data' => $doc,
            ], 201);
        } catch (Throwable $e) {
            Response::error($e->getMessage(), 422, 'UPLOAD_FAILED');
        }
    }

    public function delete(Request $request, array $params = []): void
    {
        AdminAuth::requireAdmin($request);

        $docId = trim((string) ($params['id'] ?? ''));
        $schoolCode = strtoupper(trim((string) $request->input('school_code', 'SCHOOL_001')));

        if ($docId === '') {
            Response::error('Document ID is required.', 422, 'VALIDATION_ERROR');
        }

        $store = new KnowledgeStoreService();
        $deleted = $store->deleteDocument($schoolCode, $docId);
        if (!$deleted) {
            Response::error('Document not found.', 404, 'NOT_FOUND');
        }
        (new ResponseCacheService())->invalidateSchool($schoolCode);

        Response::json([
            'success' => true,
            'message' => 'Document removed from school knowledge base.',
        ]);
    }
}
