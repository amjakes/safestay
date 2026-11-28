<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\MaintenanceRequest;
use App\Models\Payment;
use App\Models\Resident;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class DashboardController extends Controller
{
    public function show(): JsonResponse
    {
        return ApiResponse::success([
            'available_beds' => Bed::where('status', 'available')->count(),
            'occupied_beds' => Bed::where('status', 'occupied')->count(),
            'total_beds' => Bed::count(),
            'total_residents' => Resident::where('status', 'active')->count(),
            'total_revenue' => (float) Payment::where('status', 'completed')->sum('amount'),
            'pending_requests' => MaintenanceRequest::whereNotIn('status', ['resolved', 'closed'])->count(),
            'recent_incidents' => Incident::latest()->limit(10)->get(),
        ]);
    }
}
