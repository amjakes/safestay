# SafeStay Complete Architecture Wireframe

> Documentation snapshot of the repository as inspected on 2026-11-30. This is analysis only; no application code was changed.

## Scope and interpretation

This map covers every first-party source file under `src/`, `backend/app/`, `backend/routes/`, `backend/database/`, `backend/tests/`, and the first-party runtime/configuration entry points. It also catalogs project manifests, developer docs, framework scaffolding, and public assets. Generated dependencies (`node_modules/`, `backend/vendor/`), build output, runtime storage contents, and `.git/` are excluded: they are generated or third-party and are not project-owned architecture. For each catalogued file, “removable” means “safe to delete without replacement after checking the stated use,” not “could theoretically be redesigned.”

## Executive architecture summary

SafeStay is a React 18 + TypeScript/Vite public accommodation site and staff portal backed by a Laravel 12 JSON API and MySQL. The demo operates with the Daystar Residence tenant, while shared-database tenant isolation remains implemented through request-scoped tenant context and Eloquent global scopes. Public listing/detail APIs are separate from authenticated tenant operations. The front end uses React Router, a shared Axios client, an authentication context, and a single large public application module plus a single large admin portal module. The backend keeps most resource CRUD in a generic controller; listing presentation/vacancy aggregation and payment reconciliation have dedicated services because they contain domain behavior.

```mermaid
flowchart LR
  Browser[Browser / React + Vite]
  Router[React Router]
  Public[PublicHousingSite in App.tsx]
  Admin[AdminPortal]
  Detail[AccommodationDetail]
  Client[Axios API client]
  Auth[AuthContext + Sanctum token]
  API[Laravel API routes]
  Middleware[Sanctum / role / tenant middleware]
  Controllers[Controllers]
  Logic[Listing + payment + audit logic]
  Models[Eloquent models + tenant global scope]
  DB[(MySQL shared database)]
  Browser --> Router
  Router --> Public
  Router --> Admin
  Router --> Detail
  Public --> Client
  Detail --> Client
  Admin --> Client
  Admin --> Auth
  Auth --> Client
  Client --> API --> Middleware --> Controllers
  Controllers --> Logic
  Controllers --> Models
  Logic --> Models --> DB
```

## System overview and dependency map

```mermaid
flowchart TB
  subgraph FE[Frontend: Vite / React]
    HTML[index.html] --> Main[src/main.tsx]
    Main --> App[src/App.tsx]
    App --> Public[PublicHousingSite + map/card UI]
    App --> Admin[admin/AdminPortal.tsx]
    App --> Detail[pages/AccommodationDetail.tsx]
    Admin --> Listings[admin/AccommodationListingsPage.tsx]
    Admin --> Vacancy[admin/VacancyAnalyticsPage.tsx]
    Public --> AccomApi[api/accommodationApi.ts]
    Detail --> AccomApi
    Listings --> AccomApi
    Vacancy --> AccomApi
    Admin --> Resources[api/resourcesApi.ts]
    Admin --> Hooks[hooks/useApi.ts + hooks/useAuth.ts]
    Hooks --> Context[contexts/AuthContext.tsx]
    AccomApi --> Axios[api/axios.ts]
    Resources --> Axios
    Context --> AuthApi[api/authApi.ts]
    AuthApi --> Axios
  end
  subgraph BE[Backend: Laravel]
    Routes[routes/api.php] --> AuthController[Auth / Invitation / User]
    Routes --> ListingControllers[Listing / image / vacancy controllers]
    Routes --> Resource[ResourceController]
    Routes --> Workflow[WorkflowController]
    Routes --> Reporting[Dashboard / Report / Notification / Documents]
    AuthController --> TenantMW[SetTenantContext]
    ListingControllers --> ListingService[AccommodationListingService]
    Resource --> Payment[PaymentService]
    Resource --> Audit[AuditLogger]
    Workflow --> Audit
    ListingControllers --> Audit
    TenantMW --> ContextSvc[TenantContext]
    ContextSvc --> Scope[TenantScope + BelongsToTenant]
    ListingService --> Models[Eloquent Models]
    Payment --> Models
    Audit --> Models
    Models --> MySQL[(MySQL)]
    Provider[AppServiceProvider] -. bindings / gates / listeners .-> Payment
    Provider -.-> Audit
  end
  Axios --> Routes
```

### Main integration seams

| Concern | Frontend owner | API/backend owner | Persisted data |
|---|---|---|---|
| Public listings, search, cards, map | `src/App.tsx`, `src/api/accommodationApi.ts` | `PublicListingController`, `AccommodationListingService` | `accommodation_listings`, `listing_images`, `listing_amenities`, blocks/rooms/beds/allocations |
| Listing CRUD, publish, uploads | `src/admin/AccommodationListingsPage.tsx` | `AccommodationListingController`, `ListingImageController` | Listing/gallery/amenity tables and public storage |
| Vacancy analytics | `src/admin/VacancyAnalyticsPage.tsx` | `VacancyReportController`, `AccommodationListingService` | Inventory + active `room_allocations` |
| Sign-in/session | `AuthContext`, `authApi`, `axios` | `AuthController`, `User`, Sanctum | `users`, `roles`, `personal_access_tokens`, challenges |
| General tenant resources | `AdminPortal`, `resourcesApi` | `ResourceController`, `WorkflowController` | Domain tables below |
| Dashboard/report | `AdminPortal` | `DashboardController`, `ReportController` | Aggregates from tenant domain tables |

## Frontend wireframe

```mermaid
flowchart TD
  main[src/main.tsx\nStrictMode + BrowserRouter] --> app[src/App.tsx]
  app --> routes{Routes}
  routes -->|/admin/*| portal[AdminPortal]
  routes -->|/accommodation/:id| detail[AccommodationDetail]
  routes -->|other paths| site[PublicHousingSite]
  site --> nav[Navbar]
  site --> cards[PropertyCard / BuildingImage]
  site --> leaflet[Leaflet map: MapContainer / markers / popups]
  portal --> login[LoginPage / invitation acceptance]
  portal --> layout[ProtectedAdmin / AdminLayout / Sidebar]
  layout --> generic[Dashboard + generic CRUD modules]
  layout --> listingPage[AccommodationListingsPage]
  layout --> vacancyPage[VacancyAnalyticsPage]
  detail --> useApi[useApi]
  vacancyPage --> useApi
  useApi --> accommodations[accommodationApi]
  site --> accommodations
  listingPage --> accommodations
  generic --> resourceApi[resourcesApi]
  portal --> useAuth[useAuth]
  useAuth --> authContext[AuthContext]
  authContext --> authApi[authApi]
  authApi --> axios[api/axios]
  accommodations --> axios
  resourceApi --> axios
```

