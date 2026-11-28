<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreResidentDocumentRequest;
use App\Models\Resident;
use App\Models\ResidentDocument;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ResidentDocumentController extends Controller
{
    public function index(Resident $resident): JsonResponse
    {
        $this->authorize('view', $resident);
        return ApiResponse::success($resident->documents()->latest()->get());
    }

    public function store(StoreResidentDocumentRequest $request, Resident $resident): JsonResponse
    {
        $this->authorize('update', $resident);
        $file = $request->file('file');
        $tenantId = app(\App\Support\Tenancy\TenantContext::class)->id();
        $name = Str::uuid().'.'.$file->extension();
        $path = $file->storeAs("tenants/{$tenantId}/residents/{$resident->id}", $name, 'local');
        $document = ResidentDocument::create(['resident_id' => $resident->id, 'uploaded_by' => $request->user()->id, 'document_type' => $request->validated('document_type'), 'original_name' => $file->getClientOriginalName(), 'disk' => 'local', 'path' => $path, 'mime_type' => $file->getMimeType() ?: 'application/octet-stream', 'size_bytes' => $file->getSize()]);
        app(\App\Services\AuditLogger::class)->record('resident_document.uploaded', $document, ['resident_id' => $resident->id], $request);
        return ApiResponse::created($document, 'Document uploaded.');
    }

    public function download(ResidentDocument $document): StreamedResponse
    {
        $this->authorize('view', $document);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 404);
        return Storage::disk($document->disk)->download($document->path, $document->original_name);
    }

    public function destroy(Request $request, ResidentDocument $document): JsonResponse
    {
        $this->authorize('delete', $document);
        Storage::disk($document->disk)->delete($document->path);
        app(\App\Services\AuditLogger::class)->record('resident_document.deleted', $document, [], $request);
        $document->delete();
        return ApiResponse::success(null, 'Document deleted.');
    }
}
