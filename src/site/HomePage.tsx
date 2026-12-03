import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CardSkeleton, ListingCard } from "./ListingCard";
import { Icon } from "./icons";
import { BUDGETS, ROOM_TYPES, kmFromCampus, rent, fmt } from "./listing";
import { useSite } from "./SiteContext";

export function HomePage() {
  const { listings, loading, error } = useSite();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [budget, setBudget] = useState("any");
  const [type, setType] = useState("");

  function search(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (budget !== "any") params.set("budget", budget);
    if (type) params.set("type", type);
    navigate(`/find${params.size ? `?${params}` : ""}`);
  }

  const featured = [...listings].filter((item) => item.verified).sort((a, b) => b.available_beds - a.available_beds).slice(0, 3);
  const freeSpaces = listings.reduce((sum, item) => sum + item.available_beds, 0);
  const verified = listings.filter((item) => item.verified).length;
  const nearest = [...listings].filter((item) => item.verified && Number.isFinite(kmFromCampus(item))).sort((a, b) => kmFromCampus(a) - kmFromCampus(b)).filter((item) => !featured.includes(item)).slice(0, 3);
  const types = ROOM_TYPES.map((name) => {
    const items = listings.filter((item) => item.category === name);
    const prices = items.map(rent).filter((value): value is number => value !== null);
    return { name, count: items.length, from: prices.length ? Math.min(...prices) : null };
  }).filter((item) => item.count > 0);

  return (
    <main>
      <section className="ss-hero">
        <div className="ss-hero-inner">
          <div className="ss-hero-copy">
            <span className="ss-kicker">Your next chapter starts here</span>
            <h1>Find Your Ideal<br />Student <em>Home</em></h1>
            <p>Verified private hostels and rentals around Daystar University, Athi River</p>
          </div>
        </div>
        <form className="ss-searchbar" onSubmit={search} role="search">
          <label className="ss-field-icon">
            <Icon.Pin size={18} />
            <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Location or area" aria-label="Location or area" />
          </label>
          <label>
            <span>Budget</span>
            <select value={budget} onChange={(event) => setBudget(event.target.value)}>{BUDGETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </label>
          <label>
            <span>Room type</span>
            <select value={type} onChange={(event) => setType(event.target.value)}><option value="">Any room type</option>{ROOM_TYPES.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <button className="ss-btn ss-btn-primary"><Icon.Search size={18} />Search</button>
        </form>
      </section>

      <section className="ss-stats" aria-label="SafeStay in numbers">
        <div><b>{listings.length || "·"}</b><span>Places listed</span></div>
        <div><b>{verified || "·"}</b><span>Verified by admin</span></div>
        <div><b>{freeSpaces || "·"}</b><span>Free spaces now</span></div>
        <div><b>KES 0</b><span>Finder fees</span></div>
      </section>

      <section className="ss-section">
        <div className="ss-section-head">
          <h2>Featured accommodation</h2>
          <Link to="/find" className="ss-link">View all <Icon.Arrow size={16} /></Link>
        </div>
        {error && !listings.length && <p className="ss-empty">Listings could not load. Check your connection and try again.</p>}
        <div className="ss-grid">
          {loading && !listings.length ? <CardSkeleton /> : featured.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      </section>

      {types.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-head"><h2>Browse by room type</h2></div>
          <div className="ss-types">
            {types.map((item) => (
              <Link key={item.name} to={`/find?type=${encodeURIComponent(item.name)}`} className="ss-type">
                <span><Icon.Home size={20} /></span>
                <b>{item.name}</b>
                <small>{item.count} {item.count === 1 ? "place" : "places"}{item.from !== null && ` · from KES ${fmt(item.from)}`}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {nearest.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-head">
            <h2>Closest to campus</h2>
            <Link to="/find?sort=distance" className="ss-link">See all <Icon.Arrow size={16} /></Link>
          </div>
          <div className="ss-grid">{nearest.map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
        </section>
      )}

      <section className="ss-section ss-how">
        <h2>How it works</h2>
        <ol>
          <li><span><Icon.Search /></span><b>Search and compare</b><p>Filter by budget, room type, area and facilities.</p></li>
          <li><span><Icon.Verified /></span><b>Trust what you see</b><p>Every listing is reviewed by an admin before it goes live.</p></li>
          <li><span><Icon.Calendar /></span><b>Book a viewing</b><p>Request a time online and get the landlord's answer in your dashboard.</p></li>
        </ol>
      </section>

      <section className="ss-section">
        <div className="ss-cta">
          <div>
            <h2>Own a hostel or rental near campus?</h2>
            <p>List it free. Students see it once our admin has checked it.</p>
          </div>
          <Link to="/register?role=landlord" className="ss-btn ss-btn-accent">List your property</Link>
        </div>
      </section>
    </main>
  );
}
