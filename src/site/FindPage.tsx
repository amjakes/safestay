import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CardSkeleton, ListingCard } from "./ListingCard";
import { Icon } from "./icons";
import { applyFilters, BUDGETS, FACILITIES, ROOM_TYPES, type ListingFilters } from "./listing";
import { useSite } from "./SiteContext";

const SORTS = [
  { id: "", label: "Recommended" },
  { id: "price", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "distance", label: "Closest to campus" },
  { id: "spaces", label: "Most free spaces" },
];

export function useFilters(): [ListingFilters, (patch: Partial<ListingFilters>) => void] {
  const [params, setParams] = useSearchParams();
  const filters: ListingFilters = {
    q: params.get("q") ?? "",
    budget: params.get("budget") ?? "any",
    type: params.get("type") ?? "",
    facilities: params.get("facilities")?.split(",").filter(Boolean) ?? [],
    sort: params.get("sort") ?? "",
  };
  const update = (patch: Partial<ListingFilters>) => {
    const next = { ...filters, ...patch };
    const out = new URLSearchParams();
    if (next.q) out.set("q", next.q);
    if (next.budget !== "any") out.set("budget", next.budget);
    if (next.type) out.set("type", next.type);
    if (next.facilities.length) out.set("facilities", next.facilities.join(","));
    if (next.sort) out.set("sort", next.sort);
    setParams(out, { replace: true });
  };
  return [filters, update];
}

export function FilterBar({ filters, update, count }: { filters: ListingFilters; update: (patch: Partial<ListingFilters>) => void; count: number }) {
  const [open, setOpen] = useState(false);
  const active = (filters.budget !== "any" ? 1 : 0) + (filters.type ? 1 : 0) + filters.facilities.length;
  const toggleFacility = (facility: string) => update({ facilities: filters.facilities.includes(facility) ? filters.facilities.filter((item) => item !== facility) : [...filters.facilities, facility] });
  return (
    <div className="ss-filters">
      <div className="ss-filter-row">
        <label className="ss-search-input">
          <Icon.Search size={18} />
          <input value={filters.q} onChange={(event) => update({ q: event.target.value })} placeholder="Search by name or area" aria-label="Search by name or area" />
          {filters.q && <button onClick={() => update({ q: "" })} aria-label="Clear search"><Icon.Close size={16} /></button>}
        </label>
        <button className={`ss-btn ss-btn-outline ss-filter-toggle ${open ? "is-on" : ""}`} onClick={() => setOpen((value) => !value)} aria-expanded={open}>
          <Icon.Sliders size={18} />Filters{active > 0 && <span className="ss-count">{active}</span>}
        </button>
      </div>
      <div className="ss-quick" role="group" aria-label="Room type">
        {["", ...ROOM_TYPES].map((item) => <button key={item || "all"} className={filters.type === item ? "is-on" : ""} aria-pressed={filters.type === item} onClick={() => update({ type: item })}>{item || "All"}</button>)}
      </div>
      <div className={`ss-filter-panel ${open ? "is-open" : ""}`}>
        <label><span>Budget</span><select value={filters.budget} onChange={(event) => update({ budget: event.target.value })}>{BUDGETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <div className="ss-facility-chips" role="group" aria-label="Facilities">
          {FACILITIES.map((facility) => <button key={facility} className={filters.facilities.includes(facility) ? "is-on" : ""} aria-pressed={filters.facilities.includes(facility)} onClick={() => toggleFacility(facility)}>{facility}</button>)}
        </div>
      </div>
      <div className="ss-result-line">
        <span><b>{count}</b> {count === 1 ? "place" : "places"}{active > 0 && <button className="ss-link" onClick={() => update({ budget: "any", type: "", facilities: [] })}>Clear filters</button>}</span>
        <label className="ss-sort"><span>Sort by</span><select value={filters.sort} onChange={(event) => update({ sort: event.target.value })}>{SORTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      </div>
    </div>
  );
}

export function FindPage() {
  const { listings, loading, error } = useSite();
  const [filters, update] = useFilters();
  const visible = useMemo(() => applyFilters(listings, filters), [listings, filters]);

  return (
    <main className="ss-page">
      <header className="ss-page-head">
        <h1>Find accommodation</h1>
        <p>Private hostels and rentals around Daystar University, Athi River</p>
      </header>
      <FilterBar filters={filters} update={update} count={visible.length} />
      {error && !listings.length && <p className="ss-empty">Listings could not load. Check your connection and try again.</p>}
      <div className="ss-grid">
        {loading && !listings.length ? <CardSkeleton count={6} /> : visible.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
      </div>
      {!loading && listings.length > 0 && visible.length === 0 && (
        <div className="ss-empty"><b>No places match</b><p>Try a wider budget or fewer facilities.</p></div>
      )}
    </main>
  );
}
