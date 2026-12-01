<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class SetPublicTenantContext
{
    public function __construct(private readonly TenantContext $context) {}

    public function handle(Request $request, Closure $next): Response
    {
        $tenant = Tenant::query()
            ->where('slug', config('safestay.tenant_slug', 'daystar-residence'))
            ->where('status', 'active')
            ->first();

        if ($tenant === null) {
            $activeTenants = Tenant::query()->where('status', 'active')->limit(2)->get();
            abort_unless($activeTenants->count() === 1, 404, 'The public residence could not be resolved.');
            $tenant = $activeTenants->firstOrFail();
        }

        $this->context->set($tenant);

        try {
            return $next($request);
        } finally {
            $this->context->clear();
        }
    }
}
