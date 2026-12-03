<?php

namespace Database\Seeders;

use App\Models\AccommodationBlock;
use App\Models\AccommodationListing;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\Invoice;
use App\Models\MaintenanceRequest;
use App\Models\Payment;
use App\Models\Resident;
use App\Models\Role;
use App\Models\Room;
use App\Models\RoomAllocation;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Visitor;
use App\Models\VisitorLog;
use App\Services\PaymentService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [];
        foreach (['users', 'blocks', 'rooms', 'beds', 'residents', 'allocations', 'visitors', 'maintenance', 'incidents', 'payments', 'reports'] as $module) {
            foreach (['view', 'create', 'update', 'delete'] as $action) {
                $permission = \App\Models\Permission::updateOrCreate(
                    ['slug' => $module.'.'.$action],
                    ['name' => ucfirst($action).' '.str_replace('_', ' ', $module), 'module' => $module]
                );
                $permissions[$module.'.'.$action] = $permission;
            }
        }

        $roleNames = [
            'admin' => 'Admin',
            'manager' => 'Manager',
            'receptionist' => 'Receptionist',
            'security' => 'Security',
            'resident' => 'Resident',
            'student' => 'Student',
            'landlord' => 'Landlord',
        ];
        $roles = [];
        foreach ($roleNames as $slug => $name) {
            $roles[$slug] = Role::updateOrCreate(['slug' => $slug], ['name' => $name, 'is_system' => true]);
        }

        $roles['admin']->permissions()->sync(collect($permissions)->pluck('id'));
        $roles['manager']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => !str_ends_with($key, '.delete'))->pluck('id'));
        $roles['receptionist']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, [
            'users.view', 'blocks.view', 'rooms.view', 'beds.view', 'residents.view', 'residents.create',
            'visitors.view', 'visitors.create', 'visitors.update', 'maintenance.view', 'maintenance.create',
        ], true))->pluck('id'));
        $roles['security']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, [
            'visitors.view', 'visitors.create', 'visitors.update', 'incidents.view', 'incidents.create',
            'incidents.update', 'residents.view',
        ], true))->pluck('id'));
        $roles['resident']->permissions()->sync(collect($permissions)->filter(fn ($p, $key) => in_array($key, [
            'residents.view', 'maintenance.view', 'maintenance.create', 'payments.view', 'reports.view',
        ], true))->pluck('id'));

        $tenant = Tenant::whereIn('slug', ['daystar-residence', 'daystar-hostels'])->first();
        if ($tenant === null) {
            $tenant = Tenant::create(['name' => 'Daystar Residence', 'slug' => 'daystar-residence', 'status' => 'active', 'timezone' => 'Africa/Nairobi', 'currency' => 'KES']);
        } else {
            $tenant->update(['name' => 'Daystar Residence', 'slug' => 'daystar-residence', 'status' => 'active', 'suspended_at' => null]);
        }

        $this->removeLegacyPlatformRoles($roles['admin']);

        app(TenantContext::class)->run($tenant, function () use ($tenant, $roles): void {
            $password = env('DEMO_TENANT_ADMIN_PASSWORD', 'DaystarDemo!2026');
            $admin = User::updateOrCreate(
                ['tenant_id' => $tenant->id, 'email' => env('DEMO_TENANT_ADMIN_EMAIL', 'admin@daystar.test')],
                ['role_id' => $roles['admin']->id, 'name' => 'Daystar Admin', 'password' => Hash::make($password), 'status' => 'active', 'email_verified_at' => now()]
            );
            $manager = $this->staff($tenant->id, $roles['manager'], 'manager@daystar.test', 'Daystar Manager');
            $receptionist = $this->staff($tenant->id, $roles['receptionist'], 'reception@daystar.test', 'Daystar Reception');
            $security = $this->staff($tenant->id, $roles['security'], 'security@daystar.test', 'Daystar Security');
            $residentUser = $this->staff($tenant->id, $roles['resident'], 'resident@daystar.test', 'Demo Resident');

            $block = AccommodationBlock::firstOrCreate(
                ['code' => 'A'],
                ['name' => 'Block A', 'address' => 'Daystar Residence, Athi River', 'description' => 'Main student residence block', 'is_active' => true]
            );
            $room101 = Room::firstOrCreate(['accommodation_block_id' => $block->id, 'number' => 'A101'], ['room_type' => 'standard', 'floor' => 1, 'is_active' => true]);
            $room102 = Room::firstOrCreate(['accommodation_block_id' => $block->id, 'number' => 'A102'], ['room_type' => 'standard', 'floor' => 1, 'is_active' => true]);
            $bed1 = Bed::firstOrCreate(['room_id' => $room101->id, 'label' => 'Bed 1'], ['status' => 'occupied', 'monthly_rate' => 8500]);
            Bed::firstOrCreate(['room_id' => $room101->id, 'label' => 'Bed 2'], ['status' => 'available', 'monthly_rate' => 8500]);
            Bed::firstOrCreate(['room_id' => $room102->id, 'label' => 'Bed 1'], ['status' => 'available', 'monthly_rate' => 9000]);

            AccommodationListing::firstOrCreate(
                ['slug' => 'daystar-residence-block-a'],
                [
                    'accommodation_block_id' => $block->id,
                    'title' => 'Daystar Residence · Block A',
                    'description' => 'Student accommodation managed at Daystar Residence in Athi River.',
                    'location' => 'Daystar Residence, Athi River',
                    'category' => 'Student accommodation',
                    'monthly_rent' => 8500,
                    'latitude' => -1.4532,
                    'longitude' => 36.9654,
                    'status' => 'published',
                    'verified_at' => now(),
                ]
            );

            $resident = Resident::updateOrCreate(
                ['resident_number' => 'DSR-0001'],
                ['user_id' => $residentUser->id, 'first_name' => 'Demo', 'last_name' => 'Resident', 'email' => $residentUser->email, 'phone' => '+254700000001', 'status' => 'active', 'joined_at' => now()->toDateString()]
            );
            RoomAllocation::firstOrCreate(
                ['resident_id' => $resident->id, 'bed_id' => $bed1->id, 'status' => 'active'],
                ['allocated_by' => $admin->id, 'starts_at' => now()->toDateString(), 'monthly_rate' => 8500]
            );

            $visitor = Visitor::updateOrCreate(
                ['name' => 'Demo Visitor', 'phone' => '+254711000001'],
                ['resident_id' => $resident->id, 'registered_by' => $receptionist->id, 'purpose' => 'Resident visit', 'status' => 'checked_in']
            );
            VisitorLog::firstOrCreate(
                ['visitor_id' => $visitor->id, 'event' => 'check_in'],
                ['recorded_by' => $security->id, 'occurred_at' => now()]
            );

            MaintenanceRequest::updateOrCreate(
                ['title' => 'Replace hallway light - A101'],
                ['resident_id' => $resident->id, 'bed_id' => $bed1->id, 'reported_by' => $residentUser->id, 'assigned_to' => $manager->id, 'description' => 'The hallway light outside room A101 needs replacement.', 'priority' => 'medium', 'status' => 'assigned']
            );
            Incident::updateOrCreate(
                ['reference' => 'INC-DEMO-0001'],
                ['resident_id' => $resident->id, 'reported_by' => $security->id, 'title' => 'Visitor entry recorded', 'description' => 'Demo visitor entry for the residence log.', 'category' => 'visitor', 'severity' => 'low', 'status' => 'reported']
            );

            $invoice = Invoice::updateOrCreate(
                ['invoice_number' => 'INV-DEMO-0001'],
                ['resident_id' => $resident->id, 'issued_at' => now()->startOfMonth()->toDateString(), 'due_at' => now()->addDays(14)->toDateString(), 'subtotal' => 8500, 'tax' => 0, 'total' => 8500, 'balance' => 8500, 'currency' => 'KES', 'status' => 'unpaid', 'line_items' => [['description' => 'Monthly accommodation', 'amount' => 8500]]]
            );
            if (!Payment::where('invoice_id', $invoice->id)->exists()) {
                app(PaymentService::class)->record(['resident_id' => $resident->id, 'invoice_id' => $invoice->id, 'method' => 'cash', 'amount' => 2000, 'currency' => 'KES', 'notes' => 'Demonstration payment'], $admin);
            } else {
                $balance = max(0, (float) $invoice->total - (float) Payment::where('invoice_id', $invoice->id)->where('status', 'completed')->sum('amount'));
                $invoice->update(['balance' => $balance, 'status' => $balance === 0.0 ? 'paid' : 'partial']);
            }
        });

        $this->call(AccommodationListingsSeeder::class);
        $this->call(DemoAccountsSeeder::class);
    }

    private function staff(int $tenantId, Role $role, string $email, string $name): User
    {
        return User::updateOrCreate(
            ['tenant_id' => $tenantId, 'email' => $email],
            ['role_id' => $role->id, 'name' => $name, 'password' => Hash::make('SafeStayDemo!2026'), 'status' => 'active', 'email_verified_at' => now()]
        );
    }

    private function removeLegacyPlatformRoles(Role $adminRole): void
    {
        $legacy = Role::whereIn('slug', ['platform_owner', 'tenant_admin', 'security_officer'])->get();
        foreach ($legacy as $role) {
            if ($role->slug === 'tenant_admin') {
                User::where('role_id', $role->id)->update(['role_id' => $adminRole->id]);
                DB::table('tenant_invitations')->where('role_id', $role->id)->update(['role_id' => $adminRole->id]);
            }
            if ($role->slug === 'security_officer') {
                $securityId = Role::where('slug', 'security')->value('id');
                User::where('role_id', $role->id)->update(['role_id' => $securityId]);
                DB::table('tenant_invitations')->where('role_id', $role->id)->update(['role_id' => $securityId]);
            }
            if ($role->slug === 'platform_owner') {
                $ownerIds = User::where('role_id', $role->id)->pluck('id');
                DB::table('personal_access_tokens')->where('tokenable_type', User::class)->whereIn('tokenable_id', $ownerIds)->delete();
                User::where('role_id', $role->id)->delete();
            }
            DB::table('permission_role')->where('role_id', $role->id)->delete();
            $role->delete();
        }
    }
}
