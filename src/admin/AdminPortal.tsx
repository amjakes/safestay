import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { api, apiError, unwrap } from "../api/axios";
import { resourcesApi, type PageResult } from "../api/resourcesApi";
import { useAuth } from "../hooks/useAuth";
import { useApi } from "../hooks/useApi";
import type { SafeStayUser } from "../api/authApi";
import { AccommodationListingsPage } from "./AccommodationListingsPage";
import { VacancyAnalyticsPage } from "./VacancyAnalyticsPage";
import { EnquiriesPage, ListingReviewsPage, ViewingRequestsPage } from "./ReviewPages";
import "./AdminPortal.css";
import "./AccommodationListings.css";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  options?: string[];
  placeholder?: string;
};

type Row = Record<string, unknown> & { id: number };

const roleNames: Record<string, string> = {
  admin: "Admin",
  manager: "Manager",
  receptionist: "Receptionist",
  security: "Security",
  resident: "Resident",
  student: "Student",
  landlord: "Landlord",
};

const fieldSets: Record<string, Field[]> = {
  users: [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "role", label: "Role", type: "select", required: true, options: Object.keys(roleNames) },
    { name: "phone", label: "Phone" },
    { name: "status", label: "Account status", type: "select", options: ["active", "inactive"] },
  ],
  blocks: [
    { name: "name", label: "Block name", required: true },
    { name: "code", label: "Block code", required: true },
    { name: "address", label: "Address" },
    { name: "description", label: "Description", type: "textarea" },
  ],
  rooms: [
    { name: "accommodation_block_id", label: "Block ID", type: "number", required: true },
    { name: "number", label: "Room number", required: true },
    { name: "room_type", label: "Room type", placeholder: "standard" },
    { name: "floor", label: "Floor", type: "number" },
  ],
  beds: [
    { name: "room_id", label: "Room ID", type: "number", required: true },
    { name: "label", label: "Bed label", required: true },
    { name: "monthly_rate", label: "Monthly rate (KES)", type: "number", required: true },
    { name: "status", label: "Bed status", type: "select", options: ["available", "maintenance"] },
  ],
  residents: [
    { name: "resident_number", label: "Resident number", required: true },
    { name: "first_name", label: "First name", required: true },
    { name: "last_name", label: "Last name", required: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "status", label: "Status", type: "select", options: ["active", "inactive", "graduated", "evicted"] },
  ],
  allocations: [
    { name: "resident_id", label: "Resident ID", type: "number", required: true },
    { name: "bed_id", label: "Available bed ID", type: "number", required: true },
    { name: "starts_at", label: "Start date", type: "date", required: true },
    { name: "monthly_rate", label: "Monthly rate (KES)", type: "number", required: true },
    { name: "notes", label: "Notes" },
  ],
  visitors: [
    { name: "resident_id", label: "Resident ID", type: "number" },
    { name: "name", label: "Visitor name", required: true },
    { name: "phone", label: "Phone" },
    { name: "purpose", label: "Purpose", required: true },
  ],
  "maintenance-requests": [
    { name: "resident_id", label: "Resident ID", type: "number" },
    { name: "bed_id", label: "Bed ID", type: "number" },
    { name: "title", label: "Issue title", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "priority", label: "Priority", type: "select", options: ["low", "medium", "high", "critical"] },
  ],
  incidents: [
    { name: "resident_id", label: "Resident ID", type: "number" },
    { name: "title", label: "Incident title", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "category", label: "Category", placeholder: "general" },
    { name: "severity", label: "Severity", type: "select", options: ["low", "medium", "high", "critical"] },
    { name: "security_notes", label: "Security notes", type: "textarea" },
  ],
  invoices: [
    { name: "resident_id", label: "Resident ID", type: "number", required: true },
    { name: "invoice_number", label: "Invoice number", required: true },
    { name: "issued_at", label: "Issue date", type: "date", required: true },
    { name: "due_at", label: "Due date", type: "date", required: true },
    { name: "subtotal", label: "Subtotal (KES)", type: "number", required: true },
    { name: "tax", label: "Tax (KES)", type: "number" },
    { name: "total", label: "Total (KES)", type: "number", required: true },
    { name: "balance", label: "Balance (KES)", type: "number", required: true },
    { name: "line_items", label: "Line items JSON", type: "textarea", required: true, placeholder: '[{"description":"Rent","amount":8500}]' },
  ],
  payments: [
    { name: "resident_id", label: "Resident ID", type: "number", required: true },
    { name: "invoice_id", label: "Invoice ID", type: "number" },
    { name: "method", label: "Method", type: "select", options: ["mpesa", "card", "cash", "bank_transfer"], required: true },
    { name: "provider_reference", label: "Provider reference" },
    { name: "amount", label: "Amount (KES)", type: "number", required: true },
    { name: "notes", label: "Notes" },
  ],
  "emergency-contacts": [
    { name: "resident_id", label: "Resident ID", type: "number", required: true },
    { name: "name", label: "Contact name", required: true },
    { name: "relationship", label: "Relationship", required: true },
    { name: "phone", label: "Phone", required: true },
    { name: "email", label: "Email", type: "email" },
  ],
};

