import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { accommodationApi } from "../api/accommodationApi";
import { useApi } from "../hooks/useApi";
import "./AccommodationPublic.css";

const fmt = (amount: number | string) => new Intl.NumberFormat("en-KE").format(Number(amount));

export function AccommodationDetail() {
  const { id } = useParams();
  const { data, loading, error } = useApi(() => accommodationApi.publicVacancies(id ?? ""), [id]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (loading) return <main className="public-accommodation-state">Loading accommodation details…</main>;
  if (error || !data) return <main className="public-accommodation-state"><h1>Accommodation unavailable</h1><p>{error || "This listing could not be found."}</p><Link to="/">Return to SafeStay</Link></main>;

  const images = Array.from(new Set([data.cover_image_url ?? data.cover_image, ...(data.gallery_urls ?? data.gallery)].filter((image): image is string => Boolean(image))));
  const mainImage = selectedImage ?? images[0] ?? null;
  const limited = data.available_beds > 0 && data.total_beds > 0 && data.available_beds / data.total_beds < 0.25;
  const badge = data.total_beds === 0 ? "Availability not configured" : data.available_beds === 0 ? "Fully occupied" : limited ? "Limited spaces" : "Vacancies available";
  const statusClass = data.total_beds === 0 || data.available_beds === 0 ? "vacancy-badge-full" : limited ? "vacancy-badge-limited" : "vacancy-badge-open";

  return <div className="site-shell public-accommodation-detail">
    <header className="site-header"><Link className="site-brand accommodation-brand" to="/"><span>Safe<span>Stay</span></span></Link><nav className="site-nav"><Link to="/">Home</Link><Link to="/#available-spaces">Available Spaces</Link></nav><Link className="login-button" to="/admin/login">Staff access</Link></header>
    <main className="accommodation-detail-main">
      <div className="accommodation-detail-breadcrumb"><Link to="/">Home</Link><span>›</span><Link to="/#available-spaces">Available Spaces</Link><span>›</span><b>{data.title}</b></div>
      <section className="accommodation-detail-gallery">
        <div className={`accommodation-detail-cover ${mainImage ? "has-image" : ""}`} style={mainImage ? { backgroundImage: `url("${mainImage}")` } : undefined} role="img" aria-label={`${data.title} property photo`}>{!mainImage && <span>⌂</span>}</div>
        <div className="accommodation-gallery-thumbs">{images.slice(0, 4).map((image) => <button key={image} className={mainImage === image ? "selected" : ""} onClick={() => setSelectedImage(image)} aria-label="Show property photo" style={{ backgroundImage: `url("${image}")` }} />)}{!images.length && <div className="accommodation-empty-gallery">Property photos will appear here when added by the residence admin.</div>}</div>
      </section>
      <div className="accommodation-detail-columns">
        <section className="accommodation-detail-copy">
          <div className="accommodation-detail-title-row"><div><span className="section-kicker">DAYSTAR RESIDENCE · {data.block?.name ?? "ACCOMMODATION"}</span><h1>{data.title}</h1><p>⌖ {data.location || "Location not specified"}</p></div><span className={`vacancy-badge ${statusClass}`}>{badge}</span></div>
          <p className="accommodation-long-description">{data.description || "Residence accommodation managed by SafeStay."}</p>
          <div className="accommodation-vacancy-summary"><article><span>Total rooms</span><b>{data.total_rooms}</b></article><article><span>Total capacity</span><b>{data.total_beds}</b></article><article><span>Occupied spaces</span><b>{data.occupied_beds}</b></article><article><span>Vacancies</span><b>{data.available_beds}</b></article></div>
          <h2>Amenities</h2><div className="accommodation-amenities">{data.amenities.length ? data.amenities.map((amenity) => <span key={amenity}>✓ {amenity}</span>) : <p>No amenities listed yet.</p>}</div>
          <h2>Rooms and available spaces</h2>
          <div className="accommodation-rooms">{data.rooms?.map((room) => <article className="accommodation-room-card" key={room.id}><header><div><b>Room {room.number}</b><small>{room.room_type}</small></div><span className={`vacancy-badge ${room.vacancies === 0 ? "vacancy-badge-full" : room.vacancies < room.capacity / 4 ? "vacancy-badge-limited" : "vacancy-badge-open"}`}>{room.vacancies ? `${room.vacancies} available` : "Fully occupied"}</span></header><p>Capacity: {room.capacity} · Occupied: {room.occupied} · Vacancies: {room.vacancies}</p><div className="accommodation-beds">{room.beds.map((bed) => <span className={`bed-chip ${bed.status === "occupied" ? "occupied" : bed.status === "maintenance" ? "maintenance" : "available"}`} key={bed.id}>{bed.label}: {bed.status === "occupied" ? "Occupied" : bed.status === "maintenance" ? "Maintenance" : "Available"}</span>)}</div></article>)}{!data.rooms?.length && <p className="accommodation-no-rooms">No rooms have been assigned to this listing yet.</p>}</div>
          <h2>Map location</h2>
          {data.latitude !== null && data.longitude !== null ? <div className="accommodation-map"><iframe title={`${data.title} map`} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${data.longitude - 0.005}%2C${data.latitude - 0.005}%2C${data.longitude + 0.005}%2C${data.latitude + 0.005}&layer=mapnik&marker=${data.latitude}%2C${data.longitude}`} /><div><a href={data.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`} target="_blank" rel="noreferrer">Open this property in Google Maps ↗</a><small>{data.latitude}, {data.longitude}</small></div></div> : <p className="accommodation-no-rooms">Property coordinates have not been set.</p>}
        </section>
        <aside className="accommodation-detail-aside"><div className="accommodation-rent-box"><span>Monthly rent</span><b>{data.rent_min || data.monthly_rent ? `KES ${fmt(data.rent_min ?? data.monthly_rent!)}${data.rent_max && Number(data.rent_max) !== Number(data.rent_min ?? data.monthly_rent) ? `–${fmt(data.rent_max)}` : ""}` : "Contact residence"}</b><small>{data.category || "Student accommodation"}</small></div><div className="accommodation-occupancy-box"><span>Current occupancy</span><b>{data.occupancy_rate}%</b><div className="vacancy-progress"><span style={{ width: `${Math.min(100, data.occupancy_rate)}%` }} /></div><small>{data.available_beds} of {data.total_beds} spaces available</small></div><div className="accommodation-contact-box"><b>Contact information</b>{data.contact_name && <span>{data.contact_name}</span>}{data.contact_phone && <a href={`tel:${data.contact_phone}`}>{data.contact_phone}</a>}{data.contact_email && <a href={`mailto:${data.contact_email}`}>{data.contact_email}</a>}{!data.contact_name && !data.contact_phone && !data.contact_email && <small>Contact details have not been provided.</small>}</div><Link className="request-button accommodation-staff-link" to="/admin/login">Contact the residence</Link></aside>
      </div>
    </main>
  </div>;
}
