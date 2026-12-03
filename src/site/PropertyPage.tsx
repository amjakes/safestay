import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { accommodationApi } from "../api/accommodationApi";
import { apiError } from "../api/axios";
import { siteApi } from "../api/siteApi";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../hooks/useAuth";
import { ListingCard, ListingPhoto, SaveButton, VerifiedBadge } from "./ListingCard";
import { Icon, facilityIcon } from "./icons";
import { availability, distanceLine, photos, rentLabel } from "./listing";
import { Modal } from "./Modal";
import { useSite } from "./SiteContext";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export function PropertyPage() {
  const { id } = useParams();
  const { listings, notify } = useSite();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cached = listings.find((item) => String(item.id) === id) ?? null;
  const { data, loading, error } = useApi(() => accommodationApi.publicVacancies(id ?? ""), [id]);
  const listing = data ?? cached;
  const [photoIndex, setPhotoIndex] = useState(0);
  const [viewingOpen, setViewingOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  if (!listing && loading) return <main className="ss-page"><div className="ss-loading">Loading…</div></main>;
  if (!listing) return <main className="ss-page"><div className="ss-empty"><b>This place is not available</b><p>{error || "It may have been removed."}</p><Link className="ss-btn ss-btn-primary" to="/find">Browse places</Link></div></main>;

  const gallery = photos(listing);
  const status = availability(listing);
  const similar = listings.filter((item) => item.id !== listing.id && item.category === listing.category).slice(0, 3);

  function openViewing() {
    if (!user) { navigate("/login", { state: { from: location.pathname, note: "Log in as a student to request a viewing" } }); return; }
    if (user.role.slug !== "student") { notify("Viewing requests are made from student accounts"); return; }
    setViewingOpen(true);
  }

  return (
    <main className="ss-page ss-property">
      <nav className="ss-crumbs" aria-label="Breadcrumb"><Link to="/find">Find accommodation</Link><span>›</span><b>{listing.title}</b></nav>

      <section className={`ss-gallery ${gallery.length > 1 ? "has-thumbs" : ""}`}>
        <ListingPhoto listing={listing} src={gallery[photoIndex] ?? null} className="ss-gallery-main" />
        {gallery.length > 1 && (
          <div className="ss-thumbs">
            {gallery.slice(0, 5).map((url, index) => (
              <button key={url} className={index === photoIndex ? "is-active" : ""} onClick={() => setPhotoIndex(index)} aria-label={`Photo ${index + 1}`}>
                <ListingPhoto listing={listing} src={url} />
              </button>
            ))}
          </div>
        )}
        <SaveButton id={listing.id} className="ss-save-lg" />
      </section>

      <div className="ss-property-grid">
        <div className="ss-property-main">
          <span className="ss-card-type">{listing.category ?? "Accommodation"}</span>
          <h1>{listing.title}</h1>
          <p className="ss-card-loc"><Icon.Pin size={16} />{distanceLine(listing)}</p>
          <div className="ss-badges">
            {listing.verified && <VerifiedBadge />}
            <span className={`ss-avail ss-avail-${status.tone}`}>{status.label}</span>
          </div>
          {listing.description && <p className="ss-lead">{listing.description}</p>}

          {listing.amenities.length > 0 && <>
            <h2>Facilities</h2>
            <ul className="ss-facilities">
              {listing.amenities.map((amenity) => { const FacilityIcon = facilityIcon(amenity); return <li key={amenity}><FacilityIcon size={18} />{amenity}</li>; })}
            </ul>
          </>}

          <h2>Availability</h2>
          <div className="ss-facts">
            <div><b>{listing.total_rooms || "·"}</b><span>Rooms</span></div>
            <div><b>{listing.available_beds}</b><span>Free spaces</span></div>
            <div><b>{listing.total_beds ? `${listing.occupancy_rate}%` : "·"}</b><span>Occupied</span></div>
          </div>
          {listing.rooms && listing.rooms.length > 0 && (
            <div className="ss-rooms">
              {listing.rooms.map((room) => (
                <div key={room.id} className="ss-room">
                  <b>Room {room.number}</b><small>{room.room_type}</small>
                  <span className={`ss-avail ss-avail-${room.vacancies ? "open" : "full"}`}>{room.vacancies ? `${room.vacancies} of ${room.capacity} free` : "Full"}</span>
                </div>
              ))}
            </div>
          )}

          {listing.latitude !== null && listing.longitude !== null && <>
            <h2>Location</h2>
            <div className="ss-mini-map">
              <iframe title={`${listing.title} on the map`} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${listing.longitude - 0.006}%2C${listing.latitude - 0.004}%2C${listing.longitude + 0.006}%2C${listing.latitude + 0.004}&layer=mapnik&marker=${listing.latitude}%2C${listing.longitude}`} />
              <a href={listing.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${listing.latitude},${listing.longitude}`} target="_blank" rel="noreferrer">Open in Google Maps <Icon.Arrow size={14} /></a>
            </div>
          </>}
        </div>

        <aside className="ss-book">
          <div className="ss-book-card">
            <p className="ss-book-price"><b>{rentLabel(listing)}</b>{listing.rent_min !== null && <span> / month</span>}</p>
            <p className="ss-muted">{listing.category} · {status.label}</p>
            <button className="ss-btn ss-btn-primary ss-btn-block" onClick={openViewing} disabled={status.tone === "full"}><Icon.Calendar size={18} />Request viewing</button>
            <button className="ss-btn ss-btn-outline ss-btn-block" onClick={() => setContactOpen(true)}><Icon.Phone size={18} />Contact provider</button>
            <p className="ss-book-note">{listing.verified ? <><Icon.Verified size={14} /> Listed by {listing.listed_by}, checked by SafeStay</> : <>Listed by {listing.listed_by}</>}</p>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="ss-section ss-section-flush">
          <div className="ss-section-head"><h2>Similar places</h2></div>
          <div className="ss-grid">{similar.map((item) => <ListingCard key={item.id} listing={item} />)}</div>
        </section>
      )}

      {viewingOpen && <ViewingModal listingId={listing.id} title={listing.title} onClose={() => setViewingOpen(false)} />}
      {contactOpen && <ContactModal listing={listing} onClose={() => setContactOpen(false)} />}
    </main>
  );
}

