<?php

namespace App\Policies;

final class InvoicePolicy extends TenantAccessPolicy
{
    public function delete(\App\Models\User $user, \App\Models\TenantModel $model): bool { return false; }
}
