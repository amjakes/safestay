<?php

namespace App\Policies;

final class IncidentPolicy extends TenantAccessPolicy
{
    public function create(\App\Models\User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole('admin', 'manager', 'security');
    }

    public function update(\App\Models\User $user, \App\Models\TenantModel $model): bool
    {
        return $this->view($user, $model) && $user->hasRole('admin', 'manager', 'security');
    }

    public function delete(\App\Models\User $user, \App\Models\TenantModel $model): bool { return false; }
}
