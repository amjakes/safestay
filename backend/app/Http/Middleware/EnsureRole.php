<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        abort_unless($request->user()?->status === 'active' && $request->user()?->hasRole(...$roles), 403, 'Your role cannot perform this action.');

        return $next($request);
    }
}
