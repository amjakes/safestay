<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAccommodationListingRequest;
use App\Models\AccommodationBlock;
use App\Models\AccommodationListing;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use App\Support\Tenancy\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class AccommodationListingController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function index(Request $request): JsonResponse
    {
        $query = AccommodationListing::query()->withListingData();
        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->toString().'%';
            $query->where(fn ($builder) => $builder->where('title', 'like', $search)->orWhere('location', 'like', $search));
        }
        if ($request->filled('status')) $query->where('status', $request->string('status')->toString());
        $sort = in_array($request->query('sort'), ['title', 'status', 'monthly_rent', 'created_at'], true) ? $request->query('sort') : 'created_at';
        $direction = $request->query('direction') === 'asc' ? 'asc' : 'desc';
        $items = $query->orderBy($sort, $direction)->paginate(min(max((int) $request->query('per_page', 15), 1), 100));
        $items->getCollection()->transform(fn (AccommodationListing $listing): array => $this->listings->present($listing));

        return ApiResponse::success($items);
    }

    public function store(StoreAccommodationListingRequest $request): JsonResponse
    {
        $data = $request->validated();
        $this->validateBlock($data['accommodation_block_id'] ?? null);
        abort_if(($data['status'] ?? 'draft') === 'published' && empty($data['accommodation_block_id']), 422, 'Assign an accommodation block before publishing.');
        $tenantId = app(TenantContext::class)->id();
        $slug = $this->uniqueSlug($data['slug'] ?? $data['title'], $tenantId);
        $listing = DB::transaction(function () use ($data, $tenantId, $slug): AccommodationListing {
            $listing = AccommodationListing::create($this->attributes($data, $slug));
            $this->syncDetails($listing, $data);
            return $listing;
        });
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.created', $listing, [], $request);

        return ApiResponse::created($this->listings->present($listing), 'Accommodation listing created.');
    }

    public function update(StoreAccommodationListingRequest $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        $data = $request->validated();
        $this->validateBlock($data['accommodation_block_id'] ?? $item->accommodation_block_id);
        abort_if(($data['status'] ?? $item->status) === 'published' && empty($data['accommodation_block_id'] ?? $item->accommodation_block_id), 422, 'Assign an accommodation block before publishing.');
        if (array_key_exists('slug', $data) || isset($data['title'])) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?? $data['title'] ?? $item->title, app(TenantContext::class)->id(), $item->id);
        }

        DB::transaction(function () use ($item, $data): void {
            $item->update($this->attributes($data, $data['slug'] ?? $item->slug, $item));
            $this->syncDetails($item, $data);
        });
        $item->refresh();
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.updated', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Accommodation listing updated.');
    }

    public function destroy(Request $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        if ($item->cover_image && Str::startsWith($item->cover_image, 'listings/')) Storage::disk('public')->delete($item->cover_image);
        foreach ($item->images as $image) {
            if (Str::startsWith($image->image_path, 'listings/')) Storage::disk('public')->delete($image->image_path);
        }
        $item->delete();
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.deleted', $item, [], $request);

        return ApiResponse::success(null, 'Accommodation listing deleted.');
    }

    public function publish(Request $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        abort_unless($item->accommodation_block_id !== null || $item->owner_id !== null, 422, 'Assign an accommodation block before publishing.');
        $item->update(['status' => 'published', 'verified_at' => $item->verified_at ?? now(), 'review_note' => null]);
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.published', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing published.');
    }

    public function unpublish(Request $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        $item->update(['status' => 'draft']);
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.unpublished', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing unpublished.');
    }

    private function validateBlock(?int $blockId): void
    {
        if ($blockId === null) return;
        abort_unless(AccommodationBlock::query()->whereKey($blockId)->exists(), 422, 'The selected block does not belong to this residence.');
    }

    private function uniqueSlug(string $value, ?int $tenantId, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'accommodation';
        $slug = $base;
        $suffix = 2;
        while (AccommodationListing::withoutGlobalScopes()->where('tenant_id', $tenantId)->where('slug', $slug)->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$suffix++;
        }
        return $slug;
    }

    private function attributes(array $data, string $slug, ?AccommodationListing $existing = null): array
    {
        $attributes = collect($data)->only([
            'accommodation_block_id', 'title', 'description', 'location', 'cover_image',
            'category', 'monthly_rent', 'rent_min', 'rent_max', 'latitude', 'longitude',
            'contact_name', 'contact_phone', 'contact_email', 'google_maps_url', 'distance', 'travel_time', 'status',
        ])->all() + ['slug' => $slug];
        $coordinatesChanged = $existing === null
            ? isset($data['latitude'], $data['longitude'])
            : ((isset($data['latitude']) && (float) $data['latitude'] !== (float) $existing->latitude)
                || (isset($data['longitude']) && (float) $data['longitude'] !== (float) $existing->longitude));

        if ($coordinatesChanged && isset($data['latitude'], $data['longitude'])) {
            $mapsUrlWasUnchanged = $existing !== null
                && ($data['google_maps_url'] ?? null) === $existing->google_maps_url;
            if (!isset($data['google_maps_url']) || $mapsUrlWasUnchanged) {
                $attributes['google_maps_url'] = 'https://www.google.com/maps/search/?api=1&query='
                    .urlencode($data['latitude'].','.$data['longitude']);
            }
        }

        return $attributes;
    }

    private function syncDetails(AccommodationListing $listing, array $data): void
    {
        if (array_key_exists('gallery', $data)) {
            $listing->images()->delete();
            foreach (array_values(array_unique($data['gallery'] ?? [])) as $index => $image) {
                $listing->images()->create(['image_path' => $image, 'sort_order' => $index]);
            }
        }
        if (array_key_exists('amenities', $data)) {
            $listing->amenities()->delete();
            foreach (array_values(array_unique(array_filter(array_map('trim', $data['amenities'] ?? [])))) as $amenity) {
                $listing->amenities()->create(['name' => $amenity]);
            }
        }
    }
}
