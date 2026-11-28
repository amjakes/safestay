<?php

namespace App\Listeners;

use App\Events\DomainActionRecorded;
use App\Models\User;
use App\Notifications\TenantNotification;
use Illuminate\Support\Facades\Log;

final class LogDomainAction
{
    public function handle(DomainActionRecorded $event): void
    {
        Log::info('SafeStay domain event', ['event' => $event->event, 'tenant_id' => $event->tenantId, 'payload' => $event->payload]);
        User::where('tenant_id', $event->tenantId)
            ->whereHas('role', fn ($query) => $query->where('slug', 'tenant_admin'))
            ->get()
            ->each(fn (User $admin) => $admin->notify(new TenantNotification('SafeStay activity', str_replace('.', ' ', $event->event), ['tenant_database'])));
    }
}
