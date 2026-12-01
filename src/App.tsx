import { useEffect, useMemo, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { divIcon, latLng } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./MapPage.css";
import "./AccommodationListings.css";
import { AuthProvider } from "./contexts/AuthContext";
import { AdminPortal } from "./admin/AdminPortal";
import { AccommodationDetail } from "./pages/AccommodationDetail";
import { accommodationApi, type AccommodationListing as ApiAccommodationListing } from "./api/accommodationApi";

export type HousingCategory =
  | "Single Rooms"
  | "Bedsitter"
  | "1-Bedroom"
  | "2-Bedroom"
  | "3-Bedroom";
export interface HousingListing {
  id: number | string;
  name: string;
  category: string;
  price?: { min: number; max: number } | null;
  distance?: string;
  travelTime?: string;
  coordinates: [number, number] | null;
  location?: string;
  features?: string[];
  imageUrl?: string | null;
  description?: string | null;
  total_rooms?: number;
  total_beds?: number;
  available_beds?: number;
  occupied_beds?: number;
  occupancy_status?: string;
  gallery?: string[];
}

export const CAMPUS = {
  id: "daystar-campus",
  name: "Daystar Main Campus Gate",
  category: "Main Anchor",
  coordinates: [-1.4525, 36.964] as [number, number],
  location: "Athi River Campus",
} satisfies HousingListing;
const filters = [
  "All",
  "Single Rooms",
  "Bedsitter",
  "1-Bedroom",
  "2-Bedroom",
  "3-Bedroom",
] as const;
type Filter = (typeof filters)[number];
type Page = "home" | "apartments" | "map" | "about";
const fmt = (amount: number) => new Intl.NumberFormat("en-KE").format(amount);

function mapListing(listing: ApiAccommodationListing): HousingListing {
  const rent = listing.rent_min ?? listing.monthly_rent;
  const rentMax = listing.rent_max ?? rent;
  return {
    id: listing.id,
    name: listing.title,
    category: listing.category || "Student accommodation",
    price: rent === null ? null : { min: Number(rent), max: Number(rentMax ?? rent) },
    coordinates: listing.latitude !== null && listing.longitude !== null
      ? [listing.latitude, listing.longitude]
      : null,
    location: listing.location || "Athi River",
    features: listing.amenities,
    imageUrl: listing.cover_image_url ?? listing.cover_image,
    description: listing.description,
    total_rooms: listing.total_rooms,
    total_beds: listing.total_beds,
    available_beds: listing.available_beds,
    occupied_beds: listing.occupied_beds,
    occupancy_status: listing.occupancy_status,
    gallery: listing.gallery_urls,
    distance: listing.distance ?? undefined,
    travelTime: listing.travel_time ?? undefined,
  };
}
function markerIcon(active: boolean, campus = false) {
  return divIcon({
    className: "housing-marker-wrap",
    html: `<span class="housing-marker ${campus ? "campus-marker" : ""} ${active ? "marker-active" : ""}">${campus ? "✦" : '<span class="marker-house">⌂</span>'}</span>`,
    iconSize: [34, 42],
    iconAnchor: [17, 36],
    popupAnchor: [0, -34],
  });
}

function MapMotion({ focus }: { focus: HousingListing | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus?.coordinates)
      map.flyTo(
        latLng(focus.coordinates),
        focus.id === CAMPUS.id ? 15 : focus.distance?.includes("km") ? 14 : 16,
        { duration: 0.7 },
      );
  }, [focus, map]);
  return null;
}

