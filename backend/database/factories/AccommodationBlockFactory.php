<?php

namespace Database\Factories;

use App\Models\AccommodationBlock;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\DB;

final class AccommodationBlockFactory extends Factory
{
    protected $model = AccommodationBlock::class;

    public function definition(): array
    {
        $tenantId = app(\App\Support\Tenancy\TenantContext::class)->id();
        return ['tenant_id' => $tenantId, 'name' => fake()->words(2, true), 'code' => strtoupper(fake()->unique()->bothify('BLK-###')), 'address' => fake()->address(), 'description' => fake()->sentence(), 'is_active' => true];
    }
}
