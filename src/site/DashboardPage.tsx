import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import type { AccommodationListing } from "../api/accommodationApi";
import { apiError } from "../api/axios";
import { siteApi, type LandlordListingPayload, type ViewingRequest } from "../api/siteApi";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../hooks/useAuth";
import { ListingCard, ListingPhoto } from "./ListingCard";
import { Icon } from "./icons";
import { accountHome } from "./Layout";
import { FACILITIES, ROOM_TYPES, fmt, rent } from "./listing";
import { Modal } from "./Modal";
import { useSite } from "./SiteContext";

const TIME = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" } as const;
const STATUS_TEXT: Record<string, string> = { pending: "Waiting", confirmed: "Confirmed", declined: "Declined", cancelled: "Cancelled" };

function dateLabel(value: string) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" });
}

export function DashboardPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  if (loading) return <main className="ss-page"><div className="ss-loading">Loading…</div></main>;
  if (!user) return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  if (user.role.slug !== "student" && user.role.slug !== "landlord") return <Navigate to={accountHome(user.role.slug)} replace />;

  const isStudent = user.role.slug === "student";
  const tabs = isStudent
    ? [{ id: "saved", label: "Saved", icon: Icon.Heart }, { id: "viewings", label: "Viewings", icon: Icon.Calendar }, { id: "profile", label: "Profile", icon: Icon.User }]
    : [{ id: "listings", label: "My listings", icon: Icon.Home }, { id: "viewings", label: "Viewing requests", icon: Icon.Calendar }, { id: "profile", label: "Profile", icon: Icon.User }];
  const tab = tabs.some((item) => item.id === params.get("tab")) ? params.get("tab")! : tabs[0].id;

  return (
    <main className="ss-page">
      <header className="ss-dash-head">
        <div>
          <span className="ss-kicker ss-kicker-dark">{isStudent ? "Student dashboard" : "Landlord dashboard"}</span>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
        </div>
        {isStudent ? <Link className="ss-btn ss-btn-primary" to="/find"><Icon.Search size={18} />Find a place</Link> : null}
      </header>
      <div className="ss-tabs" role="tablist">
        {tabs.map(({ id, label, icon: TabIcon }) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setParams({ tab: id })}><TabIcon size={16} />{label}</button>)}
      </div>
      {tab === "saved" && <SavedTab />}
      {tab === "viewings" && (isStudent ? <StudentViewings /> : <LandlordViewings />)}
      {tab === "listings" && <LandlordListings />}
      {tab === "profile" && <ProfileTab />}
    </main>
  );
}

function SavedTab() {
  const { savedIds } = useSite();
  const { data, loading, error } = useApi(() => siteApi.saved(), [savedIds.size]);
  const items = (data ?? []).filter((item) => savedIds.has(item.id));
  if (loading && !data) return <div className="ss-loading">Loading…</div>;
  if (error) return <p className="ss-alert">{error}</p>;
  if (!items.length) return <div className="ss-empty"><Icon.Heart size={28} /><b>No saved places yet</b><p>Tap the heart on any place to keep it here.</p><Link className="ss-btn ss-btn-primary" to="/find">Browse places</Link></div>;
  return <div className="ss-grid">{items.map((item) => <ListingCard key={item.id} listing={item} />)}</div>;
}

function ViewingRow({ item, children, who }: { item: ViewingRequest; children?: React.ReactNode; who?: React.ReactNode }) {
  return (
    <article className="ss-viewing">
      <div className="ss-viewing-date"><b>{dateLabel(item.preferred_date).split(" ").slice(1).join(" ")}</b><small>{dateLabel(item.preferred_date).split(" ")[0]} · {TIME[item.preferred_time]}</small></div>
      <div className="ss-viewing-main">
        <Link to={`/accommodation/${item.listing_id}`}><b>{item.listing?.title ?? "Listing"}</b></Link>
        {who}
        {item.message && <p>“{item.message}”</p>}
        {item.response_note && <p className="ss-viewing-note"><Icon.Mail size={14} />{item.response_note}</p>}
      </div>
      <span className={`ss-state ss-state-${item.status}`}>{STATUS_TEXT[item.status]}</span>
      {children && <div className="ss-viewing-actions">{children}</div>}
    </article>
  );
}

