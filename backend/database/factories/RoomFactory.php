<?php

namespace Database\Factories;

use App\Models\AccommodationBlock;
use App\Models\Room;
use Illuminate\Database\Eloquent\Factories\Factory;

final class RoomFactory extends Factory
{
    protected $model = Room::class;

    public function definition(): array
    {
        $block = AccommodationBlock::query()->first() ?? AccommodationBlock::factory()->create();
        return ['tenant_id' => app(\App\Support\Tenancy\TenantContext::class)->id(), 'accommodation_block_id' => $block->id, 'number' => fake()->unique()->bothify('A###'), 'room_type' => 'standard', 'floor' => 1, 'is_active' => true];
    }
}
