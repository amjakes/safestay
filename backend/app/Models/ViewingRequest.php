<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ViewingRequest extends TenantModel
{
    protected function casts(): array
    {
        return ['preferred_date' => 'date:Y-m-d', 'responded_at' => 'datetime'];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(AccommodationListing::class, 'listing_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
