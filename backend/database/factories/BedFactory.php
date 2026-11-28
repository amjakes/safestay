<?php

namespace Database\Factories;

use App\Models\Bed;
use App\Models\Room;
use Illuminate\Database\Eloquent\Factories\Factory;

final class BedFactory extends Factory
{
    protected $model = Bed::class;

    public function definition(): array
    {
        $room = Room::query()->first() ?? Room::factory()->create();
        return ['tenant_id' => app(\App\Support\Tenancy\TenantContext::class)->id(), 'room_id' => $room->id, 'label' => 'Bed '.fake()->unique()->numberBetween(1, 999), 'status' => 'available', 'monthly_rate' => 10000];
    }
}
