<?php

namespace Database\Factories;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

final class UserFactory extends Factory
{
    protected $model = User::class;

    public function definition(): array
    {
        return ['tenant_id' => null, 'role_id' => Role::where('slug', 'resident')->value('id') ?? Role::query()->value('id'), 'name' => fake()->name(), 'email' => fake()->unique()->safeEmail(), 'password' => Hash::make('Password123!'), 'status' => 'active', 'email_verified_at' => now()];
    }
}