Routes are declared in `src/App.tsx`: `/admin/*` enters the staff portal; `/accommodation/:id` displays property detail; all other paths render the public site. The public site’s home/apartments/map/about views are internal state, not separate browser routes. `main.tsx` supplies `BrowserRouter`; `App` supplies the authentication provider. Leaflet/React Leaflet is used for the public accommodation map; public property photo URLs are rendered as card backgrounds and detail gallery images.

## Backend wireframe

```mermaid
flowchart LR
  RouteFile[routes/api.php]
  RouteFile --> PublicRoute[tenant.public + throttle\nPublicListingController / ListingImageController]
  RouteFile --> AdminRoute[auth:sanctum + tenant.context + role:admin,manager\nAccommodationListingController / VacancyReportController]
  RouteFile --> V1Auth[api/v1 auth endpoints\nAuthController / InvitationController / UserController]
  RouteFile --> V1Tenant[api/v1 authenticated tenant endpoints]
  V1Tenant --> Resources[ResourceController\nblocks, rooms, beds, residents, visitors,\nmaintenance, incidents, invoices, payments, allocations, contacts]
  V1Tenant --> Workflows[WorkflowController\ncheck-in/out, transfer/vacate, updates]
  V1Tenant --> Special[Dashboard / Report / Notification / ResidentDocument]
  PublicRoute --> ListingService[AccommodationListingService]
  AdminRoute --> ListingService
  Resources --> PaymentService[PaymentService + PaymentStrategy]
  Resources --> AuditLogger[AuditLogger]
  Workflows --> AuditLogger
  AdminRoute --> AuditLogger
  Special --> Models[Eloquent models]
  ListingService --> Models
  PaymentService --> Models
  AuditLogger --> Event[DomainActionRecorded]
  Event --> Listener[LogDomainAction]
  Models --> TenantScope[TenantScope via TenantModel / BelongsToTenant]
  TenantScope --> TenantContext[request-scoped TenantContext]
  Models --> DB[(MySQL)]
```

### Route groups and API endpoint map

All URLs below are prefixed `/api`; Laravel’s API middleware also applies throttling. `VITE_API_URL` defaults to `http://127.0.0.1:8000/api/v1`; the accommodation client strips the `/v1` suffix for the separately grouped public/admin listing API.

| Group | Endpoints | Handler / behavior |
|---|---|---|
| Public listings: `tenant.public`, 60/min | `GET /public/listings`; `GET /public/listings/{listing}`; `GET /public/listings/{listing}/vacancies` | List published listings; details and vacancy suffix both resolve to `PublicListingController::show` |
| Public images: same group | `GET /public/listings/{listing}/cover`; `GET /public/listings/{listing}/images/{image}` | `ListingImageController` streams locally stored listing images; externally hosted URLs are returned by listing serializer |
| Admin listings: Sanctum + tenant context + admin/manager role | `GET/POST /admin/listings`; `PUT/DELETE /admin/listings/{listing}`; `PATCH /admin/listings/{listing}/publish|unpublish` | Listing CRUD/publish and audit |
| Admin images and vacancy | `POST /admin/listings/{listing}/images`; `DELETE /admin/listings/{listing}/images/{image}`; `GET /admin/vacancy-report` | Upload/remove gallery image; aggregate/search/filter/sort vacancy report |
| Authentication | `POST /v1/auth/login`; `POST /v1/auth/challenges`; `POST /v1/auth/otp/verify`; `GET /v1/auth/magic/consume`; `POST /v1/auth/password-reset` | Password and passwordless challenge flows; individual rate limits |
| Invitations | `GET /v1/invitations/{token}`; `POST /v1/invitations/accept`; authenticated `POST /v1/invitations` | Preview, accept, issue tenant invitation |
| Current session | authenticated `POST /v1/auth/logout`; `GET /v1/auth/me` | Revoke current Sanctum token; return active user/role/tenant |
| Dashboard/reports | `GET /v1/dashboard`; `GET /v1/reports/{report}` | Tenant metrics and report data |
| Notifications | `GET /v1/notifications`; `PATCH /v1/notifications/{notification}/read` | Tenant notifications and read state |
| Resident documents | `GET/POST /v1/residents/{resident}/documents`; `GET/DELETE /v1/resident-documents/{document}` | Upload, list, download, remove tenant resident documents |
| Staff/users | `GET /v1/users`; `GET /v1/users/{user}`; `POST /v1/users`; `PUT/PATCH /v1/users/{user}`; `DELETE /v1/users/{user}`; `POST /v1/users/{user}/reset-credentials` | User management and invitation/password-reset related actions |
| Tenant resource CRUD | `GET/POST /v1/{resource}`; `GET /v1/{resource}/{id}`; `PUT/PATCH /v1/{resource}/{id}`; `DELETE /v1/{resource}/{id}` | Resource allowlist: blocks, rooms, beds, residents, visitors, maintenance-requests, incidents, invoices, payments, allocations, emergency-contacts |
| Domain workflows | visitor `POST .../check-in`, `.../check-out`, `GET .../logs`; allocation `POST .../vacate`, `.../transfer`; maintenance/incidents `GET/POST .../updates` | `WorkflowController` encapsulates status transitions and history |

## API flow diagrams

### Public listing and vacancy flow

```mermaid
sequenceDiagram
  actor Visitor
  participant React as Public site / Detail
  participant Axios as accommodationApi + Axios
  participant Route as /api/public/listings
  participant MW as tenant.public + throttle
  participant Controller as PublicListingController
  participant Service as AccommodationListingService
  participant DB as Eloquent / MySQL
  Visitor->>React: Open landing page or listing
  React->>Axios: publicListings() / publicVacancies(id)
  Axios->>Route: GET request
  Route->>MW: Resolve active public tenant
  MW->>Controller: Set tenant context, invoke handler
  Controller->>DB: published listing query + eager load
  DB-->>Service: listing, gallery, amenities, block/rooms/beds/allocations
  Service-->>Controller: normalized listing + vacancy summary
  Controller-->>React: JSON success envelope
  React-->>Visitor: cards, image, vacancies, gallery, map and detail
```

### Staff CRUD and audit flow