const moduleNames: Record<string, string> = {
  dashboard: "Dashboard",
  "accommodation-listings": "Accommodation Listings",
  "listing-reviews": "Listing reviews",
  "viewing-requests": "Viewing requests",
  enquiries: "Messages",
  "vacancy-analytics": "Vacancy Analytics",
  users: "Users & invitations",
  blocks: "Blocks",
  rooms: "Rooms",
  beds: "Beds",
  residents: "Residents",
  allocations: "Allocations",
  visitors: "Visitors",
  "maintenance-requests": "Maintenance",
  incidents: "Incidents",
  invoices: "Invoices",
  payments: "Payments",
  "emergency-contacts": "Emergency contacts",
  reports: "Reports",
  notifications: "Notifications",
};

const roleModules: Record<string, string[]> = {
  admin: Object.keys(moduleNames),
  manager: Object.keys(moduleNames).filter((item) => item !== "notifications"),
  receptionist: ["dashboard", "residents", "visitors", "blocks", "rooms", "beds", "maintenance-requests"],
  security: ["dashboard", "residents", "visitors", "incidents"],
  resident: ["dashboard", "residents", "allocations", "visitors", "maintenance-requests", "invoices", "payments", "notifications"],
};

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function LoginPage() {
  const { user, loading, error, login, clearError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (user) navigate(user.role.slug === "student" || user.role.slug === "landlord" ? "/dashboard" : "/admin/dashboard", { replace: true });
  }, [user, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    clearError();
    setPending(true);
    try {
      const authenticated = await login({ email, password, tenant_slug: "daystar-residence", device_name: "SafeStay web" });
      navigate(roleModules[authenticated.role.slug] ? "/admin/dashboard" : "/dashboard", { replace: true });
    } catch {
      // AuthContext exposes a concise, API-derived error in the form.
    } finally {
      setPending(false);
    }
  }

  if (loading) return <div className="admin-centered"><span className="admin-spinner" />Checking session…</div>;
  return (
    <main className="admin-login-page">
      <form className="admin-login-card" onSubmit={submit}>
        <Link className="admin-brand" to="/">Safe<span>Stay</span></Link>
        <p className="admin-eyebrow">DAYSTAR RESIDENCE</p>
        <h1>Staff sign in</h1>
        <p className="admin-muted">Use the account created for your residence role.</p>
        {error && <div className="admin-alert admin-alert-error">{error}</div>}
        <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="admin-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
        <Link className="admin-back-link" to="/">← Back to accommodation listings</Link>
      </form>
    </main>
  );
}