function Navbar({
  page,
  navigate,
  search,
  setSearch,
  onStaffLogin,
}: {
  page: Page;
  navigate: (page: Page) => void;
  search: string;
  setSearch: (value: string) => void;
  onStaffLogin: () => void;
}) {
  const [open, setOpen] = useState(false);
  const links: { label: string; target: Page }[] = [
    { label: "Home", target: "home" },
    { label: "Find Accommodation", target: "apartments" },
    { label: "Map", target: "map" },
    { label: "About", target: "about" },
  ];
  return (
    <header className="site-header">
      <button className="site-brand" onClick={() => navigate("home")}>
        <img className="brand-logo" src="/safestay-logo.png" alt="" />
        <span>
          Safe<span>Stay</span>
        </span>
      </button>
      <button
        className="mobile-menu"
        aria-label="Toggle navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        ☰
      </button>
      <nav
        className={`site-nav ${open ? "site-nav-open" : ""}`}
        aria-label="Main navigation"
      >
        {links.map(({ label, target }) => (
          <button
            key={target}
            className={
              page === target
                ? "site-nav-link nav-selected"
                : "site-nav-link"
            }
            onClick={() => {
              navigate(target);
              setOpen(false);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <label className="header-search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search places"
            aria-label="Search places"
          />
        </label>
        <button className="login-button" onClick={onStaffLogin}>
          Log in
        </button>
        <button className="signup-button" onClick={onStaffLogin}>
          Staff access
        </button>
      </div>
    </header>
  );
}

function BuildingImage({
  large = false,
  src,
}: {
  large?: boolean;
  src?: string;
}) {
  return (
    <div
      className={`building-image ${large ? "building-image-large" : ""}`}
      style={{
        ...(src ? { backgroundImage: `url("${src}")` } : {}),
      }}
      role="img"
      aria-label="Accommodation exterior"
    />
  );
}

function PropertyCard({
  place,
  onOpen,
  horizontal = false,
}: {
  place: HousingListing;
  onOpen: (place: HousingListing) => void;
  horizontal?: boolean;
}) {
  const limited = Boolean(place.total_beds && place.available_beds && place.available_beds / place.total_beds < 0.25);
  const vacancyLabel = place.occupancy_status === "fully_occupied"
    ? "Fully occupied"
    : place.occupancy_status === "unconfigured"
      ? "Availability not configured"
      : limited ? "Limited spaces" : "Vacancies available";
  const vacancyClass = place.occupancy_status === "fully_occupied"
    ? "full"
    : place.occupancy_status === "unconfigured"
      ? "unconfigured"
      : limited ? "limited" : "available";
  return (
    <article
      className={horizontal ? "property-card horizontal-card" : "property-card"}
    >
      <button
        className="property-image-button"
        onClick={() => onOpen(place)}
        aria-label={`View ${place.name}`}
      >
        <BuildingImage src={place.imageUrl ?? undefined} />
      </button>
      <div className="property-card-body">
        <div className="property-card-title-row">
          <div>
            <span className="property-category">{place.category}</span>
            <button className="property-title" onClick={() => onOpen(place)}>
              {place.name}
            </button>
          </div>
          <div className="property-rent">
            {place.price ? <><b>KES {fmt(place.price.min)}</b><small>per month</small></> : <small>Rent on request</small>}
          </div>
        </div>
        <p className="property-location">⌖ {place.location}</p>
        {place.description && <p className="property-card-description">{place.description}</p>}
        <div className="property-tags">
          <span>{place.total_rooms ?? 0} rooms</span>
          <span>{place.total_beds ?? 0} capacity</span>
          <span>{place.available_beds ?? 0} vacancies</span>
        </div>
        <span className={`listing-vacancy-pill ${vacancyClass}`}>{vacancyLabel}</span>
        <button className="view-details" onClick={() => onOpen(place)}>
          View details <span>→</span>
        </button>
      </div>
    </article>
  );
}

function PublicHousingSite() {
  const navigateToRoute = useNavigate();
  const [page, setPage] = useState<Page>("home");
  const [listings, setListings] = useState<HousingListing[]>([]);
  const [listingLoading, setListingLoading] = useState(true);
  const [listingError, setListingError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [focus, setFocus] = useState<HousingListing | null>(CAMPUS);
  const [budget, setBudget] = useState("Any budget");
  const [roomType, setRoomType] = useState("Any room type");
  useEffect(() => {
    let active = true;
    const loadListings = () => {
      accommodationApi.publicListings()
        .then((items) => {
          if (active) {
            setListings(items.map(mapListing));
            setListingError("");
          }
        })
        .catch(() => {
          if (active) setListingError("Accommodation listings are temporarily unavailable. Please refresh the page.");
        })
        .finally(() => { if (active) setListingLoading(false); });
    };
    const reloadWhenVisible = () => {
      if (document.visibilityState === "visible") loadListings();
    };
    loadListings();
    window.addEventListener("focus", reloadWhenVisible);
    document.addEventListener("visibilitychange", reloadWhenVisible);
    return () => {
      active = false;
      window.removeEventListener("focus", reloadWhenVisible);
      document.removeEventListener("visibilitychange", reloadWhenVisible);
    };
  }, []);

  const visible = useMemo(
    () =>
      listings.filter((place) => {
        const categoryMatch = filter === "All" || place.category === filter;
        const searchMatch = `${place.name} ${place.category} ${place.location}`
          .toLowerCase()
          .includes(search.toLowerCase());
        const budgetMatch =
          budget === "Any budget" ||
          (budget === "Under KES 8,000"
            ? (place.price?.min ?? Number.POSITIVE_INFINITY) < 8000
            : budget === "KES 8,000–15,000"
              ? (place.price?.min ?? 0) >= 8000 && (place.price?.min ?? 0) <= 15000
              : (place.price?.min ?? 0) > 15000);
        const roomMatch = roomType === "Any room type" || place.category === roomType;
        return categoryMatch && searchMatch && budgetMatch && roomMatch;
      }),
    [listings, filter, search, budget, roomType],
  );

  const openDetail = (place: HousingListing) => {
    navigateToRoute(`/accommodation/${place.id}`);
  };
  const browse = () => {
    setFilter(roomType === "Any room type" ? "All" : (roomType as Filter));
    setPage("apartments");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="site-shell">
      <Navbar
        page={page}
        navigate={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        search={search}
        setSearch={setSearch}
        onStaffLogin={() => navigateToRoute("/admin/login")}
      />
      {page === "home" && (
        <main>
          <section className="home-hero">
            <div className="hero-content">
              <span className="hero-kicker">YOUR NEXT CHAPTER STARTS HERE</span>
              <h1>
                Find Your Ideal
                <br />
                Student <em>Home</em>
              </h1>
              <p>
                Verified private hostels and rentals around Daystar University,
                Athi River
              </p>
              <form
                className="hero-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  browse();
                }}
              >
                <label>
                  <span>⌖</span>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Location / Area"
                    aria-label="Location or area"
                  />
                </label>
                <label>
                  <span className="search-label">Budget</span>
                  <select
                    value={budget}
                    onChange={(event) => setBudget(event.target.value)}
                  >
                    <option>Any budget</option>
                    <option>Under KES 8,000</option>
                    <option>KES 8,000–15,000</option>
                    <option>Over KES 15,000</option>
                  </select>
                </label>
                <label>
                  <span className="search-label">Room type</span>
                  <select
                    value={roomType}
                    onChange={(event) => setRoomType(event.target.value)}
                  >
                    <option>Any room type</option>
                    {filters.slice(1).map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <button type="submit">Search</button>
              </form>
            </div>
          </section>
          <section className="featured-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">A PLACE TO CALL YOUR OWN</span>
                <h2>Featured accommodation</h2>
              </div>
              <button
                className="text-link"
                onClick={() => setPage("apartments")}
              >
                View all <span>→</span>
              </button>
            </div>
            <div className="featured-grid">
              {listings.slice(0, 3).map((place) => (
                <PropertyCard key={place.id} place={place} onOpen={openDetail} />
              ))}
              {!listings.length && <p className="public-listing-feedback">{listingLoading ? "Loading featured accommodation…" : listingError || "No featured accommodation is published yet."}</p>}
            </div>
          </section>
          <section className="featured-section available-spaces-section" id="available-spaces">
            <div className="section-heading">
              <div><span className="section-kicker">LIVE VACANCIES · DAYSTAR RESIDENCE</span><h2>Available Spaces</h2><p>Live room and bed availability from residence inventory.</p></div>
              <button className="text-link" onClick={() => setPage("apartments")}>Explore all <span>→</span></button>
            </div>
            {listingError && <p className="public-listing-feedback">{listingError}</p>}
            {listingLoading && <p className="public-listing-feedback">Loading available spaces…</p>}
            <div className="featured-grid">{listings.map((place) => <PropertyCard key={place.id} place={place} onOpen={openDetail} />)}</div>
            {!listingLoading && !listings.length && !listingError && <p className="public-listing-feedback">No published accommodation is available right now.</p>}
          </section>
        </main>
      )}

      {page === "apartments" && (
        <main className="listings-page">
          <div className="page-title">
            <span className="section-kicker">
              DAYSTAR UNIVERSITY · ATHI RIVER
            </span>
            <h1>Find Accommodation</h1>
            <p>
              Private hostels and rentals around Daystar University, Athi River
            </p>
          </div>
          <form
            className="listing-search"
            onSubmit={(event) => event.preventDefault()}
          >
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or area…"
              aria-label="Search by name or area"
            />
            <button type="submit">Search</button>
          </form>
          <div className="listing-filter-row">
            <div
              className="listing-filters"
              role="tablist"
              aria-label="Filter by room type"
            >
              {filters.map((option) => (
                <button
                  role="tab"
                  aria-selected={filter === option}
                  className={
                    filter === option
                      ? "filter-chip filter-chip-active"
                      : "filter-chip"
                  }
                  key={option}
                  onClick={() => setFilter(option)}
                >
                  {option === "All" ? "All stays" : option}
                </button>
              ))}
            </div>
            <span className="result-count">
              Showing <b>{visible.length}</b> results
            </span>
          </div>
          <div className="listing-cards">
            {listingError && <p className="public-listing-feedback">{listingError}</p>}
            {listingLoading && <p className="public-listing-feedback">Loading accommodation listings…</p>}
            {visible.map((place) => <PropertyCard key={place.id} place={place} horizontal onOpen={openDetail} />)}
          </div>
          {!listingLoading && visible.length === 0 && !listingError && (
            <div className="no-results">
              No stays match those filters. Try a different search.
            </div>
          )}
        </main>
      )}

      {page === "map" && (
        <main className="map-page">
          <div className="map-page-heading">
            <div>
              <span className="section-kicker">ATHI RIVER CAMPUS</span>
              <h1>
                Accommodation <em>map</em>
              </h1>
              <p>Explore verified student stays around Daystar University.</p>
            </div>
            <span className="map-count">
              <i /> LIVE MAP · {visible.length} places
            </span>
          </div>
          <div className="map-page-filters">
            {filters.map((option) => (
              <button
                className={filter === option ? "map-filter-active" : ""}
                key={option}
                onClick={() => setFilter(option)}
              >
                {option === "All" ? "All places" : option}
              </button>
            ))}
          </div>
          <section className="map-split grid min-h-[475px] max-h-[780px] grid-cols-[minmax(330px,39%)_1fr] overflow-hidden rounded-md border border-zinc-700 bg-zinc-900 shadow-2xl">
            <aside className="map-list-panel">
              <div className="map-list-heading">
                <div>
                  <b>Nearby stays</b>
                  <small>✓ Verified accommodation</small>
                </div>
                <button onClick={() => setFocus(CAMPUS)}>⌖ Campus</button>
              </div>
              <div className="map-list-scroll">
                {visible.map((place) => (
                  <button
                    className={`map-stay ${focus?.id === place.id ? "map-stay-active" : ""}`}
                    key={place.id}
                    onMouseEnter={() => setFocus(place)}
                    onClick={() => setFocus(place)}
                  >
                    <span className="map-stay-icon">⌂</span>
                    <span className="map-stay-name">
                      <b>{place.name}</b>
                      <small>
                        {place.category} · {place.available_beds ?? 0} vacancies
                      </small>
                    </span>
                    <span className="map-stay-price">
                      <b>{place.price ? `KSh ${fmt(place.price.min)}` : "Rent on request"}</b>
                      {place.price && <small>/month</small>}
                    </span>
                  </button>
                ))}
              </div>
            </aside>
            <div className="map-frame relative min-w-0 bg-zinc-900">
              <MapContainer
                center={CAMPUS.coordinates}
                zoom={14}
                scrollWheelZoom
                className="leaflet-map"
                zoomControl={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapMotion focus={focus} />
                <Marker
                  position={CAMPUS.coordinates}
                  icon={markerIcon(focus?.id === CAMPUS.id, true)}
                  eventHandlers={{ click: () => setFocus(CAMPUS) }}
                >
                  <Popup>
                    <strong>Daystar Main Campus Gate</strong>
                    <br />
                    Athi River Campus
                  </Popup>
                </Marker>
                {visible.filter((place) => place.coordinates !== null).map((place) => (
                  <Marker
                    key={place.id}
                    position={place.coordinates!}
                    icon={markerIcon(focus?.id === place.id)}
                    eventHandlers={{
                      click: () => setFocus(place),
                      mouseover: () => setFocus(place),
                    }}
                  >
                    <Popup>
                      <strong>{place.name}</strong>
                      <br />
                      {place.category} · {place.available_beds ?? 0} vacancies
                      <br />
                      {place.location}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
              <div className="map-overlay-label">
                <span className="campus-pulse" /> DAYSTAR MAIN GATE <i /> ATHI
                RIVER
              </div>
            </div>
          </section>
        </main>
      )}

      {page === "about" && (
        <main className="about-page">
          <span className="section-kicker">ABOUT DAYSTAR UNIVERSITY</span>
          <h1>
            A campus community
            <br />
            in <em>Athi River.</em>
          </h1>
          <p>
            Find a comfortable place to live while you learn, grow, and make the
            most of campus life. SafeStay brings nearby student accommodation
            into one easy-to-explore guide.
          </p>
          <button
            className="request-button"
            onClick={() => setPage("apartments")}
          >
            Browse accommodation →
          </button>
          <button className="about-map-link" onClick={() => setPage("map")}>
            Explore the map
          </button>
        </main>
      )}

      <footer className="site-footer">
        <button className="footer-brand" onClick={() => setPage("home")}>
          ⌂ SafeStay
        </button>
        <div>
          <button onClick={() => setPage("about")}>About</button>
          <button onClick={() => setPage("apartments")}>
            Find accommodation
          </button>
          <button onClick={() => setPage("map")}>Map</button>
        </div>
        <span>Made for your campus life · Athi River, Kenya</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/admin/*" element={<AdminPortal />} />
        <Route path="/accommodation/:id" element={<AccommodationDetail />} />
        <Route path="*" element={<PublicHousingSite />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
