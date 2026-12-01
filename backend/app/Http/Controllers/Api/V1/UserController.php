<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\AuthChallenge;
use App\Models\Tenant;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

final class UserController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        return app(InvitationController::class)->store($request);
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', User::class);
        $query = User::where('tenant_id', $request->user()->tenant_id)->with('role');
        if ($request->filled('search')) $query->where(fn ($q) => $q->where('name', 'like', '%'.$request->string('search').'%')->orWhere('email', 'like', '%'.$request->string('search').'%'));
        if ($request->filled('status')) $query->where('status', $request->string('status'));
        return ApiResponse::success($query->orderBy('name')->paginate(min(max((int) $request->input('per_page', 15), 1), 100)));
    }

    public function show(Request $request, int $user): JsonResponse
    {
        $target = User::where('tenant_id', $request->user()->tenant_id)->with('role')->findOrFail($user);
        $this->authorize('view', $target);
        return ApiResponse::success($target);
    }

    public function update(Request $request, int $user): JsonResponse
    {
        $target = User::where('tenant_id', $request->user()->tenant_id)->findOrFail($user);
        $this->authorize('update', $target);
        $data = $request->validate(['name' => ['sometimes', 'string', 'max:160'], 'phone' => ['sometimes', 'nullable', 'string', 'max:32'], 'role' => ['sometimes', 'string', 'exists:roles,slug'], 'status' => ['sometimes', 'in:active,inactive']]);
        if (isset($data['role'])) {
            abort_unless(in_array($data['role'], ['admin', 'manager', 'receptionist', 'security', 'resident'], true), 422, 'Invalid tenant role.');
            $target->role_id = Role::where('slug', $data['role'])->value('id');
        }
        unset($data['role']);
        $target->update($data);
        app(\App\Services\AuditLogger::class)->record('user.updated', $target, ['fields' => array_keys($data)], $request);
        return ApiResponse::success($target->fresh('role'));
    }

    public function resetCredentials(Request $request, int $user): JsonResponse
    {
        $target = User::where('tenant_id', $request->user()->tenant_id)->findOrFail($user);
        $this->authorize('update', $target);
        $plain = Str::random(64);
        AuthChallenge::where('user_id', $target->id)->where('purpose', 'password_reset')->whereNull('consumed_at')->update(['consumed_at' => now()]);
        AuthChallenge::create(['tenant_id' => $target->tenant_id, 'user_id' => $target->id, 'email' => $target->email, 'purpose' => 'password_reset', 'token_hash' => hash('sha256', $plain), 'expires_at' => now()->addMinutes(30)]);
        Notification::route('mail', $target->email)->notify(new \App\Notifications\AuthChallengeNotification('Reset your SafeStay credentials', 'Use this one-time reset token within 30 minutes: '.$plain));
        app(\App\Services\AuditLogger::class)->record('user.credentials_reset_requested', $target, [], $request);
        return ApiResponse::success(null, 'A credential reset message has been sent.');
    }

    public function destroy(Request $request, int $user): JsonResponse
    {
        $target = User::where('tenant_id', $request->user()->tenant_id)->findOrFail($user);
        $this->authorize('delete', $target);
        $target->tokens()->delete();
        $target->update(['status' => 'inactive']);
        app(\App\Services\AuditLogger::class)->record('user.deactivated', $target, [], $request);
        return ApiResponse::success(null, 'User deactivated and active tokens revoked.');
    }

    public function completeReset(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'tenant_slug' => ['required', 'exists:tenants,slug'], 'token' => ['required', 'string'], 'password' => ['required', 'string', 'min:12', 'confirmed']]);
        $tenantId = Tenant::where('slug', $data['tenant_slug'])->where('status', 'active')->value('id');
        abort_unless($tenantId, 403, 'Tenant is not active.');
        $challenge = AuthChallenge::where('tenant_id', $tenantId)->where('email', Str::lower($data['email']))->where('purpose', 'password_reset')->where('token_hash', hash('sha256', $data['token']))->first();
        abort_unless($challenge && !$challenge->consumed_at && $challenge->expires_at->isFuture(), 422, 'Reset token is invalid or expired.');
        $challenge->update(['consumed_at' => now()]);
        $target = User::where('tenant_id', $tenantId)->findOrFail($challenge->user_id);
        $target->update(['password' => Hash::make($data['password'])]);
        $target->tokens()->delete();
        app(\App\Services\AuditLogger::class)->record('user.credentials_reset', $target, ['requested_by' => $challenge->user_id]);
        return ApiResponse::success(null, 'Credentials updated. Sign in with the new password.');
    }
}