function AcceptInvitationPage() {
  const [token, setToken] = useState(new URLSearchParams(window.location.search).get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function accept(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      await api.post("/invitations/accept", { token, password, password_confirmation: confirmation });
      setMessage("Account activated. You can now sign in.");
      window.setTimeout(() => navigate("/admin/login", { replace: true }), 900);
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  return <main className="admin-login-page"><form className="admin-login-card" onSubmit={accept}>
    <Link className="admin-brand" to="/">Safe<span>Stay</span></Link><p className="admin-eyebrow">DAYSTAR RESIDENCE</p><h1>Activate invitation</h1>
    <p className="admin-muted">Set a password to activate your invited account.</p>
    {error && <div className="admin-alert admin-alert-error">{error}</div>}{message && <div className="admin-alert admin-alert-success">{message}</div>}
    <label>Invitation token<input value={token} onChange={(event) => setToken(event.target.value)} required /></label>
    <label>Password<input type="password" minLength={12} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
    <label>Confirm password<input type="password" minLength={12} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>
    <button className="admin-primary" disabled={busy}>{busy ? "Activating…" : "Activate account"}</button>
    <Link className="admin-back-link" to="/admin/login">Back to sign in</Link>
  </form></main>;
}

function ProtectedAdmin({ children }: { children: (user: SafeStayUser) => React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="admin-centered"><span className="admin-spinner" />Restoring your session…</div>;
  if (!user) return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  if (user.role.slug === "student" || user.role.slug === "landlord") return <Navigate to="/dashboard" replace />;
  return <>{children(user)}</>;
}

function AdminLayout({ user }: { user: SafeStayUser }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const active = location.pathname.split("/")[2] || "dashboard";
  const modules = roleModules[user.role.slug] ?? roleModules.resident;
  const page = active === "admin" ? "dashboard" : active;

  async function signOut() {
    await logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin/dashboard">Safe<span>Stay</span></Link>
        <div className="admin-tenant-chip"><i /> Daystar Residence</div>
        <nav className="admin-nav" aria-label="Residence navigation">
          {modules.map((item) => <Link key={item} className={page === item ? "admin-nav-link selected" : "admin-nav-link"} to={`/admin/${item}`}><span>{navIcon(item)}</span>{moduleNames[item]}</Link>)}
        </nav>
        <button className="admin-logout" onClick={() => void signOut()}>Sign out</button>
        <Link className="admin-public-link" to="/">View public listings ↗</Link>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div><span className="admin-eyebrow">DAYSTAR RESIDENCE</span><h1>{moduleNames[page] ?? "Dashboard"}</h1></div>
          <div className="admin-user-chip"><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><b>{user.name}</b><small>{roleNames[user.role.slug] ?? user.role.name}</small></div></div>
        </header>
        {page === "dashboard" ? <DashboardPage user={user} /> : page === "accommodation-listings" ? <AccommodationListingsPage /> : page === "listing-reviews" ? <ListingReviewsPage /> : page === "viewing-requests" ? <ViewingRequestsPage /> : page === "enquiries" ? <EnquiriesPage /> : page === "vacancy-analytics" ? <VacancyAnalyticsPage /> : page === "reports" ? <ReportsPage /> : page === "notifications" ? <NotificationsPage /> : <ResourcePage resource={page} user={user} />}
      </main>
    </div>
  );
}

function navIcon(item: string) {
  const icons: Record<string, string> = { "listing-reviews": "✓", "viewing-requests": "◷", enquiries: "✉", dashboard: "▦", users: "♙", blocks: "⌂", rooms: "▤", beds: "▱", residents: "♧", allocations: "⇄", visitors: "♧", "maintenance-requests": "⚒", incidents: "⚑", invoices: "▧", payments: "KSh", "emergency-contacts": "♡", reports: "▥", notifications: "◉" };
  return icons[item] ?? "•";
}

interface DashboardMetrics {
  available_beds: number;
  occupied_beds: number;
  total_beds: number;
  total_residents: number;
  total_revenue: number;
  visitors_today: number;
  open_incidents: number;
  pending_requests: number;
  total_listings: number;
  available_spaces: number;
  occupied_spaces: number;
  occupancy_rate: number;
  available_properties: number;
  fully_occupied_properties: number;
  recent_incidents: Row[];
}

function DashboardPage({ user }: { user: SafeStayUser }) {
  const { data, loading, error, refresh } = useApi(() => resourcesApi.dashboard<DashboardMetrics>());
  const metrics = data;
  const cards = [
    ["Total residents", metrics?.total_residents ?? 0],
    ["Available beds", metrics?.available_beds ?? 0],
    ["Occupied beds", metrics?.occupied_beds ?? 0],
    ["Revenue recorded", `KES ${Number(metrics?.total_revenue ?? 0).toLocaleString("en-KE")}`],
    ["Visitors today", metrics?.visitors_today ?? 0],
    ["Open incidents", metrics?.open_incidents ?? 0],
    ["Maintenance requests", metrics?.pending_requests ?? 0],
    ["Total listings", metrics?.total_listings ?? 0],
    ["Available spaces", metrics?.available_spaces ?? 0],
    ["Occupied spaces", metrics?.occupied_spaces ?? 0],
    ["Occupancy rate", `${metrics?.occupancy_rate ?? 0}%`],
    ["Available properties", metrics?.available_properties ?? 0],
    ["Fully occupied properties", metrics?.fully_occupied_properties ?? 0],
  ];
  return <section className="admin-content">
    <div className="admin-welcome"><div><h2>Welcome, {user.name.split(" ")[0]}</h2><p>Your {roleNames[user.role.slug] ?? user.role.name.toLowerCase()} overview for Daystar Residence.</p></div><button className="admin-secondary" onClick={() => void refresh()}>↻ Refresh</button></div>
    {error && <div className="admin-alert admin-alert-error">{error}</div>}
    {loading ? <Loading /> : <div className="admin-metric-grid">{cards.map(([label, value]) => <article className="admin-metric" key={String(label)}><span>{label}</span><b>{value}</b><small>Daystar Residence</small></article>)}</div>}
    <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">SECURITY & OPERATIONS</p><h2>Recent incidents</h2></div><Link to="/admin/incidents">View incidents →</Link></div>{metrics?.recent_incidents?.length ? <DataTable rows={metrics.recent_incidents} columns={["reference", "title", "severity", "status", "created_at"]} /> : <EmptyState message="No recent incidents recorded." />}</section>
  </section>;
}

const specialActions: Record<string, string[]> = {
  visitors: ["check-in", "check-out", "history"],
  allocations: ["transfer", "vacate"],
  "maintenance-requests": ["update-status", "history"],
  incidents: ["update-status", "history"],
  residents: ["documents"],
};

function ResourcePage({ resource, user }: { resource: string; user: SafeStayUser }) {
  const title = moduleNames[resource] ?? resource;
  const location = useLocation();
  const filters = new URLSearchParams(location.search);
  const blockFilter = resource === "rooms" ? filters.get("accommodation_block_id") : null;
  const roomFilter = resource === "beds" ? filters.get("room_id") : null;
  const [search, setSearch] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [editing, setEditing] = useState<Row | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [actionRow, setActionRow] = useState<Row | null>(null);
  const [history, setHistory] = useState<unknown[] | null>(null);
  const [documentsResident, setDocumentsResident] = useState<number | null>(null);
  const [documentBusy, setDocumentBusy] = useState(false);
  const { data, loading, error: loadError, refresh } = useApi(
    () => resourcesApi.list<Row>(resource, {
      search,
      page: pageNumber,
      per_page: 12,
      ...(blockFilter ? { accommodation_block_id: blockFilter } : {}),
      ...(roomFilter ? { room_id: roomFilter } : {}),
    }),
    [resource, search, pageNumber, blockFilter, roomFilter],
  );
  const fields = (fieldSets[resource] ?? []).map((field) =>
    resource === "users" && field.name === "role" && user.role.slug !== "admin"
      ? { ...field, options: field.options?.filter((role) => role !== "admin") }
      : field,
  );
  const rows = data?.data ?? [];
  const editable = ["admin", "manager"].includes(user.role.slug) || (resource === "visitors" && ["receptionist", "security"].includes(user.role.slug)) || (resource === "incidents" && user.role.slug === "security");
  const canCreate = editable && resource !== "users";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      const value = String(form.get(field.name) ?? "").trim();
      if (!value) continue;
      if (field.type === "number") payload[field.name] = Number(value);
      else if (field.name === "line_items") {
        try { payload[field.name] = JSON.parse(value); } catch { setError("Line items must be valid JSON."); setBusy(false); return; }
      } else payload[field.name] = value;
    }
    try {
      if (resource === "users") {
        const result = await resourcesApi.create<{ invitation: Row; token: string }>("users", payload);
        setMessage(`Invitation created. One-time token: ${result.token}`);
      } else if (editing) {
        await resourcesApi.update(resource, editing.id, payload);
        setMessage(`${title} record updated.`);
      } else {
        await resourcesApi.create(resource, payload);
        setMessage(`${title} record created.`);
      }
      setShowForm(false); setEditing(null); await refresh();
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function deactivate(row: Row) {
    if (!window.confirm(`Deactivate ${String(row.name ?? row.email ?? "this user")} and revoke their tokens?`)) return;
    try { await resourcesApi.remove(resource, row.id); setMessage("User deactivated."); await refresh(); }
    catch (failure) { setError(apiError(failure)); }
  }

  async function resetCredentials(row: Row) {
    try {
      await resourcesApi.action(`/users/${row.id}/reset-credentials`);
      setMessage(`A credential reset message was sent to ${String(row.email ?? "the user")}.`);
    } catch (failure) { setError(apiError(failure)); }
  }

  async function deleteRecord(row: Row) {
    if (!window.confirm(`Delete ${title.toLowerCase()} record #${row.id}?`)) return;
    try { await resourcesApi.remove(resource, row.id); setMessage(`${title} record deleted.`); await refresh(); }
    catch (failure) { setError(apiError(failure)); }
  }

  async function performAction(action: string, row: Row, values: Record<string, unknown> = {}) {
    setBusy(true); setError(""); setMessage("");
    try {
      if (action === "history") {
        const endpoint = resource === "visitors" ? `/visitors/${row.id}/logs` : `/${resource}/${row.id}/updates`;
        const result = unwrap(await api.get<{ data: PageResult<Row> }>(endpoint));
        setHistory(result.data);
      } else if (action === "documents") {
        const response = unwrap(await api.get<{ data: Row[] }>(`/residents/${row.id}/documents`));
        setDocumentsResident(row.id);
        setHistory(response);
      } else if (action === "check-in" || action === "check-out" || action === "vacate" || action === "transfer") {
        const singular = resource === "allocations" ? "allocations" : "visitors";
        await resourcesApi.action(`/${singular}/${row.id}/${action}`, values);
        setMessage(`${action.replace("-", " ")} completed.`); await refresh();
      } else if (action === "update-status") {
        const endpoint = resource === "incidents" ? `/incidents/${row.id}/updates` : `/maintenance-requests/${row.id}/updates`;
        await resourcesApi.action(endpoint, values);
        setMessage("Status update saved to the history."); setActionRow(null); await refresh();
      }
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function uploadResidentDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (documentsResident === null) return;
    const form = new FormData(event.currentTarget);
    setDocumentBusy(true); setError("");
    try {
      await api.post(`/residents/${documentsResident}/documents`, form, { headers: { "Content-Type": "multipart/form-data" } });
      const response = unwrap(await api.get<{ data: Row[] }>(`/residents/${documentsResident}/documents`));
      setHistory(response);
    } catch (failure) { setError(apiError(failure)); }
    finally { setDocumentBusy(false); }
  }

  async function downloadResidentDocument(document: Row) {
    try {
      const response = await api.get(`/resident-documents/${document.id}`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const anchor = window.document.createElement("a");
      anchor.href = url; anchor.download = String(document.original_name ?? "resident-document"); anchor.click();
      URL.revokeObjectURL(url);
    } catch (failure) { setError(apiError(failure)); }
  }

  async function deleteResidentDocument(document: Row) {
    try {
      await api.delete(`/resident-documents/${document.id}`);
      if (documentsResident !== null) setHistory(unwrap(await api.get<{ data: Row[] }>(`/residents/${documentsResident}/documents`)));
    } catch (failure) { setError(apiError(failure)); }
  }

  if (!fields.length && resource !== "notifications" && resource !== "reports") return <section className="admin-content"><div className="admin-alert admin-alert-error">This module is not configured in the API client.</div></section>;

  const columns = useMemo(() => {
    if (rows.length === 0) return [];
    const exclude = ["tenant_id", "password", "remember_token", "updated_at", "settings", "metadata", "line_items"];
    const preferred = resource === "users" ? ["id", "name", "email", "role", "status", "last_login_at"] : resource === "residents" ? ["id", "resident_number", "first_name", "last_name", "email", "phone", "status"] : ["id", ...fields.map((field) => field.name), "status", "priority", "severity", "amount", "balance", "method", "created_at"];
    const keys = Object.keys(rows[0]).filter((key) => !exclude.includes(key));
    return [...new Set(preferred.filter((key) => keys.includes(key)).concat(keys.slice(0, 6)))].slice(0, 7);
  }, [rows, resource, fields]);

  return <section className="admin-content">
    <div className="admin-toolbar"><div><p className="admin-muted">Live records from the Daystar Residence database.</p><label className="admin-search">⌕ <input value={search} onChange={(event) => { setSearch(event.target.value); setPageNumber(1); }} placeholder={`Search ${title.toLowerCase()}…`} /></label></div>{canCreate || resource === "users" && ["admin", "manager"].includes(user.role.slug) ? <button className="admin-primary" onClick={() => { setEditing(null); setShowForm(true); setError(""); }}>＋ {resource === "users" ? "Invite user" : `Add ${title.toLowerCase().replace(/s$/, "")}`}</button> : null}</div>
    {message && <div className="admin-alert admin-alert-success">{message}</div>}
    {(error || loadError) && <div className="admin-alert admin-alert-error">{error || loadError}</div>}
    {loading ? <Loading /> : rows.length ? <>
      <DataTable rows={rows} columns={columns} actions={(row) => <div className="admin-row-actions">
        {resource === "rooms" && <Link className="admin-secondary" to={`/admin/beds?room_id=${row.id}`}>Beds</Link>}
        {!["users", "allocations", "invoices", "payments", "incidents"].includes(resource) && ["admin", "manager"].includes(user.role.slug) && <><button onClick={() => { setEditing(row); setShowForm(true); }}>Edit</button><button className="danger-text" onClick={() => void deleteRecord(row)}>Delete</button></>}
        {resource === "users" && ["admin", "manager"].includes(user.role.slug) && <><button onClick={() => { setEditing(row); setShowForm(true); }}>Edit</button><button onClick={() => void resetCredentials(row)}>Reset credentials</button><button className="danger-text" onClick={() => void deactivate(row)}>Deactivate</button></>}
        {(specialActions[resource] ?? []).map((action) => <button key={action} disabled={busy} onClick={() => action === "history" || action === "documents" ? void performAction(action, row) : setActionRow({ ...row, __action: action })}>{action.replace("-", " ")}</button>)}
      </div>} />
      <div className="admin-pagination"><span>{data?.total ?? rows.length} records · page {data?.current_page ?? 1} of {data?.last_page ?? 1}</span><div><button disabled={pageNumber <= 1} onClick={() => setPageNumber((current) => current - 1)}>Previous</button><button disabled={pageNumber >= (data?.last_page ?? 1)} onClick={() => setPageNumber((current) => current + 1)}>Next</button></div></div>
    </> : <EmptyState message={`No ${title.toLowerCase()} records yet.`} />}

    {showForm && <Modal title={editing ? `Update ${title}` : resource === "users" ? "Invite staff member" : `Add ${title}`} onClose={() => { setShowForm(false); setEditing(null); }}>
      {resource === "users" && <p className="admin-muted">The user activates their account through an invitation. No password is created here.</p>}
      <form className="admin-form-grid" onSubmit={save}>{fields.map((field) => <FieldInput key={field.name} field={field} initial={editing?.[field.name] ?? (resource === "rooms" && field.name === "accommodation_block_id" ? blockFilter : resource === "beds" && field.name === "room_id" ? roomFilter : undefined)} />)}<div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="admin-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : resource === "users" ? "Create invitation" : "Create record"}</button></div></form>
    </Modal>}

    {actionRow && <WorkflowModal resource={resource} row={actionRow} busy={busy} onClose={() => setActionRow(null)} onSubmit={(values) => void performAction(String(actionRow.__action), actionRow, values)} />}
    {history && <Modal title={documentsResident === null ? "Record history" : "Resident documents"} onClose={() => { setHistory(null); setDocumentsResident(null); }}>
      {documentsResident === null ? <pre className="admin-json">{JSON.stringify(history, null, 2)}</pre> : <>
        {user.role.slug !== "resident" && <form className="admin-document-upload" onSubmit={(event) => void uploadResidentDocument(event)}><label>Document type<input name="document_type" required placeholder="identity, agreement, medical" /></label><label>File<input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" required /></label><button className="admin-primary" disabled={documentBusy}>{documentBusy ? "Uploading…" : "Upload document"}</button></form>}
        <div className="admin-documents-list">{(history as Row[]).map((document) => <article key={document.id}><div><b>{String(document.original_name ?? "Resident document")}</b><small>{String(document.document_type ?? "Document")}</small></div><button onClick={() => void downloadResidentDocument(document)}>Download</button>{user.role.slug !== "resident" && <button className="danger-text" onClick={() => void deleteResidentDocument(document)}>Delete</button>}</article>)}{history.length === 0 && <EmptyState message="No documents on file." />}</div>
      </>}
    </Modal>}
  </section>;
}

function FieldInput({ field, initial }: { field: Field; initial?: unknown }) {
  const value = initial === null || initial === undefined ? "" : typeof initial === "object" ? JSON.stringify(initial) : String(initial);
  return <label className={field.type === "textarea" ? "admin-field admin-field-wide" : "admin-field"}>{field.label}{field.type === "textarea" ? <textarea name={field.name} defaultValue={value} required={field.required} placeholder={field.placeholder} rows={3} /> : field.type === "select" ? <select name={field.name} defaultValue={value} required={field.required}><option value="">Choose…</option>{field.options?.map((option) => <option value={option} key={option}>{roleNames[option] ?? option}</option>)}</select> : <input name={field.name} type={field.type ?? "text"} defaultValue={value} required={field.required} placeholder={field.placeholder} />}</label>;
}

function WorkflowModal({ resource, row, busy, onClose, onSubmit }: { resource: string; row: Row; busy: boolean; onClose: () => void; onSubmit: (values: Record<string, unknown>) => void }) {
  const action = String(row.__action);
  let fields: Field[] = [];
  if (action === "transfer") fields = [{ name: "bed_id", label: "Destination available bed ID", type: "number", required: true }, { name: "notes", label: "Transfer notes" }];
  else if (action === "update-status" && resource === "incidents") fields = [{ name: "status", label: "Status", type: "select", required: true, options: ["reported", "investigating", "resolved", "closed"] }, { name: "security_note", label: "Security note", type: "textarea" }, { name: "resolution_note", label: "Resolution", type: "textarea" }];
  else if (action === "update-status") fields = [{ name: "status", label: "Status", type: "select", required: true, options: ["open", "assigned", "in_progress", "resolved", "closed"] }, { name: "assigned_to", label: "Assigned user ID", type: "number" }, { name: "message", label: "Update note", type: "textarea" }];
  return <Modal title={`${action.replaceAll("-", " ")} · ${String(row.name ?? row.title ?? `#${row.id}`)}`} onClose={onClose}><form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); const payload: Record<string, unknown> = Object.fromEntries(new FormData(event.currentTarget).entries()); for (const field of fields) if (field.type === "number" && payload[field.name]) payload[field.name] = Number(payload[field.name]); onSubmit(payload); }}>{fields.map((field) => <FieldInput field={field} key={field.name} />)}<div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={onClose}>Cancel</button><button className="admin-primary" disabled={busy}>{busy ? "Working…" : "Confirm"}</button></div></form></Modal>;
}

function ReportsPage() {
  const [report, setReport] = useState("occupancy");
  const { data, loading, error } = useApi(() => resourcesApi.report<unknown>(report), [report]);
  return <section className="admin-content"><div className="admin-toolbar"><p className="admin-muted">Tenant-scoped live summaries from the reporting API.</p><select className="admin-select" value={report} onChange={(event) => setReport(event.target.value)}>{["occupancy", "revenue", "maintenance", "residents", "visitors", "incidents"].map((item) => <option key={item}>{item}</option>)}</select></div>{error && <div className="admin-alert admin-alert-error">{error}</div>}{loading ? <Loading /> : <pre className="admin-json">{JSON.stringify(data, null, 2)}</pre>}</section>;
}

function NotificationsPage() {
  const { data, loading, error, refresh } = useApi(() => resourcesApi.notifications<Row>());
  const [marking, setMarking] = useState<number | string | null>(null);
  async function markRead(id: number | string) { setMarking(id); try { await api.patch(`/notifications/${id}/read`); await refresh(); } catch { /* Error is retried by refreshing the inbox. */ } finally { setMarking(null); } }
  return <section className="admin-content">{error && <div className="admin-alert admin-alert-error">{error}</div>}{loading ? <Loading /> : <div className="admin-panel">{(data?.data ?? []).map((item) => { const details = item.data as Record<string, unknown> | undefined; return <article className="admin-notification" key={String(item.id)}><div><b>{formatValue(details?.title)}</b><p>{formatValue(details?.message)}</p><small>{formatValue(item.created_at)}</small></div>{!item.read_at && <button onClick={() => void markRead(String(item.id))} disabled={marking === item.id}>Mark read</button>}</article>; })}{!data?.data?.length && <EmptyState message="No in-app notifications." />}</div>}</section>;
}

function DataTable({ rows, columns, actions }: { rows: Row[]; columns: string[]; actions?: (row: Row) => React.ReactNode }) {
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll("_", " ")}</th>)}{actions && <th>Actions</th>}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{columns.map((column) => { const value = column === "role" ? (row.role as { name?: string } | undefined)?.name : row[column]; return <td key={column}>{column === "status" || column === "priority" || column === "severity" ? <span className="admin-status">{formatValue(value)}</span> : formatValue(value)}</td>; })}{actions && <td>{actions(row)}</td>}</tr>)}</tbody></table></div>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-label={title}><div className="admin-modal-heading"><h2>{title}</h2><button aria-label="Close" onClick={onClose}>×</button></div>{children}</section></div>;
}

function Loading() { return <div className="admin-loading"><span className="admin-spinner" />Loading from API…</div>; }
function EmptyState({ message }: { message: string }) { return <div className="admin-empty">{message}</div>; }

export function AdminPortal() {
  return <Routes>
    <Route path="login" element={<LoginPage />} />
    <Route path="accept-invitation" element={<AcceptInvitationPage />} />
    <Route path="*" element={<ProtectedAdmin>{(user) => <AdminLayout user={user} />}</ProtectedAdmin>} />
  </Routes>;
}

export function SafeStayAuthShell({ children }: { children: React.ReactNode }) {
  return <ProtectedAdmin>{() => <>{children}</>}</ProtectedAdmin>;
}
