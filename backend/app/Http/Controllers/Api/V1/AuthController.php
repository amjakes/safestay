<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuthChallenge;
use App\Models\Tenant;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'], 'password' => ['required', 'string'],
            'tenant_slug' => ['nullable', 'string', 'exists:tenants,slug'], 'device_name' => ['nullable', 'string', 'max:100'],
        ]);
        $tenant = isset($data['tenant_slug']) ? Tenant::where('slug', $data['tenant_slug'])->where('status', 'active')->first() : null;
        abort_if(isset($data['tenant_slug']) && !$tenant, 422, 'Tenant is not active.');
        $user = User::with('role')->where('email', Str::lower($data['email']))
            ->where('tenant_id', $tenant?->id)->where('status', 'active')->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['The supplied credentials are invalid.']]);
        }
        $user->forceFill(['last_login_at' => now()])->save();
        return ApiResponse::success(['user' => $user, 'token' => $user->createToken($data['device_name'] ?? 'api')->plainTextToken]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();
        return ApiResponse::success(null, 'Logged out.');
    }

    public function me(Request $request): JsonResponse
    {
        abort_unless($request->user()->status === 'active', 403, 'This account is inactive.');
        return ApiResponse::success($request->user()->load(['role.permissions', 'tenant']));
    }

    public function requestChallenge(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'tenant_slug' => ['nullable', 'exists:tenants,slug'], 'purpose' => ['required', 'in:otp,magic_link']]);
        $tenant = isset($data['tenant_slug']) ? Tenant::where('slug', $data['tenant_slug'])->where('status', 'active')->first() : null;
        abort_if(isset($data['tenant_slug']) && !$tenant, 422, 'Tenant is not active.');
        $user = User::where('tenant_id', $tenant?->id)->where('email', Str::lower($data['email']))->where('status', 'active')->first();
        // Always return the same response to avoid exposing account existence.
        if ($user) {
            $plain = $data['purpose'] === 'otp' ? (string) random_int(100000, 999999) : Str::random(48);
            AuthChallenge::where('user_id', $user->id)->where('purpose', $data['purpose'])->whereNull('consumed_at')->update(['consumed_at' => now()]);
            AuthChallenge::create(['tenant_id' => $tenant?->id, 'user_id' => $user->id, 'email' => $user->email, 'purpose' => $data['purpose'], 'token_hash' => hash('sha256', $plain), 'expires_at' => now()->addMinutes((int) config($data['purpose'] === 'otp' ? 'safestay.otp_minutes' : 'safestay.magic_link_minutes', 10))]);
            if ($data['purpose'] === 'magic_link') {
                $url = URL::temporarySignedRoute('api.v1.auth.magic.consume', now()->addMinutes((int) config('safestay.magic_link_minutes', 15)), ['challenge' => hash('sha256', $plain), 'email' => $user->email]);
                $user->notify(new \App\Notifications\AuthChallengeNotification('Sign in to SafeStay', $url));
            } else {
                $user->notify(new \App\Notifications\AuthChallengeNotification('Your SafeStay sign-in code', $plain));
            }
        }
        return ApiResponse::success(null, 'If the account exists, a sign-in message has been sent.');
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'tenant_slug' => ['nullable', 'exists:tenants,slug'], 'code' => ['required', 'digits:6']]);
        $tenant = isset($data['tenant_slug']) ? Tenant::where('slug', $data['tenant_slug'])->first() : null;
        return $this->consumeChallenge(Str::lower($data['email']), $data['code'], 'otp', $tenant?->id);
    }

    public function consumeMagicLink(Request $request): JsonResponse
    {
        abort_unless($request->hasValidSignature(), 403);
        $data = $request->validate(['email' => ['required', 'email'], 'challenge' => ['required', 'string']]);
        $challenge = AuthChallenge::where('email', Str::lower($data['email']))->where('purpose', 'magic_link')->where('token_hash', $data['challenge'])->first();
        return $this->completeChallenge($challenge);
    }

    private function consumeChallenge(string $email, string $plain, string $purpose, ?int $tenantId): JsonResponse
    {
        $challenge = AuthChallenge::where('tenant_id', $tenantId)->where('email', $email)->where('purpose', $purpose)->whereNull('consumed_at')->latest()->first();
        abort_unless($challenge && $challenge->expires_at->isFuture() && $challenge->attempts < 5, 422, 'The sign-in challenge is invalid or expired.');
        $challenge->increment('attempts');
        abort_unless(hash_equals($challenge->token_hash, hash('sha256', $plain)), 422, 'The sign-in challenge is invalid or expired.');
        return $this->completeChallenge($challenge);
    }

    private function completeChallenge(?AuthChallenge $challenge): JsonResponse
    {
        abort_unless($challenge && !$challenge->consumed_at && $challenge->expires_at->isFuture() && $challenge->attempts <= 5, 422, 'The sign-in challenge is invalid or expired.');
        $challenge->update(['consumed_at' => now()]);
        $user = User::with('role')->whereKey($challenge->user_id)->where('status', 'active')->firstOrFail();
        return ApiResponse::success(['user' => $user, 'token' => $user->createToken('passwordless-api')->plainTextToken]);
    }
}
