<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\TenantInvitation;
use App\Models\User;
use App\Support\ApiResponse;
use App\Support\Tenancy\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

final class InvitationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', User::class);
        $data = $request->validate(['name' => ['required', 'string', 'max:160'], 'email' => ['required', 'email'], 'role' => ['required', 'exists:roles,slug']]);
        abort_unless(in_array($data['role'], ['manager', 'receptionist', 'security', 'resident'], true) || ($data['role'] === 'admin' && $request->user()->hasRole('admin')), 403, 'You cannot invite that role.');
        $plain = Str::random(64);
        $invitation = DB::transaction(function () use ($data, $request, $plain): TenantInvitation {
            TenantInvitation::where('email', Str::lower($data['email']))->whereNull('accepted_at')->delete();
            return TenantInvitation::create(['role_id' => Role::where('slug', $data['role'])->value('id'), 'invited_by' => $request->user()->id, 'email' => Str::lower($data['email']), 'name' => $data['name'], 'token_hash' => hash('sha256', $plain), 'expires_at' => now()->addDays(7)]);
        });
        $acceptUrl = rtrim((string) config('safestay.frontend_url'), '/').'/admin/accept-invitation?token='.urlencode($plain);
        \Illuminate\Support\Facades\Notification::route('mail', Str::lower($data['email']))->notify(new \App\Notifications\AuthChallengeNotification('Your SafeStay invitation', 'Accept your Daystar Residence invitation at '.$acceptUrl.' before it expires.'));
        app(\App\Services\AuditLogger::class)->record('user.invited', $invitation, ['email' => $data['email'], 'role' => $data['role']], $request);
        return ApiResponse::created(['invitation' => $invitation, 'token' => $plain]);
    }

    public function preview(string $token): JsonResponse
    {
        $invitation = TenantInvitation::withoutGlobalScopes()->where('token_hash', hash('sha256', $token))->first();
        abort_unless($invitation && !$invitation->accepted_at && $invitation->expires_at->isFuture(), 404, 'Invitation is invalid or expired.');
        $tenant = Tenant::findOrFail($invitation->tenant_id);
        abort_unless($tenant->status === 'active', 403, 'Tenant is suspended.');
        return ApiResponse::success(['name' => $invitation->name, 'email' => $invitation->email, 'tenant' => $tenant->name, 'expires_at' => $invitation->expires_at]);
    }

    public function accept(Request $request, TenantContext $context): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'min:32'], 'password' => ['required', 'string', 'min:12', 'confirmed']]);
        $invitation = TenantInvitation::withoutGlobalScopes()->where('token_hash', hash('sha256', $data['token']))->first();
        abort_unless($invitation && !$invitation->accepted_at && $invitation->expires_at->isFuture(), 422, 'Invitation is invalid or expired.');
        $tenant = Tenant::findOrFail($invitation->tenant_id);
        abort_unless($tenant->status === 'active', 403, 'Tenant is suspended.');
        $user = $context->run($tenant, fn () => DB::transaction(function () use ($invitation, $data): User {
            $user = User::create(['tenant_id' => $invitation->tenant_id, 'role_id' => $invitation->role_id, 'name' => $invitation->name, 'email' => $invitation->email, 'password' => Hash::make($data['password']), 'status' => 'active', 'email_verified_at' => now()]);
            $invitation->update(['accepted_at' => now()]);
            app(\App\Services\AuditLogger::class)->record('invitation.accepted', $user, [], userId: $user->id);
            return $user;
        }));
        return ApiResponse::created(['user' => $user, 'token' => $user->createToken('invitation-acceptance')->plainTextToken], 'Invitation accepted.');
    }
}
