<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentUpdate extends TenantModel
{
    protected $fillable = ['incident_id', 'user_id', 'from_status', 'to_status', 'security_note', 'resolution_note'];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
