<?php

namespace App\Channels;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

final class SmsChannel
{
    public function send(object $notifiable, Notification $notification): void
    {
        $phone = $notifiable->routeNotificationFor('sms', $notification) ?? $notifiable->phone ?? null;
        if (!$phone) return;
        $message = $notification->toSms($notifiable);
        if (config('safestay.sms.driver') === 'log' || !config('safestay.sms.url')) {
            Log::info('SafeStay SMS (development)', ['to' => $phone, 'message' => $message]);
            return;
        }
        $response = Http::withToken((string) config('safestay.sms.token'))->post((string) config('safestay.sms.url'), ['to' => $phone, 'message' => $message]);
        if ($response->failed()) throw new RuntimeException('SMS provider rejected the notification.');
    }
}
