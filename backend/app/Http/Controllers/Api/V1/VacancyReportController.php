<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

final class VacancyReportController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function __invoke(Request $request): JsonResponse
    {
        $query = AccommodationListing::query()->withListingData();
        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->toString().'%';
            $query->where(fn ($builder) => $builder->where('title', 'like', $search)->orWhere('location', 'like', $search));
        }
        if ($request->filled('status')) $query->where('status', $request->string('status')->toString());
        $allowedSorts = ['title', 'status', 'created_at', 'total_rooms', 'total_beds', 'occupied_beds', 'available_beds', 'occupancy_rate'];
        $sort = in_array($request->query('sort'), $allowedSorts, true) ? $request->query('sort') : 'title';
        $direction = $request->query('direction') === 'desc' ? 'desc' : 'asc';
        $all = $query->get();
        $rows = $all->map(fn (AccommodationListing $listing): array => $this->listings->present($listing));
        $sorted = $rows->sortBy($sort, SORT_REGULAR, $direction === 'desc')->values();
        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
        $currentPage = LengthAwarePaginator::resolveCurrentPage();
        $page = new LengthAwarePaginator(
            $sorted->forPage($currentPage, $perPage)->values(),
            $sorted->count(),
            $perPage,
            $currentPage,
            ['path' => $request->url(), 'query' => $request->query()],
        );

        return ApiResponse::success([
            'metrics' => $this->listings->vacancyMetrics($all),
            'listings' => $page,
        ]);
    }
}
