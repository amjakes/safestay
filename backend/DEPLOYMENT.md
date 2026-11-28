# SafeStay backend deployment

## Requirements

- PHP 8.4+ with `ctype`, `fileinfo`, `json`, `mbstring`, `openssl`, `pdo`, and `pdo_mysql` extensions
- Composer 2
- MySQL 8 compatible database
- A web server/reverse proxy pointed at `backend/public`

## Local demonstration

1. Create a MySQL database named `safestay` and grant an application user access.
2. In `backend/`, copy `.env.example` to `.env`; set database credentials and replace the demo passwords.
3. Run `composer install`.
4. Run `php artisan key:generate`.
5. Run `php artisan migrate --seed`.
6. Run `php artisan serve` and use `http://127.0.0.1:8000/api/v1`.
7. Sign in with the seeded platform owner or Daystar tenant administrator credentials from the configured environment variables. A tenant administrator must include `tenant_slug` when logging in.
8. Run `php artisan test` for the feature suite.

## Production checklist

Set `APP_ENV=production`, `APP_DEBUG=false`, a strong unique `APP_KEY`, correct `APP_URL`, secure MySQL credentials, HTTPS, a production mailer, and a real SMS adapter if needed. Change all example passwords. Keep `.env` outside source control. Run `php artisan config:cache`, `php artisan route:cache`, and `php artisan view:cache`; run migrations with `php artisan migrate --force`. Use a supervised queue worker if notifications/jobs are queued. Schedule backups for MySQL and uploaded documents, and configure Laravel's private storage and retention policy for resident documents. Use least-privilege database credentials and monitor audit logs.

For payment settlement, replace or extend each `PaymentStrategy` with the provider SDK/API, signed webhooks, idempotency keys, and reconciliation procedures. The included demo strategies intentionally do not claim processor settlement.
