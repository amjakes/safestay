<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

final class TenantNotification extends Notification
{
    use Queueable;

    public function __construct(private readonly string $title, private readonly string $message, private readonly array $channels = ['mail', 'tenant_database']) {}

    public function via(object $notifiable): array { return $this->channels; }

    public function toMail(object $notifiable): MailMessage { return (new MailMessage())->subject($this->title)->line($this->message); }

    public function toArray(object $notifiable): array { return ['title' => $this->title, 'message' => $this->message]; }

    public function toSms(object $notifiable): string { return $this->title.': '.$this->message; }
}
