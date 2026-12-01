<?php

return [
    'tenant_slug' => env('DEMO_TENANT_SLUG', 'daystar-residence'),
    'otp_minutes' => (int) env('OTP_EXPIRATION_MINUTES', 10),
    'magic_link_minutes' => (int) env('MAGIC_LINK_EXPIRATION_MINUTES', 15),
    'invitation_days' => (int) env('INVITATION_EXPIRATION_DAYS', 7),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
    'sms' => ['driver' => env('SMS_DRIVER', 'log'), 'url' => env('SMS_API_URL'), 'token' => env('SMS_API_TOKEN')],
];
