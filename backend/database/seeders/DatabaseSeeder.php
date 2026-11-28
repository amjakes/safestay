<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [];
        foreach (['tenants', 'users', 'blocks', 'rooms', 'beds', 'residents', 'allocations', 'visitors', 'maintenance', 'incidents', 'payments', 'reports'] as $module) {
            foreach (['view', 'create', 'update', 'delete'] as $action) {
                $permission = Permission::updateOrCreate(['slug' => $module.'.'.$action], ['name' => ucfirst($action).' '.str_replace('_', ' ', $module), 'module' => $module]);
                $permissions[$module.'.'.$action] = $permission;
            }
        }
        $roles = [];
        foreach (['platform_owner' => 'Platform Owner', 'tenant_admin' => 'Tenant Admin', 'manager' => 'Manager', 'receptionist' => 'Receptionist', 'security_officer' => 'Security Officer', 'resident' => 'Resident'] as $slug => $name) {
            $roles[$slug] = Role::updateOrCreate(['slug' => $slug], ['name' => $name, 'is_system' => true]);
        }
        $all = collect($permissions)->pluck('id');
        $roles['platform_owner']->permissions()->sync($all);
        $roles['tenant_admin']->permissions()->sync($all->reject(fn ($id) => $id === $permissions['tenants.create']->id)->values());
        $roles['manager']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => !str_ends_with($key, '.delete') && !str_starts_with($key, 'tenants.'))->pluck('id'));
        $roles['receptionist']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, ['residents.view', 'residents.create', 'visitors.view', 'visitors.create', 'beds.view', 'rooms.view', 'blocks.view', 'maintenance.view', 'maintenance.create'], true))->pluck('id'));
        $roles['security_officer']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, ['visitors.view', 'visitors.create', 'visitors.update', 'incidents.view', 'incidents.create', 'incidents.update', 'residents.view'], true))->pluck('id'));
        $roles['resident']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, ['residents.view', 'maintenance.view', 'maintenance.create', 'payments.view', 'invoices.view'], true))->pluck('id'));

        $plan = SubscriptionPlan::updateOrCreate(['slug' => 'starter'], ['name' => 'Starter', 'max_users' => 25, 'max_beds' => 250, 'monthly_price' => 0, 'features' => ['accommodation', 'residents', 'visitors', 'maintenance', 'incidents', 'payments', 'reports'], 'is_active' => true]);
        if ($password = config('safestay.platform_owner.password')) {
            User::updateOrCreate(['tenant_id' => null, 'email' => config('safestay.platform_owner.email')], ['role_id' => $roles['platform_owner']->id, 'name' => config('safestay.platform_owner.name'), 'password' => Hash::make($password), 'status' => 'active', 'email_verified_at' => now()]);
        }
        $tenant = Tenant::updateOrCreate(['slug' => env('DEMO_TENANT_SLUG', 'daystar-hostels')], ['name' => env('DEMO_TENANT_NAME', 'Daystar Hostels'), 'plan_id' => $plan->id, 'status' => 'active', 'timezone' => 'Africa/Nairobi', 'currency' => 'KES']);
        if ($password = env('DEMO_TENANT_ADMIN_PASSWORD')) {
            app(TenantContext::class)->run($tenant, fn () => User::updateOrCreate(['tenant_id' => $tenant->id, 'email' => env('DEMO_TENANT_ADMIN_EMAIL', 'admin@daystar.test')], ['role_id' => $roles['tenant_admin']->id, 'name' => 'Daystar Administrator', 'password' => Hash::make($password), 'status' => 'active', 'email_verified_at' => now()]));
        }
    }
}
