<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitorLog extends TenantModel
{
    protected $fillable = ['visitor_id', 'recorded_by', 'event', 'occurred_at', 'notes'];

    protected function casts(): array
    {
        return ['occurred_at' => 'datetime'];
    }

    public function visitor(): BelongsTo
    {
        return $this->belongsTo(Visitor::class);
    }
}
