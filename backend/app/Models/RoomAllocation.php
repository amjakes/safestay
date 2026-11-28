<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoomAllocation extends TenantModel
{
    protected $fillable = ['resident_id', 'bed_id', 'allocated_by', 'starts_at', 'ends_at', 'vacated_at', 'status', 'monthly_rate', 'notes'];

    protected function casts(): array
    {
        return ['starts_at' => 'date', 'ends_at' => 'date', 'vacated_at' => 'datetime', 'monthly_rate' => 'decimal:2'];
    }

    public function resident(): BelongsTo
    {
        return $this->belongsTo(Resident::class);
    }

    public function bed(): BelongsTo
    {
        return $this->belongsTo(Bed::class);
    }

    public function allocator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'allocated_by');
    }
}
