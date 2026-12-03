<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Enquiry extends TenantModel
{
    protected function casts(): array
    {
        return ['replied_at' => 'datetime'];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(AccommodationListing::class, 'listing_id');
    }
}
