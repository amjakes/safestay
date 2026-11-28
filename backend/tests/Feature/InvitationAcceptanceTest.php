<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Tenant;
use App\Models\TenantInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class InvitationAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_invitation_activates_user_and_returns_sanctum_token(): void
    {
        $this->seed();
        $tenant = Tenant::factory()->create();
        $adminRole = Role::where('slug', 'tenant_admin')->value('id');
        $inviter = User::create(['tenant_id' => $tenant->id, 'role_id' => $adminRole, 'name' => 'Tenant Admin', 'email' => 'inviter@example.test', 'password' => 'Password123!', 'status' => 'active']);
        $plain = Str::random(64);
        TenantInvitation::withoutGlobalScopes()->create(['tenant_id' => $tenant->id, 'role_id' => Role::where('slug', 'resident')->value('id'), 'invited_by' => $inviter->id, 'email' => 'new-resident@example.test', 'name' => 'New Resident', 'token_hash' => hash('sha256', $plain), 'expires_at' => now()->addDay()]);

        $response = $this->postJson('/api/v1/invitations/accept', ['token' => $plain, 'password' => 'AnotherPassword123!', 'password_confirmation' => 'AnotherPassword123!']);
        $response->assertCreated()->assertJsonPath('success', true)->assertJsonStructure(['data' => ['user' => ['id', 'email'], 'token']]);
        $this->assertDatabaseHas('users', ['tenant_id' => $tenant->id, 'email' => 'new-resident@example.test', 'status' => 'active']);
    }
}
