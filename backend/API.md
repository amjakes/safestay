# SafeStay API v1

Base URL: `/api/v1`. All successful responses use `{ "success": true, "message": "...", "data": ... }`; validation errors use Laravel's JSON 422 response. List endpoints return Laravel pagination metadata and links inside `data`.

## Authentication and invitations

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Email/password; tenant user supplies `tenant_slug`, optional `device_name` |
| POST | `/auth/challenges` | Request `otp` or `magic_link`; message delivery avoids account enumeration |
| POST | `/auth/otp/verify` | Verify email, optional tenant slug, and six digit code |
| GET | `/auth/magic/consume` | Signed, expiring email link; returns Sanctum bearer token |
| POST | `/auth/password-reset` | Complete an admin-issued reset token; replaces password and revokes current tokens |
| GET | `/invitations/{token}` | Preview a valid invitation before activation |
| POST | `/invitations/accept` | Accept token and set password plus confirmation |
| POST | `/auth/logout` | Revoke current Sanctum token |
| GET | `/auth/me` | Current user, role/permissions, and tenant |
| POST | `/invitations` | Tenant admin/manager invite a tenant user; returns one-time token |
| GET/PATCH | `/users` and `/users/{id}` | Browse and update same-tenant user role/status/contact details |
| POST | `/users/{id}/reset-credentials` | Send a one-time password reset token to that user |

Use `Authorization: Bearer <token>`. There is deliberately no public account-registration route. Platform owners create a tenant and receive its initial admin invitation token as part of the tenant-creation response.

## Platform administration

Platform Owner only:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/tenants` | Search and paginated tenant listing (`search`, `sort`, `direction`, `per_page`) |
| POST | `/tenants` | Create tenant and initial admin invitation |
| GET | `/tenants/{tenant}` | Tenant details and plan |
| PUT/PATCH | `/tenants/{tenant}` | Update name, plan, timezone, currency, settings |
| PATCH | `/tenants/{tenant}/status` | Set `active` or `suspended` |

## Tenant operations

All tenant operations require Sanctum plus an active tenant context. The tenant comes from the token's user membership.

| Resource | Endpoints | Capabilities |
|---|---|---|
| Blocks | `/blocks` | CRUD |
| Rooms | `/rooms` | CRUD |
| Beds | `/beds` | CRUD |
| Residents | `/residents` | CRUD |
| Resident records | `/emergency-contacts` and `/residents/{id}/documents` | Emergency contact CRUD; secure private file upload/download/delete (PDF/JPEG/PNG, max 10 MB) |
| Allocations | `/allocations` | List/create; creation locks and occupies an available bed; `/{id}/vacate` releases it and `/{id}/transfer` moves the resident |
| Visitors | `/visitors` | CRUD; check-in/out endpoints append visitor logs |
| Maintenance | `/maintenance-requests` | CRUD; `/{id}/updates` changes state and keeps update history |
| Incidents | `/incidents` | CRUD; `/{id}/updates` stores security/resolution history |
| Invoices | `/invoices` | CRUD |
| Payments | `/payments` | Record supported method, update invoice balance, issue receipt |
| Dashboard | `/dashboard` | Beds, residents, revenue, open requests, recent incidents |
| Reports | `/reports/{occupancy\|revenue\|maintenance\|residents\|visitors\|incidents}` | Tenant scoped report aggregates |
| Notifications | `/notifications`, `/notifications/{id}/read` | Tenant in-app inbox and read state |

Platform Owner also has `/platform/dashboard` and CRUD operations for subscription plans at `/plans`.

For list endpoints, use `search`, exact-match column filters, `sort`, `direction=asc|desc`, and `per_page` (capped at 100). Sort columns are checked against the table schema. Invalid resource paths return 404.

## Roles and authorization

Seeded role slugs: `platform_owner`, `tenant_admin`, `manager`, `receptionist`, `security_officer`, and `resident`. Policies enforce tenant membership and role-sensitive writes. `role` and `permission` middleware aliases are available for route-level use. Cross-tenant rows are hidden by the tenant global scope and policies.

## Notifications and auditing

Mail uses Laravel's configured mail transport. SMS uses `SMS_DRIVER=log` for local demonstration or posts `{ "to": ..., "message": ... }` to `SMS_API_URL` with bearer token `SMS_API_TOKEN`. Tenant database notifications persist tenant_id. Auditable actions write audit and activity records, including payments, visitor movement, allocations, incidents, and tenant state changes.
