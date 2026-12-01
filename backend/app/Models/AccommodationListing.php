<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AccommodationListing extends TenantModel
{
    protected $fillable = [
        'accommodation_block_id', 'title', 'slug', 'description', 'location',
        'cover_image', 'category', 'monthly_rent', 'rent_min', 'rent_max', 'latitude', 'longitude',
        'contact_name', 'contact_phone', 'contact_email', 'google_maps_url', 'distance', 'travel_time', 'status',
    ];

    protected function casts(): array
    {
        return ['monthly_rent' => 'decimal:2', 'rent_min' => 'decimal:2', 'rent_max' => 'decimal:2', 'latitude' => 'float', 'longitude' => 'float'];
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(AccommodationBlock::class, 'accommodation_block_id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(ListingImage::class, 'listing_id')->orderBy('sort_order')->orderBy('id');
    }

    public function amenities(): HasMany
    {
        return $this->hasMany(ListingAmenity::class, 'listing_id')->orderBy('name');
    }

    public function scopeWithListingData(Builder $query): Builder
    {
        return $query->with(['images', 'amenities', 'block.rooms.beds.allocations']);
    }
}
