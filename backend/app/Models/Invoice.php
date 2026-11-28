<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends TenantModel
{
    protected $fillable = ['resident_id', 'invoice_number', 'issued_at', 'due_at', 'subtotal', 'tax', 'total', 'balance', 'currency', 'status', 'line_items'];

    protected function casts(): array
    {
        return ['issued_at' => 'date', 'due_at' => 'date', 'subtotal' => 'decimal:2', 'tax' => 'decimal:2', 'total' => 'decimal:2', 'balance' => 'decimal:2', 'line_items' => 'array'];
    }

    public function resident(): BelongsTo
    {
        return $this->belongsTo(Resident::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
