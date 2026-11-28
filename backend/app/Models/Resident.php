<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Resident extends TenantModel
{
    use HasFactory;

    protected $fillable = ['user_id', 'resident_number', 'first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'gender', 'status', 'joined_at', 'metadata'];

    protected function casts(): array
    {
        return ['date_of_birth' => 'date', 'joined_at' => 'date', 'metadata' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function emergencyContacts(): HasMany
    {
        return $this->hasMany(EmergencyContact::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ResidentDocument::class);
    }

    public function allocations(): HasMany
    {
        return $this->hasMany(RoomAllocation::class);
    }
}
