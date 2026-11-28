<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Receipt extends TenantModel
{
    protected $fillable = ['payment_id', 'receipt_number', 'issued_at', 'snapshot'];

    protected function casts(): array
    {
        return ['issued_at' => 'datetime', 'snapshot' => 'array'];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
