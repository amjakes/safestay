<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Models\ViewingRequest;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use App\Support\Tenancy\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Landlords add their own places. Every new or changed listing goes to the
 * admin as "pending" and only appears to students after approval.
 */
final class LandlordController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function index(Request $request): JsonResponse
    {
        $items = AccommodationListing::query()->where('owner_id', $request->user()->id)->withListingData()->latest()->get()
            ->map(fn ($listing) => $this->listings->present($listing))->values();

        return ApiResponse::success($items);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $listing = DB::transaction(function () use ($data, $request): AccommodationListing {
            $listing = AccommodationListing::create($this->attributes($data) + [
                'owner_id' => $request->user()->id,
                'slug' => $this->uniqueSlug($data['title']),
                'status' => 'pending',
            ]);
            $this->syncAmenities($listing, $data['amenities'] ?? []);
            return $listing;
        });

        return ApiResponse::created($this->listings->present($listing->fresh()), 'Listing sent for review.');
    }

    public function update(Request $request, int $listing): JsonResponse
    {
        $item = $this->own($request, $listing);
        $data = $this->validated($request);
        DB::transaction(function () use ($item, $data): void {
            // Changes to price, photos or facts are checked again before going live.
            $item->update($this->attributes($data) + ['status' => 'pending', 'review_note' => null, 'verified_at' => null]);
            $this->syncAmenities($item, $data['amenities'] ?? []);
        });

        return ApiResponse::success($this->listings->present($item->fresh()), 'Changes sent for review.');
    }

    /** Vacancies change often, so a room count update stays live without a new review. */
    public function availability(Request $request, int $listing): JsonResponse
    {
        $item = $this->own($request, $listing);
        $data = $request->validate([
            'rooms_available' => ['required', 'integer', 'min:0', 'max:'.(int) ($item->room_count ?? 0)],
        ]);
        $item->update(['rooms_available' => $data['rooms_available']]);

        return ApiResponse::success($this->listings->present($item->fresh()), 'Availability updated.');
    }

    public function destroy(Request $request, int $listing): JsonResponse
    {
        $item = $this->own($request, $listing);
        foreach ($item->images as $image) {
            if (Str::startsWith($image->image_path, 'listings/')) Storage::disk('public')->delete($image->image_path);
        }
        if ($item->cover_image && Str::startsWith($item->cover_image, 'listings/')) Storage::disk('public')->delete($item->cover_image);
        $item->delete();

        return ApiResponse::success(null, 'Listing deleted.');
    }

    public function viewings(Request $request): JsonResponse
    {
        $ids = AccommodationListing::query()->where('owner_id', $request->user()->id)->pluck('id');
        $items = ViewingRequest::with(['listing:id,title,location', 'student:id,name,email,phone'])
            ->whereIn('listing_id', $ids)->latest()->get();

        return ApiResponse::success($items);
    }

    public function respond(Request $request, int $viewing): JsonResponse
    {
        $item = ViewingRequest::with('listing')->findOrFail($viewing);
        $user = $request->user();
        abort_unless($user->hasRole('admin', 'manager') || $item->listing?->owner_id === $user->id, 404);
        $data = $request->validate([
            'status' => ['required', Rule::in(['confirmed', 'declined'])],
            'response_note' => ['nullable', 'string', 'max:500'],
        ]);
        abort_unless($item->status === 'pending', 422, 'This request has already been answered.');
        $item->update($data + ['responded_at' => now()]);

        return ApiResponse::success($item->load(['listing:id,title,location', 'student:id,name,email,phone']), $data['status'] === 'confirmed' ? 'Viewing confirmed.' : 'Viewing declined.');
    }

    private function own(Request $request, int $listing): AccommodationListing
    {
        return AccommodationListing::query()->where('owner_id', $request->user()->id)->findOrFail($listing);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['required', 'string', 'max:5000'],
            'location' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(['Single Rooms', 'Bedsitter', '1-Bedroom', '2-Bedroom', '3-Bedroom'])],
            'rent_min' => ['required', 'numeric', 'min:0'],
            'rent_max' => ['nullable', 'numeric', 'gte:rent_min'],
            'room_count' => ['required', 'integer', 'min:1', 'max:1000'],
            'rooms_available' => ['required', 'integer', 'min:0', 'lte:room_count'],
            'distance' => ['nullable', 'string', 'max:40'],
            'travel_time' => ['nullable', 'string', 'max:80'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'contact_name' => ['nullable', 'string', 'max:160'],
            'contact_phone' => ['required', 'string', 'max:32'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'amenities' => ['nullable', 'array', 'max:30'],
            'amenities.*' => ['required', 'string', 'max:120'],
        ]);
    }

    private function attributes(array $data): array
    {
        $attributes = collect($data)->except('amenities')->all();
        $attributes['monthly_rent'] = $data['rent_min'];
        if (isset($data['latitude'], $data['longitude'])) {
            $attributes['google_maps_url'] = 'https://www.google.com/maps/search/?api=1&query='.urlencode($data['latitude'].','.$data['longitude']);
        }

        return $attributes;
    }

    private function syncAmenities(AccommodationListing $listing, array $amenities): void
    {
        $listing->amenities()->delete();
        foreach (array_values(array_unique(array_filter(array_map('trim', $amenities)))) as $amenity) {
            $listing->amenities()->create(['name' => $amenity]);
        }
    }

    private function uniqueSlug(string $title): string
    {
        $tenantId = app(TenantContext::class)->id();
        $base = Str::slug($title) ?: 'listing';
        $slug = $base;
        $n = 2;
        while (AccommodationListing::withoutGlobalScopes()->where('tenant_id', $tenantId)->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$n++;
        }

        return $slug;
    }
}
