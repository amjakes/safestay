<?php

namespace App\Policies;

final class MaintenanceRequestPolicy extends TenantAccessPolicy
{
    public function create(\App\Models\User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole('tenant_admin', 'manager', 'receptionist', 'resident');
    }

    public function update(\App\Models\User $user, \App\Models\TenantModel $model): bool
    {
        return parent::update($user, $model) || ($this->view($user, $model) && (int) $model->assigned_to === (int) $user->id);
    }
}
