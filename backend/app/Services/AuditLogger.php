<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\AuditLog;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

final class AuditLogger
{
    public function __construct(private readonly TenantContext $tenantContext) {}

    public function record(string $event, Model $subject, array $metadata = [], ?Request $request = null, ?int $userId = null): void
    {
        $tenantId = $subject->getAttribute('tenant_id') ?? $this->tenantContext->id();
        $actorId = $userId ?? $request?->user()?->getAuthIdentifier();

        AuditLog::query()->create([
            'tenant_id' => $tenantId,
            'user_id' => $actorId,
            'event' => $event,
            'subject_type' => $subject::class,
            'subject_id' => $subject->getKey(),
            'metadata' => $metadata,
            'ip_address' => $request?->ip(),
            'user_agent' => mb_substr((string) $request?->userAgent(), 0, 512),
            'created_at' => now(),
        ]);

        ActivityLog::query()->create([
            'tenant_id' => $tenantId,
            'user_id' => $actorId,
            'description' => $event,
            'subject_type' => $subject::class,
            'subject_id' => $subject->getKey(),
            'properties' => $metadata,
            'created_at' => now(),
        ]);

        if ($tenantId !== null) {
            event(new \App\Events\DomainActionRecorded($event, (int) $tenantId, $metadata));
        }
    }
}
