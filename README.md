# SafeStay

Student accommodation platform for Daystar University, Athi River Campus (ACS 355, Group 5).
Students find verified private hostels and rentals, compare them and request viewings online.
Landlords list their places, and an admin checks every listing before students can see it.

## What is in it

| Area | Pages |
| --- | --- |
| Public | Home, Find Accommodation (search, budget, room type, facilities, sort), Map, Property details, About & Contact |
| Accounts | Log in, Sign up as student or landlord, Forgot password (emailed 6-digit code) |
| Student dashboard | Saved places, viewing requests (track, cancel), profile |
| Landlord dashboard | Add and edit listings, photos, free rooms counter, answer viewing requests, profile |
| Admin (`/admin`) | Listing reviews (approve or send back), viewing requests, messages, plus residence management |
| App (PWA) | Installable from the browser, works on weak data, mobile tab bar |

How a listing goes live: landlord adds it → it waits as **pending** → admin approves → it shows to students with a **Verified** badge. Editing a live listing sends it back for review. Changing only the free-rooms count does not.

## Run it locally

Needs Node 20+, PHP **8.4** (Laravel 12 does not run on PHP 8.6 yet), Composer and MySQL.

```bash
# API
cd backend
cp .env.example .env        # set DB_DATABASE=safestay and your MySQL user
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve           # http://127.0.0.1:8000

# Web, in a second terminal from the project root
npm install
npm run dev                 # http://localhost:5173
```

Set `VITE_API_URL` if the API is not at `http://127.0.0.1:8000/api/v1`.

### Demo accounts (seeded, local only)

| Role | Email | Password |
| --- | --- | --- |
| Student | student@daystar.test | SafeStayDemo!2026 |
| Landlord | landlord@daystar.test | SafeStayDemo!2026 |
| Admin | admin@daystar.test | DaystarDemo!2026 (sign in at `/admin/login`) |

Change these before any real deployment. Locally, the forgot-password code is written to `backend/storage/logs/laravel.log` because mail uses the `log` driver.

## Stack

React 19, TypeScript, Vite, React Router, Leaflet / OpenStreetMap · Laravel 12, Sanctum, MySQL.

See [ARCHITECTURE.md](ARCHITECTURE.md) and [backend/API.md](backend/API.md).

## Repository

[github.com/amjakes/safestay](https://github.com/amjakes/safestay)
