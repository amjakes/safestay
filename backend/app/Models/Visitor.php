<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Visitor extends TenantModel
{
    protected $fillable = ['resident_id', 'registered_by', 'name', 'phone', 'identification_type', 'identification_reference', 'purpose', 'status'];

    public function resident(): BelongsTo
    {
        return $this->belongsTo(Resident::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(VisitorLog::class);
    }
}
