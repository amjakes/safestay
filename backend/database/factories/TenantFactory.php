<?php

namespace Database\Factories;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

final class TenantFactory extends Factory
{
    protected $model = Tenant::class;

    public function definition(): array
    {
        $name = fake()->company().' Housing';
        return ['name' => $name, 'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)), 'status' => 'active', 'timezone' => 'Africa/Nairobi', 'currency' => 'KES', 'settings' => []];
    }
}
