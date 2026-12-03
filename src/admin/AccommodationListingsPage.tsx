import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { accommodationApi, type AccommodationListing } from "../api/accommodationApi";
import { apiError } from "../api/axios";
import { useApi } from "../hooks/useApi";

type ListingForm = {
  title: string;
  description: string;
  cover_image: string;
  location: string;
  category: string;
  monthly_rent: string;
  rent_min: string;
  rent_max: string;
  accommodation_block_id: string;
  gallery: string;
  amenities: string;
  latitude: string;
  longitude: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  google_maps_url: string;
};

const emptyForm: ListingForm = {
  title: "", description: "", cover_image: "", location: "", category: "",
  monthly_rent: "", rent_min: "", rent_max: "", accommodation_block_id: "", gallery: "", amenities: "", latitude: "", longitude: "",
  contact_name: "", contact_phone: "", contact_email: "", google_maps_url: "",
};
const splitLines = (value: string) => value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);

export function AccommodationListingsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AccommodationListing | null>(null);
  const [form, setForm] = useState<ListingForm>(emptyForm);
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [imageListing, setImageListing] = useState<AccommodationListing | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const { data: blocks } = useApi(() => accommodationApi.adminBlocks(), []);
  const { data, loading, error: loadError, refresh } = useApi(
    () => accommodationApi.adminListings({ search, status, page, per_page: 12 }),
    [search, status, page],
  );
  const rows = data?.data ?? [];

  useEffect(() => {
    if (!editing) { setForm(emptyForm); return; }
    setForm({
      title: editing.title,
      description: editing.description ?? "",
      cover_image: editing.cover_image?.startsWith("listings/") ? "" : editing.cover_image ?? "",
      location: editing.location ?? "",
      category: editing.category ?? "",
      monthly_rent: editing.monthly_rent === null ? "" : String(editing.monthly_rent),
      rent_min: editing.rent_min === null ? "" : String(editing.rent_min),
      rent_max: editing.rent_max === null ? "" : String(editing.rent_max),
      accommodation_block_id: editing.accommodation_block_id ? String(editing.accommodation_block_id) : "",
      gallery: editing.gallery.join("\n"),
      amenities: editing.amenities.join("\n"),
      latitude: editing.latitude === null ? "" : String(editing.latitude),
      longitude: editing.longitude === null ? "" : String(editing.longitude),
      contact_name: editing.contact_name ?? "",
      contact_phone: editing.contact_phone ?? "",
      contact_email: editing.contact_email ?? "",
      google_maps_url: editing.google_maps_url ?? "",
    });
  }, [editing]);

  function openCreate() { setEditing(null); setForm(emptyForm); setError(""); setModal(true); }
  function openEdit(row: AccommodationListing) { setEditing(row); setError(""); setModal(true); }
  function updateField(field: keyof ListingForm, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const payload: Record<string, unknown> = {
      title: form.title,
      description: form.description || null,
      cover_image: form.cover_image || null,
      location: form.location || null,
      category: form.category || null,
      monthly_rent: form.monthly_rent ? Number(form.monthly_rent) : null,
      rent_min: form.rent_min ? Number(form.rent_min) : null,
      rent_max: form.rent_max ? Number(form.rent_max) : null,
      accommodation_block_id: form.accommodation_block_id ? Number(form.accommodation_block_id) : null,
      gallery: splitLines(form.gallery),
      amenities: splitLines(form.amenities),
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      contact_name: form.contact_name || null,
      contact_phone: form.contact_phone || null,
      contact_email: form.contact_email || null,
      google_maps_url: form.google_maps_url || null,
    };
    try {
      await accommodationApi.saveListing(payload, editing?.id);
      setMessage(editing ? "Listing updated." : "Listing created as a draft.");
      setModal(false); setEditing(null); await refresh();
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function setPublished(row: AccommodationListing) {
    setBusy(true); setError(""); setMessage("");
    try {
      const shouldPublish = row.status !== "published";
      const saved = await accommodationApi.setPublished(row.id, shouldPublish);
      if (shouldPublish) {
        const publicListings = await accommodationApi.publicListings();
        if (saved.status !== "published" || !publicListings.some((listing) => listing.id === row.id)) {
          throw new Error("The listing was saved, but the public listings API is not returning it yet. Refresh the page and check the public residence configuration.");
        }
      }
      setMessage(shouldPublish ? "Listing is published and visible in the landing page listings." : "Listing unpublished.");
      await refresh();
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function remove(row: AccommodationListing) {
    if (!window.confirm(`Delete “${row.title}” and remove it from public listings?`)) return;
    setBusy(true); setError("");
    try { await accommodationApi.deleteListing(row.id); setMessage("Listing deleted."); await refresh(); }
    catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function uploadImages() {
    if (!imageListing || (!coverFile && !galleryFiles.length)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await accommodationApi.uploadImages(imageListing.id, coverFile, galleryFiles);
      setMessage(`Images saved for ${imageListing.title}.`); setImageListing(null); setCoverFile(null); setGalleryFiles([]); await refresh();
    } catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  async function deleteImage(row: AccommodationListing, imageId: number) {
    setBusy(true); setError("");
    try { await accommodationApi.deleteImage(row.id, imageId); await refresh(); }
    catch (failure) { setError(apiError(failure)); }
    finally { setBusy(false); }
  }

  return <section className="admin-content">
    <div className="admin-toolbar"><div><p className="admin-muted">Manage the properties displayed on the public accommodation pages.</p><label className="admin-search">⌕ <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search listings…" /></label><select className="admin-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="pending">Waiting for review</option><option value="published">Published</option><option value="rejected">Needs changes</option><option value="draft">Draft</option></select></div><button className="admin-primary" onClick={openCreate}>＋ Create listing</button></div>
    {message && <div className="admin-alert admin-alert-success">{message}</div>}{(error || loadError) && <div className="admin-alert admin-alert-error">{error || loadError}</div>}
    {loading ? <div className="admin-loading">Loading listings…</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Property</th><th>Location</th><th>Block</th><th>Rooms</th><th>Vacancies</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><div className="listing-admin-property">{row.cover_image_url || row.cover_image ? <img src={row.cover_image_url || row.cover_image || undefined} alt="" /> : <span className="listing-admin-image-empty">⌂</span>}<div><b>{row.title}</b><small>{row.rent_min || row.monthly_rent ? `KES ${Number(row.rent_min ?? row.monthly_rent).toLocaleString("en-KE")}${row.rent_max && Number(row.rent_max) !== Number(row.rent_min ?? row.monthly_rent) ? `–${Number(row.rent_max).toLocaleString("en-KE")}` : ""}/month` : "Rent not specified"}</small></div></div></td><td>{row.location || "—"}</td><td>{row.block?.name ?? "Not assigned"}</td><td>{row.total_rooms}</td><td>{row.available_beds} / {row.total_beds}</td><td><span className={`listing-admin-status ${row.status}`}>{row.status}</span></td><td><div className="admin-row-actions"><button disabled={busy} onClick={() => openEdit(row)}>Edit</button><button disabled={busy} onClick={() => { setImageListing(row); setCoverFile(null); setGalleryFiles([]); }}>Images ({row.images.length})</button>{row.block && <Link className="admin-secondary listing-inventory-link" to={`/admin/rooms?accommodation_block_id=${row.block.id}`}>Inventory</Link>}<button disabled={busy} onClick={() => void setPublished(row)}>{row.status === "published" ? "Unpublish" : "Publish"}</button><button className="danger-text" disabled={busy} onClick={() => void remove(row)}>Delete</button></div></td></tr>)}</tbody></table>{!rows.length && <div className="admin-empty">No accommodation listings yet. Create one and assign it a block to publish.</div>}</div>}
    {data && <div className="admin-pagination"><span>{data.total} listings · page {data.current_page} of {data.last_page}</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button disabled={page >= data.last_page} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>}
    {modal && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-label={editing ? "Edit accommodation listing" : "Create accommodation listing"}><div className="admin-modal-heading"><h2>{editing ? "Edit listing" : "Create accommodation listing"}</h2><button aria-label="Close" onClick={() => setModal(false)}>×</button></div><form className="admin-form-grid" onSubmit={(event) => void save(event)}>
      <label className="admin-field">Title<input required value={form.title} onChange={(event) => updateField("title", event.target.value)} /></label>
      <label className="admin-field">Location<input value={form.location} onChange={(event) => updateField("location", event.target.value)} /></label>
      <label className="admin-field admin-field-wide">Description<textarea rows={3} value={form.description} onChange={(event) => updateField("description", event.target.value)} /></label>
      <label className="admin-field admin-field-wide">Cover image URL<input type="url" placeholder="https://…" value={form.cover_image} onChange={(event) => updateField("cover_image", event.target.value)} /></label>
      <label className="admin-field admin-field-wide">Gallery image URLs<textarea rows={3} placeholder="One URL per line" value={form.gallery} onChange={(event) => updateField("gallery", event.target.value)} /></label>
      <label className="admin-field admin-field-wide">Amenities<textarea rows={2} placeholder="One amenity per line" value={form.amenities} onChange={(event) => updateField("amenities", event.target.value)} /></label>
      <label className="admin-field">Assign block<select value={form.accommodation_block_id} onChange={(event) => updateField("accommodation_block_id", event.target.value)}><option value="">Select a block</option>{(blocks?.data ?? []).map((block) => <option value={block.id} key={block.id}>{block.name} ({block.code})</option>)}</select></label>
      <label className="admin-field">Category<input value={form.category} onChange={(event) => updateField("category", event.target.value)} placeholder="Student accommodation" /></label>
      <label className="admin-field">Monthly rent (KES)<input type="number" min="0" step="0.01" value={form.monthly_rent} onChange={(event) => updateField("monthly_rent", event.target.value)} /></label>
      <label className="admin-field">Rent from (KES)<input type="number" min="0" step="0.01" value={form.rent_min} onChange={(event) => updateField("rent_min", event.target.value)} /></label>
      <label className="admin-field">Rent up to (KES)<input type="number" min="0" step="0.01" value={form.rent_max} onChange={(event) => updateField("rent_max", event.target.value)} /></label>
      <label className="admin-field">Latitude<input type="number" step="any" value={form.latitude} onChange={(event) => updateField("latitude", event.target.value)} /></label>
      <label className="admin-field">Longitude<input type="number" step="any" value={form.longitude} onChange={(event) => updateField("longitude", event.target.value)} /></label>
      <label className="admin-field">Contact name<input value={form.contact_name} onChange={(event) => updateField("contact_name", event.target.value)} /></label>
      <label className="admin-field">Contact phone<input type="tel" value={form.contact_phone} onChange={(event) => updateField("contact_phone", event.target.value)} /></label>
      <label className="admin-field">Contact email<input type="email" value={form.contact_email} onChange={(event) => updateField("contact_email", event.target.value)} /></label>
      <label className="admin-field admin-field-wide">Google Maps location URL<input type="url" placeholder="https://maps.google.com/?q=latitude,longitude" value={form.google_maps_url} onChange={(event) => updateField("google_maps_url", event.target.value)} /></label>
      {error && <div className="admin-alert admin-alert-error admin-field-wide">{error}</div>}
      <div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={() => setModal(false)}>Cancel</button><button className="admin-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create draft"}</button></div>
    </form></section></div>}
    {imageListing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setImageListing(null); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-label={`Images for ${imageListing.title}`}><div className="admin-modal-heading"><h2>Property images · {imageListing.title}</h2><button aria-label="Close" onClick={() => setImageListing(null)}>×</button></div><div className="listing-image-upload"><label className="admin-field">Replace cover image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} /></label><label className="admin-field">Add gallery images<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setGalleryFiles(Array.from(event.target.files ?? []))} /></label><button className="admin-primary" disabled={busy || (!coverFile && !galleryFiles.length)} onClick={() => void uploadImages()}>{busy ? "Uploading…" : "Upload selected images"}</button></div><div className="listing-image-grid">{imageListing.images.map((image) => <article key={image.id}><img src={image.url} alt={`${imageListing.title} gallery`} /><button disabled={busy} className="danger-text" onClick={() => void deleteImage(imageListing, image.id)}>Remove</button></article>)}{!imageListing.images.length && <p className="admin-muted">No gallery images uploaded yet.</p>}</div></section></div>}
  </section>;
}