function ViewingModal({ listingId, title, onClose }: { listingId: number; title: string; onClose: () => void }) {
  const { user } = useAuth();
  const [date, setDate] = useState(today());
  const [time, setTime] = useState("afternoon");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await siteApi.requestViewing(listingId, { preferred_date: date, preferred_time: time, phone: phone || undefined, message: message || undefined });
      setDone(true);
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  if (done) return (
    <Modal title="Request sent" onClose={onClose}>
      <div className="ss-done"><Icon.Check size={28} /><p>The provider will confirm or suggest another time.</p><Link className="ss-btn ss-btn-primary" to="/dashboard?tab=viewings">Track in dashboard</Link></div>
    </Modal>
  );
  return (
    <Modal title="Request a viewing" subtitle={title} onClose={onClose}>
      <form className="ss-form" onSubmit={submit}>
        {error && <p className="ss-alert">{error}</p>}
        <div className="ss-form-row">
          <label>Date<input type="date" min={today()} value={date} onChange={(event) => setDate(event.target.value)} required /></label>
          <label>Time<select value={time} onChange={(event) => setTime(event.target.value)}><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label>
        </div>
        <label>Phone<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07XX XXX XXX" /></label>
        <label>Message<textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value)} maxLength={1000} placeholder="Optional" /></label>
        <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
      </form>
    </Modal>
  );
}

function ContactModal({ listing, onClose }: { listing: { id: number; title: string; contact_name: string | null; contact_phone: string | null; contact_email: string | null }; onClose: () => void }) {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hasDirect = Boolean(listing.contact_phone || listing.contact_email);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await siteApi.sendEnquiry({ name: String(form.get("name")), email: String(form.get("email")), phone: String(form.get("phone") || "") || undefined, subject: `About ${listing.title}`, message: String(form.get("message")), listing_id: listing.id });
      setSent(true);
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  return (
    <Modal title="Contact provider" subtitle={listing.title} onClose={onClose}>
      {hasDirect && (
        <div className="ss-contact-direct">
          {listing.contact_name && <p className="ss-muted">{listing.contact_name}</p>}
          {listing.contact_phone && <a className="ss-btn ss-btn-primary ss-btn-block" href={`tel:${listing.contact_phone}`}><Icon.Phone size={18} />Call {listing.contact_phone}</a>}
          {listing.contact_phone && <a className="ss-btn ss-btn-outline ss-btn-block" href={`https://wa.me/${listing.contact_phone.replace(/[^\d]/g, "").replace(/^0/, "254")}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          {listing.contact_email && <a className="ss-btn ss-btn-outline ss-btn-block" href={`mailto:${listing.contact_email}`}><Icon.Mail size={18} />{listing.contact_email}</a>}
          <div className="ss-or"><span>or send a message</span></div>
        </div>
      )}
      {sent ? <div className="ss-done"><Icon.Check size={28} /><p>Message sent. We will reply by email.</p></div> : (
        <form className="ss-form" onSubmit={submit}>
          {error && <p className="ss-alert">{error}</p>}
          <div className="ss-form-row">
            <label>Name<input name="name" defaultValue={user?.name ?? ""} required maxLength={120} /></label>
            <label>Email<input name="email" type="email" defaultValue={user?.email ?? ""} required /></label>
          </div>
          <label>Phone<input name="phone" type="tel" defaultValue={user?.phone ?? ""} /></label>
          <label>Message<textarea name="message" rows={3} required maxLength={5000} /></label>
          <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
        </form>
      )}
    </Modal>
  );
}
