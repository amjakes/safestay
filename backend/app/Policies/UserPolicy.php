<?php

namespace App\Policies;

use App\Models\User;

final class UserPolicy
{
    public function viewAny(User $user): bool { return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole('admin', 'manager'); }
    public function view(User $user, User $target): bool { return $user->tenant_id === $target->tenant_id && $user->tenant_id !== null; }
    public function create(User $user): bool { return $user->tenant_id !== null && $user->status === 'active' && $user->hasRole('admin', 'manager'); }
    public function update(User $user, User $target): bool { return $this->view($user, $target) && $user->hasRole('admin', 'manager'); }
    public function delete(User $user, User $target): bool { return $this->update($user, $target) && $user->id !== $target->id; }
}
