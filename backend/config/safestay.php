<?php

return [
    'otp_minutes' => (int) env('OTP_EXPIRATION_MINUTES', 10),
    'magic_link_minutes' => (int) env('MAGIC_LINK_EXPIRATION_MINUTES', 15),
    'invitation_days' => (int) env('INVITATION_EXPIRATION_DAYS', 7),
    'platform_owner' => [
        'name' => env('PLATFORM_OWNER_NAME', 'SafeStay Platform Owner'),
        'email' => env('PLATFORM_OWNER_EMAIL', 'owner@safestay.test'),
        'password' => env('PLATFORM_OWNER_PASSWORD'),
    ],
    'sms' => ['driver' => env('SMS_DRIVER', 'log'), 'url' => env('SMS_API_URL'), 'token' => env('SMS_API_TOKEN')],
];
