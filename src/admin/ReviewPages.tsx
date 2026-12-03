import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { accommodationApi, type AccommodationListing } from "../api/accommodationApi";
import { apiError } from "../api/axios";
import { siteApi, type Enquiry, type ViewingRequest } from "../api/siteApi";
import { useApi } from "../hooks/useApi";
import { AnswerViewing } from "../site/DashboardPage";

const when = (value: string) => new Date(value).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Proposal step 3: the admin checks each landlord listing before it is published. */
export function ListingReviewsPage() {
  const { data, loading, error, refresh } = useApi(() => accommodationApi.adminListings({ status: "pending", per_page: 50 }));
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [rejecting, setRejecting] = useState<AccommodationListing | null>(null);
  const rows = data?.data ?? [];

  async function approve(row: AccommodationListing) {
    setBusy(row.id); setFailure(""); setMessage("");
    try { await siteApi.approveListing(row.id); setMessage(`${row.title} is now live with a verified badge.`); await refresh(); } catch (err) { setFailure(apiError(err)); } finally { setBusy(null); }
  }

  async function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rejecting) return;
    const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    setBusy(rejecting.id); setFailure("");
    try { await siteApi.rejectListing(rejecting.id, note); setMessage(`${rejecting.title} was sent back to the landlord.`); setRejecting(null); await refresh(); } catch (err) { setFailure(apiError(err)); } finally { setBusy(null); }
  }

  return (
    <section className="admin-content">
      {message && <div className="admin-alert admin-alert-success">{message}</div>}
      {(failure || error) && <div className="admin-alert admin-alert-error">{failure || error}</div>}
      {loading ? <div className="admin-loading"><span className="admin-spinner" />Loading…</div> : rows.length === 0 ? <div className="admin-empty">No listings are waiting for review.</div> : (
        <div className="review-grid">
          {rows.map((row) => (
            <article key={row.id} className="review-card">
              <div className="review-photo">{row.cover_image_url ? <img src={row.cover_image_url} alt="" /> : <span>⌂</span>}<small>{row.images.length} photos</small></div>
              <div className="review-body">
                <div className="review-head"><b>{row.title}</b><span className="listing-admin-status">Waiting</span></div>
                <small>{row.category} · {row.location}</small>
                <dl>
                  <div><dt>Rent</dt><dd>KES {Number(row.rent_min ?? row.monthly_rent ?? 0).toLocaleString("en-KE")}{row.rent_max && Number(row.rent_max) !== Number(row.rent_min) ? ` to ${Number(row.rent_max).toLocaleString("en-KE")}` : ""}</dd></div>
                  <div><dt>Rooms</dt><dd>{row.rooms_available ?? 0} free of {row.room_count ?? 0}</dd></div>
                  <div><dt>Landlord</dt><dd>{row.listed_by}</dd></div>
                  <div><dt>Phone</dt><dd>{row.contact_phone ?? "Not given"}</dd></div>
                </dl>
                {row.description && <p>{row.description}</p>}
                {row.amenities.length > 0 && <div className="review-tags">{row.amenities.map((item) => <span key={item}>{item}</span>)}</div>}
                <div className="admin-row-actions">
                  <button className="admin-primary" disabled={busy === row.id} onClick={() => void approve(row)}>Approve</button>
                  <button className="danger-text" disabled={busy === row.id} onClick={() => setRejecting(row)}>Send back</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {rejecting && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRejecting(null); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-label="Send back">
            <div className="admin-modal-heading"><h2>Send back {rejecting.title}</h2><button aria-label="Close" onClick={() => setRejecting(null)}>×</button></div>
            <form className="admin-form-grid" onSubmit={reject}>
              <label className="admin-field admin-field-wide">What should the landlord fix?<textarea name="note" rows={3} required maxLength={500} placeholder="Add clear photos of the rooms" /></label>
              <div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={() => setRejecting(null)}>Cancel</button><button className="admin-primary" disabled={busy === rejecting.id}>Send back</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

const STATE_LABEL: Record<string, string> = { pending: "Waiting", confirmed: "Confirmed", declined: "Declined", cancelled: "Cancelled" };

export function ViewingRequestsPage() {
  const { data, loading, error, refresh } = useApi(() => siteApi.adminViewings());
  const [filter, setFilter] = useState("pending");
  const rows = (data ?? []).filter((row: ViewingRequest) => !filter || row.status === filter);
  return (
    <section className="admin-content">
      <div className="admin-toolbar"><select className="admin-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="pending">Waiting</option><option value="confirmed">Confirmed</option><option value="declined">Declined</option><option value="cancelled">Cancelled</option><option value="">All</option></select></div>
      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {loading ? <div className="admin-loading"><span className="admin-spinner" />Loading…</div> : rows.length === 0 ? <div className="admin-empty">No viewing requests here.</div> : (
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student</th><th>Place</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td><b>{row.student?.name}</b><br /><small>{row.phone || row.student?.phone || row.student?.email}</small></td>
              <td><Link to={`/accommodation/${row.listing_id}`}>{row.listing?.title}</Link><br /><small>{row.listing?.owner_id ? "Landlord answers" : "Residence answers"}</small></td>
              <td>{new Date(`${row.preferred_date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" })}<br /><small style={{ textTransform: "capitalize" }}>{row.preferred_time}</small></td>
              <td><span className="admin-status">{STATE_LABEL[row.status]}</span>{row.response_note && <><br /><small>{row.response_note}</small></>}</td>
              <td><div className="admin-row-actions">{row.status === "pending" && !row.listing?.owner_id ? <AnswerViewing item={row} asAdmin onDone={() => void refresh()} /> : <small>·</small>}</div></td>
            </tr>
          ))}
        </tbody></table></div>
      )}
    </section>
  );
}

export function EnquiriesPage() {
  const { data, loading, error, refresh } = useApi(() => siteApi.adminEnquiries());
  const [open, setOpen] = useState<Enquiry | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!open) return;
    const text = String(new FormData(event.currentTarget).get("reply") ?? "").trim();
    setBusy(true); setFailure("");
    try { await siteApi.replyEnquiry(open.id, text); setOpen(null); await refresh(); } catch (err) { setFailure(apiError(err)); } finally { setBusy(false); }
  }

  return (
    <section className="admin-content">
      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {loading ? <div className="admin-loading"><span className="admin-spinner" />Loading…</div> : !data?.length ? <div className="admin-empty">No messages yet.</div> : (
        <div className="admin-panel">
          {data.map((row) => (
            <article className="admin-notification" key={row.id}>
              <div>
                <b>{row.subject}</b> <span className="admin-status">{row.status === "new" ? "New" : "Answered"}</span>
                <p>{row.message}</p>
                <small>{row.name} · <a href={`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.subject}`)}`}>{row.email}</a>{row.phone ? ` · ${row.phone}` : ""} · {when(row.created_at)}{row.listing ? ` · ${row.listing.title}` : ""}</small>
                {row.reply && <p className="enquiry-reply">{row.reply}</p>}
              </div>
              {row.status === "new" && <button onClick={() => { setOpen(row); setFailure(""); }}>Reply</button>}
            </article>
          ))}
        </div>
      )}
      {open && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(null); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-label="Reply">
            <div className="admin-modal-heading"><h2>Reply to {open.name}</h2><button aria-label="Close" onClick={() => setOpen(null)}>×</button></div>
            {failure && <div className="admin-alert admin-alert-error">{failure}</div>}
            <form className="admin-form-grid" onSubmit={reply}>
              <label className="admin-field admin-field-wide">Reply<textarea name="reply" rows={5} required maxLength={5000} /></label>
              <p className="admin-muted admin-field-wide">Saved here. Send it from your email too: <a href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}>{open.email}</a></p>
              <div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={() => setOpen(null)}>Cancel</button><button className="admin-primary" disabled={busy}>Save reply</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
