<?php

namespace App\Http\Middleware;

use App\Services\TenantResolver;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class SetTenantContext
{
    public function __construct(
        private readonly TenantResolver $resolver,
        private readonly TenantContext $context,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $this->context->set($this->resolver->resolve($request));

        try {
            return $next($request);
        } finally {
            $this->context->clear();
        }
    }
}
