import { useState } from "react";
import { Link } from "react-router-dom";
import type { AccommodationListing } from "../api/accommodationApi";
import { Icon, facilityIcon } from "./icons";
import { availability, distanceLine, photos, rent, fmt, HOUSE_PHOTO } from "./listing";
import { useSite } from "./SiteContext";

export function ListingPhoto({ listing, src, className = "" }: { listing: AccommodationListing; src?: string | null; className?: string }) {
  const own = src === undefined ? photos(listing)[0] : src;
  const tries = [own, HOUSE_PHOTO].filter((url): url is string => Boolean(url));
  const [failed, setFailed] = useState(0);
  const url = tries[failed];
  return (
    <div className={`ss-photo ${className}`}>
      {url
        ? <img key={url} src={url} alt={listing.title} loading="lazy" onError={() => setFailed((count) => count + 1)} />
        : <div className="ss-nophoto"><Icon.Home size={30} /></div>}
    </div>
  );
}

export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return <span className="ss-verified" title="Checked by the SafeStay admin"><Icon.Verified size={compact ? 14 : 16} />{compact ? "Verified" : "Verified listing"}</span>;
}

export function SaveButton({ id, className = "" }: { id: number; className?: string }) {
  const { savedIds, toggleSave } = useSite();
  const saved = savedIds.has(id);
  return (
    <button className={`ss-save ${saved ? "is-saved" : ""} ${className}`} onClick={(event) => { event.preventDefault(); void toggleSave(id); }} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save this place"}>
      <Icon.Heart filled={saved} size={18} />
    </button>
  );
}

export function ListingCard({ listing, layout = "grid" }: { listing: AccommodationListing; layout?: "grid" | "row" }) {
  const price = rent(listing);
  const status = availability(listing);
  return (
    <article className={`ss-card ss-card-${layout}`}>
      <Link to={`/accommodation/${listing.id}`} className="ss-card-media" aria-label={listing.title}>
        <ListingPhoto listing={listing} />
        {listing.verified && <VerifiedBadge compact />}
      </Link>
      <SaveButton id={listing.id} />
      <div className="ss-card-body">
        <div className="ss-card-top">
          <span className="ss-card-type">{listing.category ?? "Accommodation"}</span>
          <span className={`ss-avail ss-avail-${status.tone}`}>{status.label}</span>
        </div>
        <h3><Link to={`/accommodation/${listing.id}`}>{listing.title}</Link></h3>
        <p className="ss-card-loc"><Icon.Pin size={14} />{distanceLine(listing)}</p>
        {listing.amenities.length > 0 && (
          <ul className="ss-chips">
            {listing.amenities.slice(0, layout === "row" ? 4 : 3).map((amenity) => {
              const FacilityIcon = facilityIcon(amenity);
              return <li key={amenity}><FacilityIcon size={13} />{amenity}</li>;
            })}
          </ul>
        )}
        <div className="ss-card-foot">
          <p className="ss-price">{price === null ? <span className="ss-muted">Rent on request</span> : <><b>KES {fmt(price)}</b><span>/ month</span></>}</p>
          <Link to={`/accommodation/${listing.id}`} className="ss-btn ss-btn-outline ss-btn-sm">View</Link>
        </div>
      </div>
    </article>
  );
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => <div className="ss-card ss-skeleton" key={index}><div className="ss-card-media" /><div className="ss-card-body"><i /><i /><i /></div></div>)}</>;
}
