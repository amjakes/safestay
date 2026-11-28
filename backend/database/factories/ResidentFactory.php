<?php

namespace Database\Factories;

use App\Models\Resident;
use Illuminate\Database\Eloquent\Factories\Factory;

final class ResidentFactory extends Factory
{
    protected $model = Resident::class;

    public function definition(): array
    {
        return ['tenant_id' => app(\App\Support\Tenancy\TenantContext::class)->id(), 'resident_number' => strtoupper(fake()->unique()->bothify('RES-#####')), 'first_name' => fake()->firstName(), 'last_name' => fake()->lastName(), 'email' => fake()->unique()->safeEmail(), 'phone' => fake()->phoneNumber(), 'status' => 'active', 'joined_at' => now()->toDateString(), 'metadata' => []];
    }
}