```mermaid
sequenceDiagram
  actor Staff
  participant UI as AdminPortal / feature page
  participant API as API module / Axios
  participant Route as Laravel route
  participant Guard as Sanctum + tenant + role + policy
  participant Controller as Controller
  participant Model as Tenant-scoped Eloquent
  participant Audit as AuditLogger / event listener
  participant DB as MySQL
  Staff->>UI: Submit form/action
  UI->>API: POST/PUT/PATCH/DELETE
  API->>Route: HTTP request + Bearer token
  Route->>Guard: Authenticate, set tenant, check role/policy
  Guard->>Controller: Validated request
  Controller->>Model: query/create/update/workflow
  Model->>DB: Tenant-filtered SQL
  Controller->>Audit: Record domain action
  Audit->>DB: audit_logs + activity_logs
  Audit-->>DB: DomainActionRecorded → LogDomainAction / notifications (when configured)
  Controller-->>UI: standard JSON response
  UI-->>Staff: update data/loading/error state
```

### Payment reconciliation flow

```mermaid
flowchart LR
  Form[Payment entry form] --> ResourceAPI[POST /v1/payments]
  ResourceAPI --> Generic[ResourceController]
  Generic --> Policy[PaymentPolicy + tenant validation]
  Generic --> Service[PaymentService::record]
  Service --> Select[Select method strategy]
  Select --> Strategy[Mpesa / Card / Cash / BankTransfer strategy]
  Service --> Tx[DB transaction and row locks]
  Tx --> Pay[(payments)]
  Tx --> Invoice[(invoices balance/status)]
  Tx --> Receipt[(receipts snapshot)]
  Tx --> Audit[audit event]
  Generic --> Response[API success JSON]
```

## Request lifecycle

```mermaid
flowchart TD
  Browser[Browser route/component] --> Axios[Axios: base URL, token, JSON / multipart]
  Axios --> Laravel[Laravel public/index.php → bootstrap/app.php]
  Laravel --> APIMW[API middleware / rate limiter]
  APIMW --> Auth{auth:sanctum?}
  Auth -->|No: public/auth/invitation endpoints| TenantPublic[tenant.public where configured]
  Auth -->|Yes| UserAuth[Sanctum token resolves User]
  UserAuth --> V1{tenant operation?}
  V1 -->|yes| Tenant[tenant.context resolves active Tenant from User]
  V1 -->|no| Controller
  TenantPublic --> Controller[Route-selected controller/action]
  Tenant --> Role[role middleware if route requires it]
  Role --> Request[FormRequest / inline validation]
  Request --> Policy[authorize policy/gate]
  Policy --> Logic[Controller + domain service/workflow]
  Logic --> Scope[TenantModel applies TenantScope]
  Scope --> Query[MySQL query / transaction]
  Query --> Response[ApiResponse JSON + HTTP status]
  Response --> Axios
  Axios --> UI[React state; 401 clears token/session; other errors rendered]
```

## Authentication and authorization

```mermaid
sequenceDiagram
  actor Staff
  participant Browser
  participant Auth as AuthContext / authApi
  participant API as AuthController
  participant DB as users / roles / tenants / tokens
  Staff->>Browser: Enter email/password
  Browser->>Auth: login({email,password,tenant_slug,device_name})
  Auth->>API: POST /api/v1/auth/login
  API->>DB: match active tenant + active user + verify hash
  API->>DB: create Sanctum personal access token
  API-->>Auth: token + user
  Auth->>Browser: save token and user in localStorage
  Auth->>API: GET /api/v1/auth/me
  API-->>Auth: role.permissions + tenant
  Browser->>Browser: ProtectedAdmin uses session; roleModules filters navigation
  Browser->>API: request with Bearer token
  API->>DB: resolve principal
  API->>API: SetTenantContext; route role; Gate/Policy; scoped model query
  API-->>Browser: data or 401/403
  Browser->>Browser: 401 emits safestay:unauthorized and clears session
```

Passwordless support: challenge request selects `otp` or `magic_link`, stores only a token hash with expiry and attempt count, and sends via Laravel notification. OTP verification or signed magic-link consumption completes the challenge and returns a Sanctum token. Account invitations are issued by tenant staff, accepted by setting credentials, and do not expose public signup. Frontend currently integrates password login, session restoration, logout, and invitation acceptance; challenge APIs are backend endpoints but are not exposed as a separate frontend login screen.

Authorization layers: route-level `auth:sanctum`; `tenant.context`; selected role middleware; controller `$this->authorize(...)` policy calls; and tenant global scopes. Residents are additionally constrained to their own resident-linked data in generic resource listing. Tenant context is cleared in `finally` after each tenant-scoped request.

## Database relationships

```mermaid
erDiagram
  TENANTS ||--o{ USERS : contains
  TENANTS ||--o{ TENANT_INVITATIONS : issues
  TENANTS ||--o{ ACCOMMODATION_BLOCKS : owns
  TENANTS ||--o{ ACCOMMODATION_LISTINGS : publishes
  TENANTS ||--o{ RESIDENTS : manages
  ROLES ||--o{ USERS : assigned
  ROLES ||--o{ TENANT_INVITATIONS : invited_as
  ROLES }o--o{ PERMISSIONS : permission_role
  USERS ||--o{ RESIDENTS : profile_optional
  ACCOMMODATION_BLOCKS ||--o{ ROOMS : contains
  ACCOMMODATION_BLOCKS ||--o{ ACCOMMODATION_LISTINGS : represented_by
  ROOMS ||--o{ BEDS : contains
  BEDS ||--o{ ROOM_ALLOCATIONS : assigned_over_time
  RESIDENTS ||--o{ ROOM_ALLOCATIONS : receives
  RESIDENTS ||--o{ EMERGENCY_CONTACTS : has
  RESIDENTS ||--o{ RESIDENT_DOCUMENTS : stores
  RESIDENTS ||--o{ VISITORS : associated
  VISITORS ||--o{ VISITOR_LOGS : logs
  RESIDENTS ||--o{ MAINTENANCE_REQUESTS : reports_for
  MAINTENANCE_REQUESTS ||--o{ MAINTENANCE_UPDATES : history
  RESIDENTS ||--o{ INCIDENTS : involved
  INCIDENTS ||--o{ INCIDENT_UPDATES : history
  RESIDENTS ||--o{ INVOICES : billed
  INVOICES ||--o{ PAYMENTS : paid_by
  RESIDENTS ||--o{ PAYMENTS : pays
  PAYMENTS ||--o| RECEIPTS : receipt
  ACCOMMODATION_LISTINGS ||--o{ LISTING_IMAGES : gallery
  ACCOMMODATION_LISTINGS ||--o{ LISTING_AMENITIES : features
```

