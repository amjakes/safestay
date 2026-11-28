<?php

namespace App\Policies;

final class ResidentDocumentPolicy extends TenantAccessPolicy
{
    public function view(\App\Models\User $user, \App\Models\TenantModel $model): bool
    {
        if (!parent::view($user, $model)) return false;
        return !$user->hasRole('resident') || (int) $model->resident?->user_id === (int) $user->id;
    }
}
