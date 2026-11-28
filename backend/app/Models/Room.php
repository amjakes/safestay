<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends TenantModel
{
    use HasFactory;

    protected $fillable = ['accommodation_block_id', 'number', 'room_type', 'floor', 'notes', 'is_active'];

    protected function casts(): array
    {
        return ['floor' => 'integer', 'is_active' => 'boolean'];
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(AccommodationBlock::class, 'accommodation_block_id');
    }

    public function beds(): HasMany
    {
        return $this->hasMany(Bed::class);
    }
}
