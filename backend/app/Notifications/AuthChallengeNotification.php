<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

final class AuthChallengeNotification extends Notification
{
    use Queueable;

    public function __construct(private readonly string $subject, private readonly string $content) {}

    public function via(object $notifiable): array { return ['mail', 'sms']; }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage())->subject($this->subject)->line($this->content)->line('This message expires shortly. If you did not request it, you can ignore this email.');
    }

    public function toSms(object $notifiable): string { return $this->subject.': '.$this->content; }
}
