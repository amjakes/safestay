<?php

namespace Tests\Feature;

use App\Models\AccommodationBlock;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class TenantIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_tenant_scope_only_returns_records_from_active_context(): void
    {
        $this->seed();
        $tenantA = Tenant::factory()->create();
        $tenantB = Tenant::factory()->create();
        $blockA = app(TenantContext::class)->run($tenantA, fn () => AccommodationBlock::create(['name' => 'A block', 'code' => 'A-1']));
        app(TenantContext::class)->run($tenantB, fn () => AccommodationBlock::create(['name' => 'B block', 'code' => 'B-1']));

        $this->assertSame([$blockA->id], app(TenantContext::class)->run($tenantA, fn () => AccommodationBlock::pluck('id')->all()));
        $this->assertSame([], AccommodationBlock::query()->pluck('id')->all());
    }

    public function test_authenticated_tenant_cannot_read_another_tenants_block(): void
    {
        $this->seed();
        $role = Role::where('slug', 'tenant_admin')->firstOrFail();
        $tenantA = Tenant::factory()->create();
        $tenantB = Tenant::factory()->create();
        $user = User::create(['tenant_id' => $tenantA->id, 'role_id' => $role->id, 'name' => 'Admin A', 'email' => 'admin-a@example.test', 'password' => 'Password123!', 'status' => 'active']);
        $blockB = app(TenantContext::class)->run($tenantB, fn () => AccommodationBlock::create(['name' => 'B block', 'code' => 'B-1']));
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/blocks/'.$blockB->id)->assertNotFound();
    }
}
