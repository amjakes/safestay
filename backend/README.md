# SafeStay API backend

Laravel 12 / PHP 8.4 JSON API for the SafeStay accommodation platform. This is a separate application in `backend/`; it does not replace or change the existing React frontend.

## 1. Architecture

```mermaid
flowchart LR
    Client[React client / API consumers] -->|Bearer token| API[Laravel 12 REST API]
    API --> Auth[Sanctum + invitation/passwordless auth]
    API --> MW[Auth, throttling, tenant context, policies]
    MW --> Services[Domain services / payment strategies]
    Services --> Repos[Tenant-aware Eloquent queries]
    Repos --> DB[(MySQL shared database)]
    Services --> Audit[Audit + activity logs]
    Services --> Events[Domain events / listeners]
    Services --> Mail[Mail + SMS + tenant notifications]
    Owner[Platform Owner] --> API
    TenantAdmin[Tenant Admin / staff / resident] --> API
```

The platform owner is the only account with `tenant_id = null`. Every tenant-owned model uses `BelongsToTenant` and `TenantScope`. `tenant.context` resolves the tenant from the authenticated user membership; request headers and input cannot select a tenant. The global scope returns no rows when a tenant context is absent (fail closed). Writes fill `tenant_id` from the scoped context, except explicit platform-created tenant invitations.

## 2. ERD

```mermaid
erDiagram
    SUBSCRIPTION_PLANS ||--o{ TENANTS : plan
    TENANTS ||--o{ USERS : owns
    ROLES ||--o{ USERS : assigns
    ROLES }o--o{ PERMISSIONS : grants
    TENANTS ||--o{ TENANT_INVITATIONS : issues
    TENANTS ||--o{ ACCOMMODATION_BLOCKS : owns
    ACCOMMODATION_BLOCKS ||--o{ ROOMS : contains
    ROOMS ||--o{ BEDS : contains
    TENANTS ||--o{ RESIDENTS : owns
    RESIDENTS ||--o{ ROOM_ALLOCATIONS : assigned
    BEDS ||--o{ ROOM_ALLOCATIONS : allocated
    RESIDENTS ||--o{ EMERGENCY_CONTACTS : lists
    RESIDENTS ||--o{ RESIDENT_DOCUMENTS : stores
    RESIDENTS ||--o{ VISITORS : receives
    VISITORS ||--o{ VISITOR_LOGS : tracks
    RESIDENTS ||--o{ MAINTENANCE_REQUESTS : reports
    MAINTENANCE_REQUESTS ||--o{ MAINTENANCE_UPDATES : tracks
    RESIDENTS ||--o{ INCIDENTS : relates
    INCIDENTS ||--o{ INCIDENT_UPDATES : tracks
    RESIDENTS ||--o{ INVOICES : billed
    INVOICES ||--o{ PAYMENTS : paid
    PAYMENTS ||--o| RECEIPTS : issues
    TENANTS ||--o{ AUDIT_LOGS : audits
```

## 3. Folder map

```text
backend/
  app/{Channels,Contracts,Events,Http/{Controllers/Api/V1,Middleware,Requests,Resources},Listeners,Models,Notifications,Policies,Providers,Repositories,Services,Support}
  bootstrap/  config/  database/{factories,migrations,seeders}/  public/  routes/  tests/{Feature,Unit}/
  API.md  DEPLOYMENT.md  composer.json  .env.example
```

## 4. Database schema

The migration `database/migrations/2026_01_01_000000_create_safestay_schema.php` creates the complete schema: subscription plans/tenants; roles/permissions; users/invitations/auth challenges/Sanctum tokens; subscriptions; blocks/rooms/beds/allocations; residents/contacts/documents; visitors/logs; maintenance requests/updates; incidents/updates; invoices/payments/receipts; notifications; audit/activity logs; and Laravel cache/session/queue tables. Tenant-owned tables carry `tenant_id` and tenant-oriented indexes/unique keys.

## 5–16. Implementation map

- **Migrations:** `database/migrations/`
- **Models / tenancy trait:** `app/Models/`, `app/Models/Concerns/BelongsToTenant.php`
- **Middleware:** `app/Http/Middleware/`, registered in `bootstrap/app.php`
- **Policies:** `app/Policies/`, registered in `AppServiceProvider`
- **Services and strategies:** `app/Services/`, `app/Services/Payments/`
- **Repository:** `app/Repositories/TenantRepository.php`
- **Controllers:** `app/Http/Controllers/Api/V1/`
- **Resources / requests:** `app/Http/Resources/`, `app/Http/Requests/`
- **Routes:** `routes/api.php` (versioned under `/api/v1`)
- **Seeders / factories:** `database/seeders/`, `database/factories/`
- **Events / listeners / notifications / channels:** corresponding `app/` namespaces

## 17. Tests

Feature tests cover fail-closed tenant scoping, cross-tenant resource denial, and invitation activation. PHPUnit is configured for SQLite in-memory for test isolation. Run `composer test` from this directory after dependencies are installed.

## 18. API documentation

See [API.md](API.md) for authentication, tenant flows, endpoints, filtering, and response envelopes.

## 19. Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md). The API intentionally has no public registration route. Configure an email transport for login challenge delivery and an SMS provider only when one is selected by deployment.

## Current demonstration boundary

Cash, M-Pesa, card, and bank-transfer payment strategies record and reconcile verified/manual payment references, update invoice balances, and issue receipts. No bank, card processor, or M-Pesa network settlement is claimed: real online settlement requires provider credentials and signed callback contracts. SMS uses the configured generic JSON endpoint or the local log driver. Configure real delivery adapters before production use.
