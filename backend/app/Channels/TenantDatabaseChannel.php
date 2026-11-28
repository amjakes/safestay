<?php

namespace App\Channels;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;
use RuntimeException;

final class TenantDatabaseChannel
{
    public function send(object $notifiable, Notification $notification): void
    {
        $tenantId = $notifiable->tenant_id ?? null;
        if (!$tenantId) throw new RuntimeException('Database notifications require a tenant-bound recipient.');
        $databaseNotification = $notifiable->notifications()->make();
        $databaseNotification->forceFill([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantId,
            'type' => $notification::class,
            'data' => $notification->toArray($notifiable),
            'read_at' => null,
        ])->save();
    }
}