function StudentViewings() {
  const { notify } = useSite();
  const { data, loading, error, refresh } = useApi(() => siteApi.myViewings());
  async function cancel(id: number) {
    if (!window.confirm("Cancel this viewing request?")) return;
    try { await siteApi.cancelViewing(id); notify("Viewing cancelled"); await refresh(); } catch (failure) { notify(apiError(failure)); }
  }
  if (loading && !data) return <div className="ss-loading">Loading…</div>;
  if (error) return <p className="ss-alert">{error}</p>;
  if (!data?.length) return <div className="ss-empty"><Icon.Calendar size={28} /><b>No viewings yet</b><p>Open a place and choose Request viewing.</p><Link className="ss-btn ss-btn-primary" to="/find">Browse places</Link></div>;
  return (
    <div className="ss-stack">
      {data.map((item) => (
        <ViewingRow key={item.id} item={item} who={item.listing?.contact_phone && item.status === "confirmed" ? <a className="ss-link" href={`tel:${item.listing.contact_phone}`}><Icon.Phone size={14} />{item.listing.contact_phone}</a> : null}>
          {(item.status === "pending" || item.status === "confirmed") && <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => void cancel(item.id)}>Cancel</button>}
        </ViewingRow>
      ))}
    </div>
  );
}

export function AnswerViewing({ item, asAdmin = false, onDone }: { item: ViewingRequest; asAdmin?: boolean; onDone: () => void }) {
  const [mode, setMode] = useState<"confirmed" | "declined" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!mode) return;
    setBusy(true); setError("");
    try { await siteApi.answerViewing(item.id, mode, note, asAdmin); setMode(null); onDone(); } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }
  return <>
    <button className="ss-btn ss-btn-primary ss-btn-sm" onClick={() => setMode("confirmed")}>Confirm</button>
    <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => setMode("declined")}>Decline</button>
    {mode && (
      <Modal title={mode === "confirmed" ? "Confirm viewing" : "Decline viewing"} subtitle={`${item.student?.name ?? "Student"} · ${dateLabel(item.preferred_date)}, ${TIME[item.preferred_time]}`} onClose={() => setMode(null)}>
        <form className="ss-form" onSubmit={send}>
          {error && <p className="ss-alert">{error}</p>}
          <label>Note to the student<textarea autoFocus rows={3} value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder={mode === "confirmed" ? "Meet at the gate at 2pm" : "Fully booked this week"} /></label>
          <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Saving…" : mode === "confirmed" ? "Confirm" : "Decline"}</button>
        </form>
      </Modal>
    )}
  </>;
}

function LandlordViewings() {
  const { data, loading, error, refresh } = useApi(() => siteApi.landlordViewings());
  if (loading && !data) return <div className="ss-loading">Loading…</div>;
  if (error) return <p className="ss-alert">{error}</p>;
  if (!data?.length) return <div className="ss-empty"><Icon.Calendar size={28} /><b>No viewing requests yet</b><p>Requests from students appear here once a listing is live.</p></div>;
  return (
    <div className="ss-stack">
      {data.map((item) => (
        <ViewingRow key={item.id} item={item} who={item.student && <span className="ss-viewing-who"><Icon.User size={14} />{item.student.name}{(item.phone || item.student.phone) && <a href={`tel:${item.phone || item.student.phone}`}>{item.phone || item.student.phone}</a>}</span>}>
          {item.status === "pending" && <AnswerViewing item={item} onDone={() => void refresh()} />}
        </ViewingRow>
      ))}
    </div>
  );
}

const LISTING_STATE: Record<string, { label: string; tone: string }> = {
  pending: { label: "Waiting for review", tone: "pending" },
  published: { label: "Live", tone: "confirmed" },
  rejected: { label: "Needs changes", tone: "declined" },
  draft: { label: "Hidden", tone: "cancelled" },
};

