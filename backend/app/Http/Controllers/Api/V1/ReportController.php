<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\MaintenanceRequest;
use App\Models\Payment;
use App\Models\Resident;
use App\Models\Visitor;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

final class ReportController extends Controller
{
    public function show(string $report): JsonResponse
    {
        $result = match ($report) {
            'occupancy' => ['beds' => Bed::select('status', DB::raw('count(*) as count'))->groupBy('status')->get()],
            'revenue' => ['total' => (float) Payment::where('status', 'completed')->sum('amount'), 'by_method' => Payment::where('status', 'completed')->select('method', DB::raw('sum(amount) as amount'))->groupBy('method')->get()],
            'maintenance' => ['by_status' => MaintenanceRequest::select('status', DB::raw('count(*) as count'))->groupBy('status')->get(), 'by_priority' => MaintenanceRequest::select('priority', DB::raw('count(*) as count'))->groupBy('priority')->get()],
            'residents' => ['by_status' => Resident::select('status', DB::raw('count(*) as count'))->groupBy('status')->get()],
            'visitors' => ['by_status' => Visitor::select('status', DB::raw('count(*) as count'))->groupBy('status')->get()],
            'incidents' => ['by_severity' => Incident::select('severity', DB::raw('count(*) as count'))->groupBy('severity')->get()],
            default => abort(404, 'Report not found.'),
        };
        return ApiResponse::success($result);
    }
}
