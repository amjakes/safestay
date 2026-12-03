<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Models\Enquiry;
use App\Models\ViewingRequest;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin side of the proposal: listing review, viewing requests and enquiries. */
final class ReviewController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function approve(Request $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->findOrFail($listing);
        abort_if($item->owner_id === null && $item->accommodation_block_id === null, 422, 'Assign an accommodation block before publishing.');
        $item->update(['status' => 'published', 'verified_at' => now(), 'review_note' => null]);
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.approved', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing approved and published.');
    }

    public function reject(Request $request, int $listing): JsonResponse
    {
        $data = $request->validate(['review_note' => ['required', 'string', 'max:500']]);
        $item = AccommodationListing::query()->findOrFail($listing);
        $item->update(['status' => 'rejected', 'verified_at' => null, 'review_note' => $data['review_note']]);
        app(\App\Services\AuditLogger::class)->record('accommodation_listing.rejected', $item, [], $request);

        return ApiResponse::success($this->listings->present($item), 'Listing sent back to the landlord.');
    }

    public function viewings(): JsonResponse
    {
        return ApiResponse::success(ViewingRequest::with(['listing:id,title,location,owner_id', 'student:id,name,email,phone'])->latest()->limit(200)->get());
    }

    public function enquiries(): JsonResponse
    {
        return ApiResponse::success(Enquiry::with('listing:id,title')->latest()->limit(200)->get());
    }

    public function reply(Request $request, int $enquiry): JsonResponse
    {
        $data = $request->validate(['reply' => ['required', 'string', 'max:5000']]);
        $item = Enquiry::findOrFail($enquiry);
        $item->update(['reply' => $data['reply'], 'status' => 'answered', 'replied_at' => now()]);

        return ApiResponse::success($item, 'Reply saved.');
    }

    /** Public About & Contact form. */
    public function storeEnquiry(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'subject' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'max:5000'],
            'listing_id' => ['nullable', 'integer'],
        ]);
        if (isset($data['listing_id'])) {
            abort_unless(AccommodationListing::query()->where('status', 'published')->whereKey($data['listing_id'])->exists(), 422, 'Unknown listing.');
        }
        Enquiry::create($data + ['user_id' => $request->user('sanctum')?->id, 'status' => 'new']);

        return ApiResponse::created(null, 'Thank you. We will reply by email.');
    }
}
