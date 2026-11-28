<?php

namespace App\Policies;

use App\Models\User;
use App\Models\TenantModel;

abstract class TenantAccessPolicy
{
    protected const MANAGERS = ['tenant_admin', 'manager'];

    public function viewAny(User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active';
    }

    public function view(User $user, TenantModel $model): bool
    {
        return $user->tenant_id === $model->tenant_id && $user->status === 'active';
    }

    public function create(User $user): bool
    {
        return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole(...static::MANAGERS);
    }

    public function update(User $user, TenantModel $model): bool
    {
        return $this->view($user, $model) && $user->hasRole(...static::MANAGERS);
    }

    public function delete(User $user, TenantModel $model): bool
    {
        return $this->update($user, $model);
    }
}
