<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Models\ListingImage;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use App\Support\Tenancy\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ListingImageController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function upload(Request $request, int $listing): JsonResponse
    {
        $item = $this->editable($request, $listing);
        $data = $request->validate([
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'images' => ['nullable', 'array', 'max:20'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);
        $tenantId = app(TenantContext::class)->id();

        if ($request->hasFile('cover')) {
            $old = $item->cover_image;
            $path = $request->file('cover')->store('listings/'.$tenantId.'/'.$item->id.'/cover', 'public');
            $item->update(['cover_image' => $path]);
            $this->deleteStoredFile($old);
        }

        $nextSortOrder = (int) ($item->images()->max('sort_order') ?? -1) + 1;
        foreach ($request->file('images', []) as $index => $file) {
            $path = $file->store('listings/'.$tenantId.'/'.$item->id.'/gallery', 'public');
            $item->images()->create(['image_path' => $path, 'sort_order' => $nextSortOrder + $index]);
            if (!$item->cover_image) $item->update(['cover_image' => $path]);
        }

        app(\App\Services\AuditLogger::class)->record('accommodation_listing.images_updated', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing images uploaded.');
    }

    public function destroy(Request $request, int $listing, int $image): JsonResponse
    {
        $item = $this->editable($request, $listing);
        $record = $item->images()->findOrFail($image);
        $this->deleteStoredFile($record->image_path);
        $record->delete();

        if ($item->cover_image === $record->image_path) {
            $item->update(['cover_image' => $item->images()->value('image_path')]);
        }
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.image_deleted', $item, ['image_id' => $image], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing image deleted.');
    }

    public function cover(int $listing): StreamedResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        abort_unless($item->cover_image && Str::startsWith($item->cover_image, 'listings/'), 404);
        abort_unless(Storage::disk('public')->exists($item->cover_image), 404);

        return Storage::disk('public')->response($item->cover_image);
    }

    public function image(int $listing, int $image): StreamedResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        $record = $item->images()->findOrFail($image);
        abort_unless(Str::startsWith($record->image_path, 'listings/'), 404);
        abort_unless(Storage::disk('public')->exists($record->image_path), 404);

        return Storage::disk('public')->response($record->image_path);
    }

    /** Landlords may only change photos of their own listings. */
    private function editable(Request $request, int $listing): AccommodationListing
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        if ($request->user()?->hasRole('landlord')) {
            abort_unless($item->owner_id === $request->user()->id, 404);
        }

        return $item;
    }

    private function deleteStoredFile(?string $path): void
    {
        if ($path && Str::startsWith($path, 'listings/')) Storage::disk('public')->delete($path);
    }
}
