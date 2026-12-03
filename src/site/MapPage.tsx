import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { divIcon, latLngBounds } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { AccommodationListing } from "../api/accommodationApi";
import { FilterBar, useFilters } from "./FindPage";
import { ListingPhoto } from "./ListingCard";
import { Icon } from "./icons";
import { applyFilters, availability, CAMPUS, fmt, rent } from "./listing";
import { useSite } from "./SiteContext";

function priceIcon(listing: AccommodationListing, active: boolean) {
  const price = rent(listing);
  const label = price === null ? "View" : price >= 10000 ? `${Math.round(price / 1000)}k` : `${(price / 1000).toFixed(1)}k`;
  return divIcon({ className: "", html: `<span class="ss-pin ${active ? "is-active" : ""}">${label}</span>`, iconSize: [52, 28], iconAnchor: [26, 28] });
}

const campusIcon = divIcon({ className: "", html: '<span class="ss-pin ss-pin-campus">Campus</span>', iconSize: [70, 28], iconAnchor: [35, 28] });

function Fly({ focus, points }: { focus: AccommodationListing | null; points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (focus && focus.latitude !== null && focus.longitude !== null) map.flyTo([focus.latitude, focus.longitude], 16, { duration: 0.6 });
  }, [focus, map]);
  useEffect(() => {
    if (points.length) map.fitBounds(latLngBounds([CAMPUS, ...points]).pad(0.15), { maxZoom: 15 });
    // Only refit when the set of places changes, not when focus changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length, map]);
  return null;
}

export function MapPage() {
  const { listings } = useSite();
  const [filters, update] = useFilters();
  const visible = useMemo(() => applyFilters(listings, filters), [listings, filters]);
  const mapped = visible.filter((item) => item.latitude !== null && item.longitude !== null);
  const points = mapped.map((item) => [item.latitude!, item.longitude!] as [number, number]);
  const [focus, setFocus] = useState<AccommodationListing | null>(null);

  return (
    <main className="ss-page ss-page-wide">
      <header className="ss-page-head">
        <h1>Accommodation map</h1>
        <p>Every verified place around the Athi River campus</p>
      </header>
      <FilterBar filters={filters} update={update} count={mapped.length} />
      <div className="ss-mapwrap">
        <aside className="ss-maplist" aria-label="Places on the map">
          {mapped.map((item) => {
            const price = rent(item);
            return (
              <button key={item.id} className={`ss-maprow ${focus?.id === item.id ? "is-active" : ""}`} onClick={() => setFocus(item)}>
                <ListingPhoto listing={item} className="ss-maprow-photo" />
                <span className="ss-maprow-text">
                  <b>{item.title}</b>
                  <small>{item.travel_time ?? item.distance ?? item.category}</small>
                  <small className={`ss-avail-text ss-avail-${availability(item).tone}`}>{availability(item).label}</small>
                </span>
                <span className="ss-maprow-price">{price === null ? "Ask" : `KES ${fmt(price)}`}</span>
              </button>
            );
          })}
          {!mapped.length && <p className="ss-empty">No places match these filters.</p>}
        </aside>
        <div className="ss-map">
          <MapContainer center={CAMPUS} zoom={14} scrollWheelZoom className="ss-leaflet">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Fly focus={focus} points={points} />
            <Marker position={CAMPUS} icon={campusIcon}><Popup><b>Daystar University</b><br />Athi River Campus gate</Popup></Marker>
            {mapped.map((item) => (
              <Marker key={item.id} position={[item.latitude!, item.longitude!]} icon={priceIcon(item, focus?.id === item.id)} eventHandlers={{ click: () => setFocus(item) }}>
                <Popup>
                  <div className="ss-popup">
                    <b>{item.title}</b>
                    <span>{item.category} · {availability(item).label}</span>
                    <Link to={`/accommodation/${item.id}`}>View details <Icon.Arrow size={14} /></Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </main>
  );
}
