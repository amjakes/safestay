<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SavedListing extends TenantModel
{
    public function listing(): BelongsTo
    {
        return $this->belongsTo(AccommodationListing::class, 'listing_id');
    }
}
