<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ListingAmenity extends Model
{
    protected $fillable = ['listing_id', 'name'];

    public function listing(): BelongsTo
    {
        return $this->belongsTo(AccommodationListing::class, 'listing_id');
    }
}