Tenant-owned operational/listing tables have `tenant_id` and use the `TenantModel`/`BelongsToTenant` global scope, except listing child tables whose access is constrained through their tenant-scoped parent listing. System/framework tables include `permission_role`, Sanctum `personal_access_tokens`, `password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, and notifications. `audit_logs` and `activity_logs` may have nullable tenant/user attribution. Migration `2026_02_01_000000_remove_subscription_billing.php` removes legacy subscription billing; there is no active SaaS subscription model in the current demo.

### Table groups

| Group | Tables | Key relationship/data role |
|---|---|---|
| Tenant/auth | `tenants`, `users`, `roles`, `permissions`, `permission_role`, `tenant_invitations`, `auth_challenges`, `personal_access_tokens` | Tenant membership, role/permission grants, invitation lifecycle, passwordless challenges, Sanctum credentials |
| Physical inventory | `accommodation_blocks`, `rooms`, `beds`, `room_allocations` | Block → room → bed capacity; resident allocations are authoritative occupancy |
| Public property listings | `accommodation_listings`, `listing_images`, `listing_amenities` | Public-facing listing information and gallery; optional association to an inventory block |
| Resident profile | `residents`, `emergency_contacts`, `resident_documents` | Resident account/profile, contacts, private uploaded documents |
| Visitor/security | `visitors`, `visitor_logs`, `incidents`, `incident_updates` | Registration/check-in/out audit and incident history |
| Maintenance | `maintenance_requests`, `maintenance_updates` | Issue ownership, assignment, status and update trail |
| Finance | `invoices`, `payments`, `receipts` | Invoicing, recorded payments, receipt snapshot; payment strategy selection is application-side |
| Audit/notifications | `notifications`, `audit_logs`, `activity_logs` | In-app notification data and historical user/domain events |
| Laravel infrastructure | password reset, session/cache/queue tables listed above | Framework persistence, not SafeStay domain records |

## Dependency maps

### Frontend file-level dependencies

```text
index.html
└─ src/main.tsx
   └─ src/App.tsx
      ├─ src/admin/AdminPortal.tsx
      │  ├─ src/api/axios.ts
      │  ├─ src/api/resourcesApi.ts
      │  ├─ src/hooks/useApi.ts
      │  ├─ src/hooks/useAuth.ts → src/contexts/AuthContext.tsx → src/api/authApi.ts → src/api/axios.ts
      │  ├─ src/admin/AccommodationListingsPage.tsx → src/api/accommodationApi.ts
      │  └─ src/admin/VacancyAnalyticsPage.tsx → src/api/accommodationApi.ts + src/hooks/useApi.ts
      ├─ src/pages/AccommodationDetail.tsx → src/api/accommodationApi.ts + src/hooks/useApi.ts
      ├─ public housing/map UI → src/api/accommodationApi.ts
      └─ src/AccommodationListings.css + src/MapPage.css
src/api/accommodationApi.ts ─┐
src/api/resourcesApi.ts ─────┼→ src/api/axios.ts → Laravel API
src/api/authApi.ts ──────────┘
```

### Backend file-level dependencies

```text
backend/public/index.php → bootstrap/app.php → bootstrap/providers.php → AppServiceProvider
routes/api.php
├─ AuthController → User / Tenant / AuthChallenge / AuthChallengeNotification / Sanctum
├─ InvitationController → TenantInvitation / User / Role / AuditLogger
├─ UserController → User / Role / TenantInvitation / policies / audit
├─ AccommodationListingController → AccommodationListing + StoreAccommodationListingRequest
│  ├─ AccommodationListingService → Listing / Image / Amenity / Block / Room / Bed / Allocation
│  └─ AuditLogger
├─ PublicListingController → AccommodationListing::scopeWithListingData + AccommodationListingService
├─ ListingImageController → AccommodationListing / ListingImage + filesystem
├─ VacancyReportController → AccommodationListing + AccommodationListingService
├─ ResourceController → ResourceRequest + allowlisted models + policies + PaymentService + AuditLogger
├─ WorkflowController → visitor/allocation/maintenance/incident models + AuditLogger
├─ DashboardController → domain models + AccommodationListingService
├─ ReportController → tenant domain models
├─ NotificationController → Laravel notifications
└─ ResidentDocumentController → ResidentDocument + StoreResidentDocumentRequest + filesystem
SetTenantContext / SetPublicTenantContext → TenantContext
TenantModel → BelongsToTenant → TenantScope → TenantContext
PaymentService → PaymentStrategy contract ← M-Pesa / Card / Cash / BankTransfer strategies
AuditLogger → AuditLog + ActivityLog + DomainActionRecorded → LogDomainAction → TenantNotification
```

## Risk analysis and current architecture observations

| Observation | Impact | Notes |
|---|---|---|
| `src/App.tsx` contains public site navigation, state, cards, map, and page sections in one large module | Change concentration; harder to test/scan | No evidence of a circular dependency; components are local and cohesive around public browse flow |
| `src/admin/AdminPortal.tsx` contains login, invitation acceptance, authorization shell, navigation, dashboard, and generic resource CRUD | High change surface and high coupling | Specialized listing/vacancy pages are already separate; generic resource page/form/table logic stays centralized |
| `ResourceController` is a broad allowlisted controller with model-specific branching | Backend hotspot | Shared filtering/CRUD behavior saves duplication, but payment/allocation workflows increase complexity; high-value place for focused tests |
| Public/admin listings route groups are `/api/public` and `/api/admin`; general tenant APIs are `/api/v1` | API root split | Accommodation API deliberately derives root by removing `/v1`; clients must preserve that convention |
| Tenant public context selects configured slug; if absent it only falls back when exactly one active tenant exists | Demo deployment constraint | Suitable for the single-tenant Daystar demo; multi-tenant public routing needs a deliberate host/slug strategy before expansion |
| Listing `cover_image` accepts external URLs or local paths | Availability dependency | Remote image hosts must remain accessible for seeded remote photos; uploaded files are served through public API image routes |
| Listing vacancy counts derive from rooms/beds and active allocations; generic bed status also exists | Potential representation drift | Listing detail marks a bed occupied from active allocations; dashboard has direct bed-status counters, so inventory transitions must update both consistently |
| Leaflet map loads external OpenStreetMap tiles and property detail embeds OSM | External network needed for map tiles | Listing content/data can be API-backed while basemap display itself is not offline |
| Passwordless endpoints exist, but the present login UI is password-only | Capability/UI mismatch | OTP and signed-link delivery depend on configured mail/SMS notification channels |
| Seeder has demo listing data and image URLs; listing details/inventory blocks can differ by admin edits | Demo seeding is partly idempotent and avoids overwriting existing listing content | Vacancy numbers depend on actual bed/room records, not static listing data |

No circular imports were identified in the main dependency paths shown above. A full static dead-code conclusion cannot be made from filenames alone; the removable status below is conservative. The repo includes feature coverage for tenant isolation, invitation acceptance, and payment reconciliation, but UI flows and many resources do not have matching automated feature tests in the listed test suite.

## Simplification opportunities (no changes made)

1. **Split `App.tsx` by screen responsibility.** Move public site, Leaflet map, and reusable listing card into files if the public UI continues to grow. The current module intentionally holds the whole public experience and is a major onboarding hurdle.
2. **Split the staff portal at stable seams.** Extract login/invitation, admin layout/navigation, and generic resource screen from `AdminPortal.tsx`; preserve feature forms and access checks in one place each.
3. **Make route inventory easier to audit.** The route file mixes explicit workflows, resource routes, and inline fully qualified controller names. Imports/grouping could improve navigation without introducing a new abstraction.
4. **Review API path versioning.** Consolidate public/admin listing endpoints under a deliberate versioning scheme when API compatibility permits; presently frontend root normalization is a convention that can regress.
5. **Unify inventory occupancy semantics.** Derive bed status from the active allocation as one canonical rule, or ensure every allocation/transfer/vacate updates both records atomically. The listing service uses active allocations while dashboard counts bed status directly.
6. **Tighten tenant configuration for deployment.** The single-active-tenant public fallback is useful for the demo but should be made explicit per deployment when multiple residences are active.
7. **Keep justified domain layers.** Do not remove `AccommodationListingService`, `PaymentService`, `AuditLogger`, `TenantContext`, or payment strategies as mere pass-through layers: they contain aggregation, transactional reconciliation, event emission, tenancy state, and method-specific behavior respectively.
8. **Add tests where complexity is concentrated.** Listing publication, image ownership, vacancy calculations, and resource role behavior have substantial branching and currently are not represented in the listed test files.

## Recommended architecture (descriptive target, not an implementation)

```mermaid
flowchart TB
  UI[React routes and page components]
  Features[Feature UI: Public listings / Admin inventory / Resident operations]
  Clients[Small API modules: auth / listings / tenant resources]
  Routes[Versioned Laravel route groups]
  Guards[Authentication → tenant context → policy]
  Controllers[Thin HTTP controllers]
  Domain[Explicit domain operations: vacancy / payment / workflows / audit]
  Eloquent[Eloquent models and relationships]
  Isolation[Tenant scope on all tenant-owned data]
  DB[(MySQL)]
  UI --> Features --> Clients --> Routes --> Guards --> Controllers --> Domain --> Eloquent --> Isolation --> DB
