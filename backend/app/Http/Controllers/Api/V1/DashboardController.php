<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\MaintenanceRequest;
use App\Models\Payment;
use App\Models\Resident;
use App\Models\VisitorLog;
use App\Models\Visitor;
use App\Models\AccommodationListing;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class DashboardController extends Controller
{
    public function show(): JsonResponse
    {
        $listingMetrics = app(AccommodationListingService::class)->vacancyMetrics(
            AccommodationListing::query()->withListingData()->get()
        );

        return ApiResponse::success(array_merge([
            'available_beds' => Bed::where('status', 'available')->count(),
            'occupied_beds' => Bed::where('status', 'occupied')->count(),
            'total_beds' => Bed::count(),
            'total_residents' => Resident::where('status', 'active')->count(),
            'total_revenue' => (float) Payment::where('status', 'completed')->sum('amount'),
            'visitors_today' => VisitorLog::where('event', 'check_in')->whereDate('occurred_at', today())->count(),
            'open_incidents' => Incident::whereNotIn('status', ['resolved', 'closed'])->count(),
            'pending_requests' => MaintenanceRequest::whereNotIn('status', ['resolved', 'closed'])->count(),
            'visitors_checked_in' => Visitor::where('status', 'checked_in')->count(),
            'recent_incidents' => Incident::latest()->limit(10)->get(),
        ], $listingMetrics));
    }
}
