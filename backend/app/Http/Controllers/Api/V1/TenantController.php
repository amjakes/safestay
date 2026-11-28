<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use App\Models\Tenant;
use App\Models\TenantInvitation;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class TenantController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Tenant::class);
        $query = Tenant::query()->with('plan')->when($request->filled('search'), fn ($q) => $q->where('name', 'like', '%'.$request->string('search').'%'));
        $sort = in_array($request->input('sort', 'name'), ['name', 'slug', 'status', 'created_at'], true) ? $request->input('sort', 'name') : 'name';
        return ApiResponse::success($query->orderBy($sort, $request->input('direction') === 'desc' ? 'desc' : 'asc')->paginate(min(max((int) $request->input('per_page', 15), 1), 100)));
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Tenant::class);
        $data = $request->validate(['name' => ['required', 'string', 'max:160'], 'slug' => ['nullable', 'alpha_dash', 'max:100', 'unique:tenants,slug'], 'plan_id' => ['nullable', 'exists:subscription_plans,id'], 'admin_name' => ['required', 'string', 'max:160'], 'admin_email' => ['required', 'email', 'max:255']]);
        $plain = Str::random(64);
        $tenant = DB::transaction(function () use ($data, $request, $plain): Tenant {
            $tenant = Tenant::create(['name' => $data['name'], 'slug' => $data['slug'] ?? Str::slug($data['name']).'-'.Str::lower(Str::random(5)), 'plan_id' => $data['plan_id'] ?? SubscriptionPlan::where('slug', 'starter')->value('id')]);
            $roleId = \App\Models\Role::where('slug', 'tenant_admin')->value('id');
            TenantInvitation::withoutGlobalScopes()->create(['tenant_id' => $tenant->id, 'role_id' => $roleId, 'invited_by' => $request->user()->id, 'email' => Str::lower($data['admin_email']), 'name' => $data['admin_name'], 'token_hash' => hash('sha256', $plain), 'expires_at' => now()->addDays((int) config('safestay.invitation_days', 7))]);
            app(\App\Services\AuditLogger::class)->record('tenant.created', $tenant, ['admin_email' => $data['admin_email']], $request);
            return $tenant->load('plan');
        });
        \Illuminate\Support\Facades\Notification::route('mail', Str::lower($data['admin_email']))->notify(new \App\Notifications\AuthChallengeNotification('Your SafeStay tenant invitation', 'Invitation token: '.$plain.'. Accept at '.config('app.url').'/api/v1/invitations/'.$plain.' before it expires.'));
        return ApiResponse::created(['tenant' => $tenant, 'invitation_token' => $plain], 'Tenant created. Share the one-time invitation token securely.');
    }

    public function show(Tenant $tenant): JsonResponse
    {
        $this->authorize('view', $tenant);
        return ApiResponse::success($tenant->load('plan'));
    }

    public function update(Request $request, Tenant $tenant): JsonResponse
    {
        $this->authorize('update', $tenant);
        $tenant->update($request->validate(['name' => ['sometimes', 'string', 'max:160'], 'plan_id' => ['sometimes', 'nullable', 'exists:subscription_plans,id'], 'timezone' => ['sometimes', 'timezone'], 'currency' => ['sometimes', 'size:3'], 'settings' => ['sometimes', 'array']]));
        app(\App\Services\AuditLogger::class)->record('tenant.updated', $tenant, [], $request);
        return ApiResponse::success($tenant->fresh('plan'));
    }

    public function setStatus(Request $request, Tenant $tenant): JsonResponse
    {
        $this->authorize('update', $tenant);
        $data = $request->validate(['status' => ['required', 'in:active,suspended']]);
        return ApiResponse::success(app(\App\Services\TenantService::class)->changeStatus($tenant, $data['status'], $request->user()->id));
    }
}