```

This target is an organizational guide only. It does not imply that all CRUD requires a service/repository layer; simple Eloquent operations can remain in controllers where appropriate.

## New developer onboarding: request to database

1. Start at root `index.html` and `src/main.tsx`; Vite serves the React app and React Router.
2. `src/App.tsx` routes `/admin/*` to the staff portal, `/accommodation/:id` to details, and all other paths to the public housing site.
3. Public listing UI calls `accommodationApi.publicListings()`. Detail calls `publicVacancies(id)`. Both use the shared Axios client, but listing requests use `/api` while ordinary tenant requests use `/api/v1`.
4. For staff sign-in, `AuthContext` calls `authApi.login`, stores the Sanctum token and user in localStorage, then fetches `/auth/me`. Axios adds the bearer token and clears the session on 401.
5. Laravel starts in `backend/public/index.php`; `bootstrap/app.php` registers route files, middleware aliases, and exception behavior. `routes/api.php` selects the endpoint/controller.
6. Authenticated tenant endpoints resolve the active user and tenant in `SetTenantContext`. That middleware sets a scoped `TenantContext` for the duration of the request and clears it in `finally`.
7. `TenantModel` uses `BelongsToTenant`, which installs `TenantScope` for reads and fills `tenant_id` when creating records. With no context, tenant models return no rows; creation without context fails.
8. Controller validation comes from Form Requests or inline Laravel validation. Authorization is role middleware plus policies/gates registered by `AppServiceProvider`.
9. Use `AccommodationListingService` for the normalized listing response and computed vacancy metrics; use `PaymentService` for payment/receipt/invoice reconciliation; use `WorkflowController` for state transitions.
10. Eloquent executes against the configured MySQL connection in `config/database.php`; migrations define tables and foreign keys; `DatabaseSeeder` invokes role/tenant/demo property setup.
11. Responses use `ApiResponse` JSON envelopes. The frontend unwraps API responses; feature components render loading, success, and failure states.

## Complete first-party file catalog

Catalog entries use the required fields in compact form: **Purpose/responsibilities; dependencies; used by; data flow; removable; criticality.** Dependencies and callers are repository-level/static references; framework convention/autodiscovery is noted where appropriate. “No” means not safely removable without replacing behavior.

### Frontend source

| File | Purpose and responsibilities | Dependencies | Used by / flow | Removable | Criticality |
|---|---|---|---|---|---|
| `index.html` | Vite document shell; root mount and metadata | `/src/main.tsx` | Browser loads it; passes control to React entry | No | High |
| `src/main.tsx` | React bootstrap; installs StrictMode and BrowserRouter | `App.tsx`, React DOM, Router | `index.html` → App | No | High |
| `src/App.tsx` | Public marketplace/map and top-level route composition; maps API listing DTOs and renders cards/navigation | React, Leaflet/React Leaflet, CSS, AuthProvider, AdminPortal, AccommodationDetail, accommodationApi | `main.tsx` mounts; consumes listing API and routes to feature screens | No | High |
| `src/admin/AdminPortal.tsx` | Staff sign-in/invitation, protected admin layout/navigation, dashboard and generic resource CRUD | Axios helpers, resourcesApi, useApi/useAuth, specialized admin pages, AdminPortal.css | App route `/admin/*`; drives tenant API CRUD | No | High |
| `src/admin/AccommodationListingsPage.tsx` | Listing admin table, edit/create, publish, image upload/delete | accommodationApi, resources API types, router | AdminPortal; listing endpoints; listing state updates from responses | No | High |
| `src/admin/VacancyAnalyticsPage.tsx` | Search/filter/sort/paginated vacancy report and metric cards | accommodationApi, useApi | AdminPortal; displays derived inventory report | No | Medium |
| `src/admin/AdminPortal.css` | Admin portal and listing/vacancy visual styles | CSS class names in admin components | AdminPortal and its child pages | No | Medium |
| `src/AccommodationListings.css` | Public listing, cards, home sections and detail-adjacent visual rules | Class names from App | App public UI | No | Medium |
| `src/MapPage.css` | Public map layout, Leaflet marker and map panel styles | Leaflet markup/class names from App | App map view | No | Medium |
| `src/pages/AccommodationDetail.tsx` | Public listing details, image gallery, vacancy/room/bed breakdown, map link and contact block | Router, accommodationApi, useApi, public CSS | App route; reads listing detail endpoint | No | High |
| `src/pages/AccommodationPublic.css` | Property detail layout, gallery, vacancy, room and map presentation | AccommodationDetail class names | AccommodationDetail | No | Medium |
| `src/api/axios.ts` | Shared Axios instance, base URL, bearer-token injection, response/error handling | Axios, Vite env | All API modules; request/response transport | No | High |
| `src/api/accommodationApi.ts` | Accommodation DTOs and public/admin listing, image, vacancy-report API calls | `api`, `unwrap` from axios | Public App, detail page, listing admin, vacancy analytics | No | High |
| `src/api/authApi.ts` | Auth user/payload types and login/current-user/logout/challenge calls | shared Axios | AuthContext and AdminPortal | No | High |
| `src/api/resourcesApi.ts` | Generic tenant-resource types and CRUD/invitation/notification/document/workflow calls | shared Axios | AdminPortal generic module | No | High |
| `src/contexts/AuthContext.tsx` | Session persistence, bootstrap validation, login/logout/error state | authApi and Axios token/error helpers | AuthProvider wraps App; hook consumers read session | No | High |
| `src/hooks/useAuth.ts` | Typed access to AuthContext | AuthContext | Login/protected portal components | No | Medium |
| `src/hooks/useApi.ts` | Async request lifecycle hook with data/loading/error and dependency refresh | React | Detail and vacancy analytics | No | Medium |
| `src/vite-env.d.ts` | Vite environment type declarations | Vite client types | TypeScript compiler | No | Low |
| `public/safestay-logo.png` | Brand image used by public/admin branding | PNG asset | App and portal | No | Low |

### Backend bootstrap, routing, and HTTP layer

| File | Purpose and responsibilities | Dependencies | Used by / data flow | Removable | Criticality |
|---|---|---|---|---|---|
| `backend/public/index.php` | Laravel HTTP front controller | Composer autoload, bootstrap app | Web server entry → Laravel kernel | No | High |
| `backend/artisan` | Laravel CLI entry point | Composer autoload, bootstrap app | Developer/Composer CLI | No | High |
| `backend/bootstrap/app.php` | Configure Laravel app, routes, middleware aliases, exception handling | framework; middleware classes | Laravel runtime and route definitions | No | High |
| `backend/bootstrap/providers.php` | Register app providers | AppServiceProvider | Laravel bootstrap | No | High |
| `backend/routes/api.php` | Declares public/admin/auth/tenant routes and route middleware | controller classes, Laravel Route | API middleware dispatches HTTP requests | No | High |
| `backend/routes/web.php` | Web route definitions; currently framework-level web routing surface | Laravel Route | Laravel web middleware route map | No* | Low |
| `backend/routes/console.php` | Console command route registration surface | Laravel console routing | Artisan runtime | No* | Low |
| `backend/app/Http/Controllers/Controller.php` | Shared base controller | Laravel routing/controller traits | All API controllers inherit it | No | Medium |
| `backend/app/Http/Controllers/Api/V1/AuthController.php` | Password login, OTP/magic challenge, session identity and token revocation | User, Tenant, AuthChallenge, notifications, ApiResponse | `/auth/*`; reads auth data and returns token/user | No | High |
| `backend/app/Http/Controllers/Api/V1/InvitationController.php` | Invitation create, preview, acceptance | TenantInvitation, User, Role, TenantContext, AuditLogger | `/invitations`; writes invited tenant users and audit | No | High |
| `backend/app/Http/Controllers/Api/V1/UserController.php` | User list/show/create/update/deactivate/reset credentials | User, Role, requests/validation, policies, audit | `/users`; returns paginated/users and mutates accounts | No | High |
| `backend/app/Http/Controllers/Api/V1/AccommodationListingController.php` | Admin listing CRUD, slug uniqueness, publish/unpublish, gallery/amenity sync | Listing models, FormRequest, listing service, audit | `/admin/listings`; persists listing and child rows | No | High |
| `backend/app/Http/Controllers/Api/V1/PublicListingController.php` | Published public listing index/detail | Listing model, listing service, ApiResponse | `/public/listings`; serializes public property data | No | High |
| `backend/app/Http/Controllers/Api/V1/ListingImageController.php` | Upload/delete/admin and stream public listing images | Listing/Image models, filesystem, request validation | listing image routes; file paths and metadata in DB/storage | No | Medium |
| `backend/app/Http/Controllers/Api/V1/VacancyReportController.php` | Admin vacancy metrics and derived-field filtering/sorting/pagination | Listing model, listing service, ApiResponse | `/admin/vacancy-report`; inventory read → report | No | Medium |
| `backend/app/Http/Controllers/Api/V1/ResourceController.php` | Allowlisted generic CRUD, search/filter/sort/page, tenant relation checks, payment/allocation create workflows | ResourceRequest, Eloquent models, policies, PaymentService, AuditLogger | `/v1/{resource}` family; accepts query/forms and returns rows | No | High |
| `backend/app/Http/Controllers/Api/V1/WorkflowController.php` | Visitor check-in/out, allocation transfer/vacate, maintenance/incident updates | domain models, DB transactions, AuditLogger, policies | explicit workflow endpoints; records transitions and histories | No | High |
| `backend/app/Http/Controllers/Api/V1/DashboardController.php` | Build tenant dashboard counters and listing vacancy metrics | domain models, listing service, ApiResponse | `/v1/dashboard`; aggregate query results → JSON | No | Medium |
| `backend/app/Http/Controllers/Api/V1/ReportController.php` | Serve supported tenant reports | tenant models, ApiResponse | `/v1/reports/{report}` | No | Medium |
| `backend/app/Http/Controllers/Api/V1/NotificationController.php` | List and mark current user's notifications read | notification subsystem, ApiResponse | `/v1/notifications`; notification rows → JSON/update | No | Medium |
| `backend/app/Http/Controllers/Api/V1/ResidentDocumentController.php` | List/upload/download/delete resident documents with storage handling | ResidentDocument, FormRequest, filesystem, policies | document routes; file payload/path metadata | No | Medium |
| `backend/app/Http/Middleware/SetTenantContext.php` | Resolve active tenant from authenticated user and scope request | Tenant, TenantContext | Protected tenant API group before controller; clears in finally | No | High |
| `backend/app/Http/Middleware/SetPublicTenantContext.php` | Resolve configured public tenant (single-active fallback) | Tenant, TenantContext | Public listing group; sets and clears context | No | High |
| `backend/app/Http/Middleware/EnsureRole.php` | Reject authenticated users outside specified role set | User role helper | Route middleware alias `role` | No | Medium |
| `backend/app/Http/Middleware/EnsurePermission.php` | Check user's permission slug | User permission helper | Route middleware alias `permission` where applied | No | Medium |
| `backend/app/Http/Requests/ResourceRequest.php` | Validate generic resource-specific payloads | Laravel FormRequest and models | ResourceController store/update; validated fields only | No | High |
| `backend/app/Http/Requests/StoreAccommodationListingRequest.php` | Validate listing fields, URLs, amenities/gallery and listing data | FormRequest rules | AccommodationListingController | No | High |
| `backend/app/Http/Requests/StoreResidentDocumentRequest.php` | Validate resident document uploads | FormRequest/file rules | ResidentDocumentController upload | No | Medium |

### Backend models, tenancy, services, events, and policies

| File(s) | Purpose and responsibilities | Dependencies | Used by / data flow | Removable | Criticality |
|---|---|---|---|---|---|
| `backend/app/Models/Tenant.php` | Residence identity, status, settings, user relation | Eloquent | Tenant middleware, auth, seeders; row ↔ tenant-owned records | No | High |
| `backend/app/Models/User.php` | Authenticatable staff/resident user, role/tenant and permission helpers | Sanctum, Role, Tenant | Auth, middleware, policies, controllers | No | High |
| `backend/app/Models/Role.php`, `Permission.php` | Role-permission many-to-many and user role relation | Eloquent relationships | Auth responses, authorization, seeders | No | High |
| `backend/app/Models/TenantModel.php` | Base class applying tenant concern to tenant-owned records | BelongsToTenant | Tenant-owned model base | No | High |
| `backend/app/Models/Concerns/BelongsToTenant.php` | Installs tenant scope, auto-fills tenant_id on create, tenant relation | TenantScope, TenantContext | TenantModel models | No | High |
| `backend/app/Support/Tenancy/TenantScope.php`, `TenantContext.php` | Query isolation and request-scoped current tenant state | Eloquent scope/container | Tenant models and middleware | No | High |
| `AccommodationBlock.php`, `Room.php`, `Bed.php` | Inventory hierarchy and bed allocation relations | TenantModel; related models | Resource workflows, listing aggregation, dashboard | No | High |
| `RoomAllocation.php` | Resident-to-bed dated/status allocation | TenantModel, Resident, Bed, User | allocation workflow and occupancy calculations | No | High |
| `AccommodationListing.php` | Public/admin listing fields, block/gallery/amenity relations, eager-load scope | TenantModel, Block, Image, Amenity | listing controllers/service | No | High |
| `ListingImage.php`, `ListingAmenity.php` | Listing gallery and amenity records | Eloquent, AccommodationListing | Listing controller/service and image endpoint | No | Medium |
| `Resident.php` | Resident profile and account/contact/document/allocation relations | TenantModel, User and related models | resource, dashboard, workflow, reports | No | High |
| `EmergencyContact.php`, `ResidentDocument.php` | Resident contacts and document metadata | TenantModel, Resident, User | generic resource/document controllers | No | Medium |
| `Visitor.php`, `VisitorLog.php` | Visitor records and check-in/out log relation | TenantModel, Resident, User | ResourceController, WorkflowController, dashboard | No | Medium |
| `MaintenanceRequest.php`, `MaintenanceUpdate.php` | Maintenance cases and state history | TenantModel, Resident, Bed, User | resource/workflow/report/dashboard | No | Medium |
| `Incident.php`, `IncidentUpdate.php` | Security incidents, resolution fields, state history | TenantModel, Resident, User | resource/workflow/report/dashboard | No | Medium |
| `Invoice.php`, `Payment.php`, `Receipt.php` | Resident charges, payment record, generated receipt snapshot | TenantModel, Resident, Payment, Invoice | PaymentService, resource/report/dashboard | No | High |
| `TenantInvitation.php`, `AuthChallenge.php` | Invitation acceptance and passwordless challenge persistence | TenantModel/Eloquent, User, Role | Invitation/Auth controllers and notifications | No | High |
| `AuditLog.php`, `ActivityLog.php` | Morph-linked audit event and activity records | Eloquent polymorphic relation | AuditLogger/listener and reporting | No | Medium |
| `AccommodationListingService.php` | Normalize listing fields/images/rooms and calculate vacancies/occupancy | Listing, Room, Bed, Str | Listing/public/report/dashboard controllers | No | High |
| `PaymentService.php` | Method strategy selection and atomic payment/invoice/receipt reconciliation | Strategy contract, models, DB, AuditLogger | ResourceController payment creation | No | High |
| `Contracts/Payments/PaymentStrategy.php` | Common interface for method-specific payment recording | Payment model/attributes | PaymentService and payment strategies | No | Medium |
| `Services/Payments/ReferencePaymentStrategy.php` | Shared reference-based strategy behavior | PaymentStrategy | Concrete payment method strategies | No | Medium |
| `MpesaPaymentStrategy.php`, `CardPaymentStrategy.php`, `CashPaymentStrategy.php`, `BankTransferPaymentStrategy.php` | Method-specific recorded payment/reference behavior | ReferencePaymentStrategy / contract | PaymentService strategy registry | No | Medium |
| `AuditLogger.php` | Persist audit/activity rows and emit domain action event | AuditLog, ActivityLog, Event | listing/resource/workflow/payment operations | No | High |
| `Support/ApiResponse.php` | Standard API success/created response envelope | Laravel JSON response | API controllers | No | Medium |
| `Events/DomainActionRecorded.php` | Carries a recorded domain action to listeners | Laravel event | AuditLogger → listener | No | Medium |
| `Listeners/LogDomainAction.php` | Logs domain event and triggers tenant admin notifications | event, TenantNotification, tenant/user models | Event dispatcher | No | Medium |
| `Notifications/AuthChallengeNotification.php` | Delivers OTP or signed magic-link text | Laravel Notification channels | AuthController → User notification system | No | Medium |
| `Notifications/TenantNotification.php` | Tenant-aware notification message | Laravel Notification channels | LogDomainAction and recipients | No | Medium |
| `Channels/SmsChannel.php` | Send SMS using configured provider integration | Laravel notification message/config | Notification channel manager | No* | Low |
| `Channels/TenantDatabaseChannel.php` | Persist tenant-tagged notification data | Laravel notification, TenantContext | Notification channel manager | No* | Medium |
| `AppServiceProvider.php` | Bind tenant/payment services, register channels, events, rate limit and policies | service/strategy/channel/policy classes | Laravel provider lifecycle; cross-cutting configuration | No | High |
| `Policies/UserPolicy.php`, `TenantAccessPolicy.php` | User management rules; shared inventory ownership/role access | User and tenant models | Gate mapping and controller authorize calls | No | High |
| `Policies/ResidentPolicy.php`, `EmergencyContactPolicy.php`, `ResidentDocumentPolicy.php` | Resident/contact/document authorization | User + domain models | Gate/controller authorize calls | No | Medium |
| `Policies/RoomAllocationPolicy.php`, `VisitorPolicy.php` | Allocation and visitor authorization | User + domain models | Gate/controller authorize calls | No | Medium |
| `Policies/MaintenanceRequestPolicy.php`, `IncidentPolicy.php` | Maintenance/security permission rules | User + domain models | Gate/controller authorize calls | No | Medium |
| `Policies/InvoicePolicy.php`, `PaymentPolicy.php` | Finance read/write authorization | User + finance models | Gate/controller authorize calls | No | High |

### Migrations, seeders, factories, and tests

| File(s) | Purpose and responsibilities | Dependencies | Used by / data flow | Removable | Criticality |
|---|---|---|---|---|---|
| `database/migrations/2026_01_01_000000_create_safestay_schema.php` | Core tenant/auth/inventory/resident/visitor/maintenance/security/finance/audit/framework tables | Laravel Schema | `artisan migrate`; defines core DB structure | No | High |
| `2026_02_01_000000_remove_subscription_billing.php` | Removes legacy subscription billing structures | Schema | Migration chain | No | Medium |
| `2026_02_02_000000_create_accommodation_listings.php` | Creates listings/gallery/amenities schema | Schema | Migration chain and listing models | No | High |
| `2026_02_03_000000_add_listing_contact_map_and_price_fields.php` | Adds contact, map and rent range fields | Schema | Migration chain / listing admin fields | No | Medium |
| `database/seeders/DatabaseSeeder.php` | Orchestrates roles/permissions/Daystar demo setup and listing seeder | Models and seeder classes | `artisan db:seed` | No | High |
| `AccommodationListingsSeeder.php` | Seeds nine known demo properties and their listing data/images/amenities | Tenant, Block, Listing, TenantContext | DatabaseSeeder; inserts tenant listing records | No | Medium |
| `database/factories/TenantFactory.php`, `UserFactory.php` | Build tenant and user test/demo records | Eloquent factories | Tests and seeders | No | Medium |
| `AccommodationBlockFactory.php`, `RoomFactory.php`, `BedFactory.php`, `ResidentFactory.php` | Build related inventory/resident fixtures | models/factories | Feature tests | No | Medium |
| `tests/TestCase.php` | Laravel test application base | framework bootstrap | Feature tests | No | Medium |
| `Feature/TenantIsolationTest.php` | Asserts tenant boundary isolation | models, Sanctum, DB | PHPUnit | No | High |
| `Feature/InvitationAcceptanceTest.php` | Asserts invited account activation flow | invitation/auth models and endpoints | PHPUnit | No | Medium |
| `Feature/PaymentReconciliationTest.php` | Asserts payment/invoice/receipt reconciliation | finance models/services/API | PHPUnit | No | High |

### Configuration, framework support, and documentation files

| File(s) | Purpose and responsibilities | Dependencies | Used by / flow | Removable | Criticality |
|---|---|---|---|---|---|
| Root `package.json`, `package-lock.json` | Frontend scripts and pinned npm dependency graph | Node/npm ecosystem | `npm install`, dev/build/lint/typecheck | No | High |
| `vite.config.js` | Vite and Tailwind plugin/build setup | Vite, Tailwind plugin | Frontend dev/build | No | High |
| `tsconfig.json` | TypeScript compiler settings and included source types | TypeScript | npm typecheck/build | No | High |
| `eslint.config.js` | Frontend lint rules | ESLint plugins | npm lint | No | Medium |
| `backend/composer.json`, `composer.lock` | Laravel/PHP dependency and autoload definitions | Composer ecosystem | `composer install`, runtime autoload | No | High |
| `backend/config/app.php`, `auth.php`, `database.php` | Core Laravel app/auth/database settings | Laravel config/env | Laravel boot, login, DB | No | High |
| `backend/config/sanctum.php`, `cors.php` | Token auth and cross-origin API behavior | Sanctum/config/env | API middleware and browser calls | No | High |
| `backend/config/safestay.php` | SafeStay tenant slug, OTP/magic expiry and application-specific config | environment variables | Tenant middleware and AuthController | No | High |
| `backend/config/filesystems.php` | Local/public/private storage disk setup | Laravel filesystem | image/document controllers | No | Medium |
| `backend/config/cache.php`, `queue.php`, `session.php` | Framework cache/queue/session drivers | Laravel config/env | framework infrastructure | No | Medium |
| `backend/config/hashing.php`, `logging.php`, `mail.php` | Password hashing and operational log/mail providers | Laravel config/env | auth, notifications, runtime logs | No | Medium |
| `backend/config/services.php` | Third-party service credentials/config | Laravel config/env | SMS/mail/provider integration | No | Low |
| `backend/config/view.php` | Blade view path/compiler config | Laravel | Laravel view system | No* | Low |
| `backend/bootstrap/cache/.gitignore`, `backend/storage/**/.gitignore` | Preserve required empty runtime directories in git | Git | deployment/runtime filesystem scaffolding | No* | Low |
| `backend/phpunit.xml` | PHPUnit test environment and suites | PHPUnit | Composer test runner | No | Medium |
| `backend/scripts/prepare.php` | Composer package preparation hook | PHP/Composer | Composer lifecycle where enabled | No* | Low |
| `backend/README.md`, `backend/API.md`, `backend/DEPLOYMENT.md` | Backend setup, endpoint, deployment guidance | Markdown | Developers/operators | No | Medium |
| Root `README.md`, `ARCHITECTURE.md` | Project setup and concise architecture summary | Markdown | Developer onboarding | No | Medium |
| `docs/safestay-architecture.svg` | Existing rendered architecture overview | SVG | Documentation viewer | No | Low |
| `backend/routes/web.php`, `console.php` | Laravel route registration scaffolds | Laravel convention | Framework boot | No* | Low |

`No*` means the file may currently have little or no direct product behavior, but its framework convention, package hook, or placeholder-directory role should be checked before deletion.

## Closing map

The essential path through the application is: **React route → page/component → feature API module → shared Axios → Laravel route/middleware → controller → domain service when needed → tenant-scoped Eloquent model → MySQL → standard JSON response → frontend state/render**. Authentication adds Sanctum token resolution; tenant data adds the tenant context and global scope; writes that represent important actions add audit/event handling. The public property listing is the clearest complete vertical slice for a new developer to trace first.
