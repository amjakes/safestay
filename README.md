# SafeStay

SafeStay is a student accommodation platform developed for Daystar University students. The platform helps students discover, compare, and secure verified housing options near campus while providing landlords and property managers with tools to manage listings efficiently.

## Features

### For Students

- Browse verified accommodation listings
- Search and filter properties by location, price, amenities, and room type
- View detailed property information and photos
- Compare accommodation options
- Save favorite listings
- Submit booking and accommodation inquiries
- Access landlord contact information securely

### For Landlords

- Create and manage property listings
- Upload property images and amenities
- Monitor inquiries from students
- Update availability status
- Manage accommodation details through a dashboard

### For Administrators

- Verify accommodation listings
- Moderate platform content
- Manage users and property records
- Monitor platform activity

## Technology Stack

- React
- Vite
- JavaScript
- HTML5
- CSS3
- ESLint

## Getting Started

### Installation

npm install

### Development

npm run dev

### Build for Production

npm run build

### Preview Production Build

npm run preview

## Project Goal

SafeStay aims to simplify the accommodation search process for Daystar University students by providing a centralized, secure, and reliable platform for finding verified student housing.

## Repository

GitHub: [https://github.com/amjakes/safestay](https://github.com/amjakes/safestay)


# SafeStay architecture

SafeStay is a React/Vite frontend backed by a Laravel 12 REST API and MySQL. The browser contains interface state; tenant-owned records and accommodation data live in the database.

![SafeStay application architecture](docs/safestay-architecture.svg)

## Request flow

```mermaid
flowchart LR
    Browser["React 19 + Vite"] -->|Axios| API["Laravel 12 REST API"]
    API --> Auth["Sanctum authentication"]
    API --> Tenant["Tenant context + global scope"]
    Tenant --> DB[("MySQL")]
    Browser -->|Public listings| API
    Browser -->|Admin operations + token| API
    API -->|Tenant-scoped queries| DB
```

## Frontend

- `src/main.tsx` mounts `src/App.tsx` inside React Router and `AuthProvider`.
- `src/App.tsx` serves the public landing, accommodation search, map, and property routes. Published listings load through `src/api/accommodationApi.ts`.
- `src/admin/` contains the authenticated admin portal, accommodation listing management, and vacancy analytics.
- `src/api/axios.ts` centralizes the API base URL, bearer token, and error handling. `resourcesApi.ts` serves the common tenant resources.
- `src/contexts/AuthContext.tsx` restores the Sanctum session and exposes login/logout state.
- `src/MapPage.css` and the feature CSS files provide the existing page styles; Leaflet renders the public map.

## Backend

- `backend/routes/api.php` defines public listing routes under `/api/public`, admin listing routes under `/api/admin`, and authenticated tenant resources under `/api/v1`.
- Sanctum protects staff routes. Tenant middleware resolves the signed-in user's active tenant; `TenantScope` filters tenant-owned Eloquent models.
- `AccommodationListingController`, `PublicListingController`, and `VacancyReportController` manage listing data and public availability. `AccommodationListingService` formats listings and derives room/bed counts from allocations.
- `ResourceController` handles common CRUD endpoints. `WorkflowController` handles allocations, visitors, maintenance, and incidents.
- `database/migrations/` defines the schema; `DatabaseSeeder` and `AccommodationListingsSeeder` provide repeatable demo data.
- `AppServiceProvider` registers policies, payment strategies, notifications, and the API rate limiter.

## Accommodation data

```mermaid
flowchart TD
    Listing["Accommodation listing"] --> Block["Assigned block"]
    Block --> Rooms["Rooms"]
    Rooms --> Beds["Beds / spaces"]
    Beds --> Allocations["Active allocations"]
    ListingsAPI["Public listings API"] --> Listing
    Admin["Admin listing + inventory pages"] --> Listing
    Admin --> Block
```

Admin changes to title, description, images, amenities, rent, contact details, or map coordinates are stored in MySQL and served by the public API. Vacancy totals use beds and active allocations associated with the assigned block. Uploaded images are stored on Laravel's public disk; externally hosted image URLs remain URLs in listing data.

## Commands

- Frontend: `npm run dev`, `npm run typecheck`, `npm run build`, and `npm run lint`.
- Backend: `composer run dev`, `composer run format`, and `composer run test`.
- Local database setup: `php artisan migrate --seed` from `backend/`.
