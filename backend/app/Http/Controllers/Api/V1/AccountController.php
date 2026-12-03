<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccommodationListing;
use App\Models\Role;
use App\Models\SavedListing;
use App\Models\Tenant;
use App\Models\User;
use App\Models\ViewingRequest;
use App\Services\AccommodationListingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Student and landlord accounts: sign-up, profile, saved listings and viewing requests. */
final class AccountController extends Controller
{
    public function __construct(private readonly AccommodationListingService $listings) {}

    public function register(Request $request): JsonResponse
    {
        $tenant = $this->publicTenant();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role' => ['required', Rule::in(['student', 'landlord'])],
        ]);
        $email = Str::lower($data['email']);
        if (User::where('tenant_id', $tenant->id)->where('email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => ['An account with this email already exists. Log in instead.']]);
        }

        $user = User::create([
            'tenant_id' => $tenant->id,
            'role_id' => Role::where('slug', $data['role'])->firstOrFail()->id,
            'name' => $data['name'],
            'email' => $email,
            'phone' => $data['phone'] ?? null,
            'password' => $data['password'],
            'status' => 'active',
            'last_login_at' => now(),
        ]);

        return ApiResponse::created(['user' => $user->load('role'), 'token' => $user->createToken('SafeStay web')->plainTextToken], 'Account created.');
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:32'],
            'current_password' => ['nullable', 'string'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);
        if (!empty($data['password'])) {
            // After "Forgot password" the user signs in with an emailed code and
            // sets a new password without knowing the old one, for 15 minutes.
            $token = $user->currentAccessToken();
            $recovering = $token && $token->name === 'passwordless-api' && $token->created_at?->gt(now()->subMinutes(15));
            if (!$recovering && !Hash::check((string) ($data['current_password'] ?? ''), $user->password)) {
                throw ValidationException::withMessages(['current_password' => ['Your current password is not correct.']]);
            }
            $user->password = $data['password'];
        }
        $user->fill(collect($data)->only(['name', 'phone'])->all())->save();

        return ApiResponse::success($user->fresh()->load(['role', 'tenant']), 'Profile saved.');
    }

    public function saved(Request $request): JsonResponse
    {
        $ids = SavedListing::where('user_id', $request->user()->id)->latest()->pluck('listing_id');
        $items = AccommodationListing::query()->where('status', 'published')->whereIn('id', $ids)->withListingData()->get()
            ->sortBy(fn ($listing) => $ids->search($listing->id))
            ->map(fn ($listing) => $this->listings->present($listing))->values();

        return ApiResponse::success($items);
    }

    public function save(Request $request, int $listing): JsonResponse
    {
        $item = AccommodationListing::query()->where('status', 'published')->findOrFail($listing);
        SavedListing::firstOrCreate(['user_id' => $request->user()->id, 'listing_id' => $item->id]);

        return ApiResponse::success(['listing_id' => $item->id], 'Saved.');
    }

    public function unsave(Request $request, int $listing): JsonResponse
    {
        SavedListing::where('user_id', $request->user()->id)->where('listing_id', $listing)->delete();

        return ApiResponse::success(['listing_id' => $listing], 'Removed from saved.');
    }

    public function viewings(Request $request): JsonResponse
    {
        $items = ViewingRequest::with('listing:id,title,location,cover_image,contact_phone,contact_name')
            ->where('student_id', $request->user()->id)->latest()->get();

        return ApiResponse::success($items);
    }

    public function requestViewing(Request $request, int $listing): JsonResponse
    {
        abort_unless($request->user()->hasRole('student'), 403, 'Log in with a student account to request a viewing.');
        $item = AccommodationListing::query()->where('status', 'published')->findOrFail($listing);
        $data = $request->validate([
            'preferred_date' => ['required', 'date', 'after_or_equal:today'],
            'preferred_time' => ['required', Rule::in(['morning', 'afternoon', 'evening'])],
            'phone' => ['nullable', 'string', 'max:32'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);
        $open = ViewingRequest::where('student_id', $request->user()->id)->where('listing_id', $item->id)->where('status', 'pending')->exists();
        abort_if($open, 422, 'You already have a viewing request waiting for this place.');

        $viewing = ViewingRequest::create($data + ['listing_id' => $item->id, 'student_id' => $request->user()->id, 'status' => 'pending']);

        return ApiResponse::created($viewing->load('listing:id,title,location'), 'Viewing requested.');
    }

    public function cancelViewing(Request $request, int $viewing): JsonResponse
    {
        $item = ViewingRequest::where('student_id', $request->user()->id)->findOrFail($viewing);
        abort_unless(in_array($item->status, ['pending', 'confirmed'], true), 422, 'This request can no longer be cancelled.');
        $item->update(['status' => 'cancelled']);

        return ApiResponse::success($item, 'Viewing cancelled.');
    }

    private function publicTenant(): Tenant
    {
        return Tenant::where('slug', config('safestay.tenant_slug', 'daystar-residence'))->where('status', 'active')->firstOrFail();
    }
}