function LandlordListings() {
  const { notify, reload } = useSite();
  const { data, loading, error, refresh } = useApi(() => siteApi.landlordListings());
  const [editing, setEditing] = useState<AccommodationListing | "new" | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);

  async function availability(listing: AccommodationListing, value: number) {
    try { await siteApi.setAvailability(listing.id, value); await refresh(); void reload(); } catch (failure) { notify(apiError(failure)); }
  }
  async function upload(listing: AccommodationListing, files: FileList | null) {
    if (!files?.length) return;
    setUploading(listing.id);
    try { await siteApi.uploadLandlordPhotos(listing.id, Array.from(files)); notify("Photos added"); await refresh(); } catch (failure) { notify(apiError(failure)); } finally { setUploading(null); }
  }
  async function remove(listing: AccommodationListing) {
    if (!window.confirm(`Delete ${listing.title}? Students will no longer see it.`)) return;
    try { await siteApi.deleteLandlordListing(listing.id); notify("Listing deleted"); await refresh(); void reload(); } catch (failure) { notify(apiError(failure)); }
  }

  return (
    <>
      <div className="ss-toolbar"><span className="ss-muted">{data?.length ?? 0} listings</span><button className="ss-btn ss-btn-primary" onClick={() => setEditing("new")}><Icon.Plus size={18} />Add listing</button></div>
      {error && <p className="ss-alert">{error}</p>}
      {loading && !data ? <div className="ss-loading">Loading…</div> : !data?.length ? (
        <div className="ss-empty"><Icon.Home size={28} /><b>No listings yet</b><p>Add your hostel or rental. It goes live after a quick admin check.</p><button className="ss-btn ss-btn-primary" onClick={() => setEditing("new")}>Add listing</button></div>
      ) : (
        <div className="ss-stack">
          {data.map((listing) => {
            const state = LISTING_STATE[listing.status] ?? LISTING_STATE.draft;
            const price = rent(listing);
            return (
              <article key={listing.id} className="ss-owned">
                <ListingPhoto listing={listing} className="ss-owned-photo" />
                <div className="ss-owned-main">
                  <div className="ss-owned-top"><b>{listing.title}</b><span className={`ss-state ss-state-${state.tone}`}>{state.label}</span></div>
                  <small className="ss-muted">{listing.category} · {listing.location} · {price === null ? "Rent on request" : `KES ${fmt(price)}`}</small>
                  {listing.status === "rejected" && listing.review_note && <p className="ss-review-note"><b>Admin note:</b> {listing.review_note}</p>}
                  <div className="ss-owned-actions">
                    <label className="ss-stepper">Free rooms
                      <button onClick={() => void availability(listing, Math.max(0, (listing.rooms_available ?? 0) - 1))} disabled={(listing.rooms_available ?? 0) <= 0} aria-label="One fewer">−</button>
                      <b>{listing.rooms_available ?? 0}</b><span>/ {listing.room_count ?? 0}</span>
                      <button onClick={() => void availability(listing, Math.min(listing.room_count ?? 0, (listing.rooms_available ?? 0) + 1))} disabled={(listing.rooms_available ?? 0) >= (listing.room_count ?? 0)} aria-label="One more">+</button>
                    </label>
                    <label className="ss-btn ss-btn-ghost ss-btn-sm ss-file"><Icon.Image size={16} />{uploading === listing.id ? "Uploading…" : `Photos (${listing.images.length})`}<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { void upload(listing, event.target.files); event.target.value = ""; }} /></label>
                    <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => setEditing(listing)}><Icon.Edit size={16} />Edit</button>
                    {listing.status === "published" && <Link className="ss-btn ss-btn-ghost ss-btn-sm" to={`/accommodation/${listing.id}`}>View</Link>}
                    <button className="ss-btn ss-btn-ghost ss-btn-sm ss-danger" onClick={() => void remove(listing)} aria-label="Delete"><Icon.Trash size={16} /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {editing && <ListingForm listing={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); notify("Sent for review"); void refresh(); }} />}
    </>
  );
}

function ListingForm({ listing, onClose, onSaved }: { listing: AccommodationListing | null; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState<string[]>(listing?.amenities ?? []);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = (name: string) => setFacilities((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const num = (key: string) => (text(key) === "" ? null : Number(text(key)));
    const payload: LandlordListingPayload = {
      title: text("title"), description: text("description"), location: text("location"), category: text("category"),
      rent_min: Number(text("rent_min")), rent_max: num("rent_max"),
      room_count: Number(text("room_count")), rooms_available: Number(text("rooms_available")),
      distance: text("distance") || undefined, travel_time: text("travel_time") || undefined,
      latitude: num("latitude"), longitude: num("longitude"),
      contact_name: text("contact_name") || undefined, contact_phone: text("contact_phone"), contact_email: text("contact_email") || undefined,
      amenities: facilities,
    };
    if (payload.rooms_available > payload.room_count) { setError("Free rooms cannot be more than total rooms."); return; }
    setBusy(true); setError("");
    try { await siteApi.saveLandlordListing(payload, listing?.id); onSaved(); } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  const extra = facilities.filter((item) => !(FACILITIES as readonly string[]).includes(item));
  return (
    <Modal title={listing ? "Edit listing" : "Add listing"} subtitle={listing ? "Changes are checked again before going live" : "An admin checks it before students can see it"} onClose={onClose} wide>
      <form className="ss-form" onSubmit={submit}>
        {error && <p className="ss-alert">{error}</p>}
        <div className="ss-form-row">
          <label>Name<input name="title" defaultValue={listing?.title} required maxLength={180} placeholder="Sunrise Hostel" /></label>
          <label>Room type<select name="category" defaultValue={listing?.category ?? "Single Rooms"}>{ROOM_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <label>Location<input name="location" defaultValue={listing?.location ?? ""} required maxLength={255} placeholder="Kitengela Road, Athi River" /></label>
        <label>Description<textarea name="description" rows={3} defaultValue={listing?.description ?? ""} required maxLength={5000} /></label>
        <div className="ss-form-row ss-form-row-4">
          <label>Rent from (KES)<input name="rent_min" type="number" min={0} step={100} defaultValue={listing?.rent_min ?? ""} required /></label>
          <label>Rent up to<input name="rent_max" type="number" min={0} step={100} defaultValue={listing?.rent_max ?? ""} /></label>
          <label>Total rooms<input name="room_count" type="number" min={1} defaultValue={listing?.room_count ?? ""} required /></label>
          <label>Free rooms<input name="rooms_available" type="number" min={0} defaultValue={listing?.rooms_available ?? ""} required /></label>
        </div>
        <div className="ss-form-row">
          <label>Distance to campus<input name="distance" defaultValue={listing?.distance ?? ""} placeholder="600 m" maxLength={40} /></label>
          <label>Travel time<input name="travel_time" defaultValue={listing?.travel_time ?? ""} placeholder="6 mins walk" maxLength={80} /></label>
        </div>
        <fieldset className="ss-fieldset">
          <legend>Facilities</legend>
          <div className="ss-facility-chips">
            {[...FACILITIES, ...extra].map((name) => <button type="button" key={name} className={facilities.includes(name) ? "is-on" : ""} aria-pressed={facilities.includes(name)} onClick={() => toggle(name)}>{name}</button>)}
          </div>
          <div className="ss-inline-add">
            <input value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="Other facility" maxLength={120} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (custom.trim()) { toggle(custom.trim()); setCustom(""); } } }} />
            <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => { if (custom.trim()) { toggle(custom.trim()); setCustom(""); } }}>Add</button>
          </div>
        </fieldset>
        <div className="ss-form-row">
          <label>Contact name<input name="contact_name" defaultValue={listing?.contact_name ?? user?.name ?? ""} maxLength={160} /></label>
          <label>Contact phone<input name="contact_phone" type="tel" defaultValue={listing?.contact_phone ?? user?.phone ?? ""} required maxLength={32} /></label>
        </div>
        <label>Contact email<input name="contact_email" type="email" defaultValue={listing?.contact_email ?? ""} /></label>
        <details className="ss-details">
          <summary>Map pin (optional)</summary>
          <p className="ss-muted">In Google Maps, press and hold on the building and copy the two numbers.</p>
          <div className="ss-form-row">
            <label>Latitude<input name="latitude" type="number" step="any" min={-90} max={90} defaultValue={listing?.latitude ?? ""} placeholder="-1.4532" /></label>
            <label>Longitude<input name="longitude" type="number" step="any" min={-180} max={180} defaultValue={listing?.longitude ?? ""} placeholder="36.9654" /></label>
          </div>
        </details>
        <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Sending…" : listing ? "Save and send for review" : "Send for review"}</button>
        {!listing && <p className="ss-muted ss-center">You can add photos once it is saved.</p>}
      </form>
    </Modal>
  );
}

function ProfileTab() {
  const { user, setUser } = useAuth();
  const { notify } = useSite();
  const [params] = useSearchParams();
  const resetting = params.get("reset") === "1";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (resetting) document.getElementById("new-password")?.focus(); }, [resetting]);
  if (!user) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const password = String(form.get("password") ?? "");
    if (password && password !== String(form.get("password_confirmation"))) { setError("The two new passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const updated = await siteApi.updateProfile({
        name: String(form.get("name")).trim(),
        phone: String(form.get("phone") ?? "").trim() || null,
        ...(password ? { password, password_confirmation: password, current_password: String(form.get("current_password") ?? "") } : {}),
      });
      setUser(updated);
      notify(password ? "Profile and password saved" : "Profile saved");
      if (password) element.reset();
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  return (
    <form className="ss-form ss-profile" onSubmit={submit} key={user.id}>
      {resetting && <p className="ss-note">Set a new password for your account.</p>}
      {error && <p className="ss-alert">{error}</p>}
      <div className="ss-form-row">
        <label>Full name<input name="name" defaultValue={user.name} required maxLength={120} /></label>
        <label>Phone<input name="phone" type="tel" defaultValue={user.phone ?? ""} maxLength={32} /></label>
      </div>
      <label>Email<input value={user.email} disabled /></label>
      <fieldset className="ss-fieldset">
        <legend>Change password</legend>
        {!resetting && <label>Current password<input name="current_password" type="password" autoComplete="current-password" /></label>}
        <div className="ss-form-row">
          <label>New password<input id="new-password" name="password" type="password" minLength={8} autoComplete="new-password" required={resetting} /></label>
          <label>Confirm<input name="password_confirmation" type="password" minLength={8} autoComplete="new-password" required={resetting} /></label>
        </div>
      </fieldset>
      <button className="ss-btn ss-btn-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
