<?php

namespace App\Policies;

final class ResidentPolicy extends TenantAccessPolicy
{
    public function viewAny(\App\Models\User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active' && !$user->hasRole('resident');
    }

    public function create(\App\Models\User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole('tenant_admin', 'manager', 'receptionist');
    }

    public function view(\App\Models\User $user, \App\Models\TenantModel $model): bool
    {
        if (!parent::view($user, $model)) return false;
        return !$user->hasRole('resident') || ((int) $model->user_id === (int) $user->id);
    }
}
