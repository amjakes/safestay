<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Bed;
use App\Models\Payment;
use App\Models\Resident;
use App\Models\Tenant;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class PlatformDashboardController extends Controller
{
    public function show(): JsonResponse
    {
        return ApiResponse::success([
            'tenants' => ['total' => Tenant::count(), 'active' => Tenant::where('status', 'active')->count(), 'suspended' => Tenant::where('status', 'suspended')->count()],
            'users' => User::whereNotNull('tenant_id')->count(),
            'beds' => Bed::withoutGlobalScopes()->count(),
            'residents' => Resident::withoutGlobalScopes()->count(),
            'recorded_revenue' => (float) Payment::withoutGlobalScopes()->where('status', 'completed')->sum('amount'),
        ]);
    }
}
