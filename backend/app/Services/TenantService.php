<?php

namespace App\Services;

use App\Models\Tenant;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class TenantService
{
    public function changeStatus(Tenant $tenant, string $status, ?int $actorId = null): Tenant
    {
        if (!in_array($status, ['active', 'suspended'], true)) {
            throw ValidationException::withMessages(['status' => ['Tenant status must be active or suspended.']]);
        }

        return DB::transaction(function () use ($tenant, $status, $actorId): Tenant {
            $tenant->update(['status' => $status, 'suspended_at' => $status === 'suspended' ? now() : null]);
            app(AuditLogger::class)->record('tenant.'.$status, $tenant, [], userId: $actorId);
            return $tenant->fresh();
        });
    }
}
