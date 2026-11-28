<?php

namespace App\Services;

use App\Models\Tenant;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class TenantResolver
{
    public function resolve(Request $request): Tenant
    {
        $user = $request->user();

        if ($user === null || $user->status !== 'active' || $user->tenant_id === null || $user->hasRole('platform_owner')) {
            throw new AccessDeniedHttpException('A tenant membership is required.');
        }

        $tenant = Tenant::query()->find($user->tenant_id);

        if ($tenant === null || $tenant->status !== 'active') {
            throw new AccessDeniedHttpException('This tenant is not active.');
        }

        return $tenant;
    }
}
