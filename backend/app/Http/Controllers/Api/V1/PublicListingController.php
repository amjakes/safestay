<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PublicListingController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function index(Request $request): JsonResponse
    {
        $query = AccommodationListing::query()->where('status', 'published')->withListingData();
        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->toString().'%';
            $query->where(fn ($builder) => $builder->where('title', 'like', $search)->orWhere('location', 'like', $search)->orWhere('description', 'like', $search));
        }
        $sort = in_array($request->query('sort'), ['title', 'monthly_rent', 'created_at', 'updated_at'], true)
            ? $request->query('sort')
            : 'updated_at';
        $direction = $request->has('direction')
            ? ($request->query('direction') === 'asc' ? 'asc' : 'desc')
            : ($sort === 'updated_at' ? 'desc' : 'asc');
        $data = $query->orderBy($sort, $direction)->get()->map(fn (AccommodationListing $listing): array => $this->listings->present($listing));

        return ApiResponse::success($data->values());
    }

    public function show(int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->where('status', 'published')->withListingData()->findOrFail($listing);

        return ApiResponse::success($this->listings->present($item, true));
    }
}
