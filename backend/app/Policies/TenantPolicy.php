<?php

namespace App\Policies;

use App\Models\Tenant;
use App\Models\User;

final class TenantPolicy
{
    public function viewAny(User $user): bool { return $user->hasRole('platform_owner'); }
    public function view(User $user, Tenant $tenant): bool { return $user->hasRole('platform_owner') || $user->tenant_id === $tenant->id; }
    public function create(User $user): bool { return $user->hasRole('platform_owner'); }
    public function update(User $user, Tenant $tenant): bool { return $user->hasRole('platform_owner'); }
}
