<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ResidentDocument extends TenantModel
{
    protected $fillable = ['resident_id', 'uploaded_by', 'document_type', 'original_name', 'disk', 'path', 'mime_type', 'size_bytes'];

    public function resident(): BelongsTo
    {
        return $this->belongsTo(Resident::class);
    }
}
