<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class SetTenantContext
{
    public function __construct(private readonly TenantContext $context) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null || $user->status !== 'active' || $user->tenant_id === null) {
            throw new AccessDeniedHttpException('A tenant membership is required.');
        }

        $tenant = Tenant::query()->find($user->tenant_id);
        if (!$tenant || $tenant->status !== 'active') {
            throw new AccessDeniedHttpException('This tenant is not active.');
        }

        $this->context->set($tenant);

        try {
            return $next($request);
        } finally {
            $this->context->clear();
        }
    }
}
