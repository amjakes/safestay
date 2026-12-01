import { useState } from "react";
import { accommodationApi, type AccommodationListing } from "../api/accommodationApi";
import { useApi } from "../hooks/useApi";

const sortOptions = [
  ["title", "Property name"], ["total_rooms", "Total rooms"], ["total_beds", "Total beds"],
  ["occupied_beds", "Occupied beds"], ["available_beds", "Available beds"], ["occupancy_rate", "Occupancy rate"],
];

export function VacancyAnalyticsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("title");
  const [direction, setDirection] = useState("asc");
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(
    () => accommodationApi.vacancyReport({ search, status, sort, direction, page, per_page: 15 }),
    [search, status, sort, direction, page],
  );
  const metrics = data?.metrics;
  const rows = data?.listings.data ?? [];

  return <section className="admin-content">
    {error && <div className="admin-alert admin-alert-error">{error}</div>}
    <div className="vacancy-metrics-grid">{[
      ["Total listings", metrics?.total_listings ?? 0], ["Available spaces", metrics?.available_spaces ?? 0],
      ["Occupied spaces", metrics?.occupied_spaces ?? 0], ["Occupancy rate", `${metrics?.occupancy_rate ?? 0}%`],
      ["Available properties", metrics?.available_properties ?? 0], ["Fully occupied", metrics?.fully_occupied_properties ?? 0],
    ].map(([label, value]) => <article className="admin-metric" key={String(label)}><span>{label}</span><b>{value}</b></article>)}</div>
    <div className="vacancy-filters"><label className="admin-search">⌕ <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search property or location" /></label><select className="admin-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All listings</option><option value="published">Published</option><option value="draft">Draft</option></select><label className="vacancy-sort-label">Sort by <select className="admin-select" value={sort} onChange={(event) => setSort(event.target.value)}>{sortOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><button className="admin-secondary" onClick={() => setDirection((value) => value === "asc" ? "desc" : "asc")}>{direction === "asc" ? "Ascending ↑" : "Descending ↓"}</button></div>
    {loading ? <div className="admin-loading">Loading vacancy report…</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Property</th><th>Total rooms</th><th>Total beds</th><th>Occupied beds</th><th>Available beds</th><th>Occupancy</th></tr></thead><tbody>{rows.map((row: AccommodationListing) => <tr key={row.id}><td><b>{row.title}</b><small className="vacancy-location">{row.location || "Location not set"}</small></td><td>{row.total_rooms}</td><td>{row.total_beds}</td><td>{row.occupied_beds}</td><td><span className={row.available_beds > 0 ? "vacancy-positive" : "vacancy-zero"}>{row.available_beds}</span></td><td><div className="vacancy-progress-row"><div className="vacancy-progress"><span style={{ width: `${Math.min(100, row.occupancy_rate)}%` }} /></div><b>{row.occupancy_rate}%</b></div></td></tr>)}</tbody></table>{!rows.length && <div className="admin-empty">No properties match the selected filters.</div>}</div>}
    {data && <div className="admin-pagination"><span>{data.listings.total} properties · page {data.listings.current_page} of {data.listings.last_page}</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button disabled={page >= data.listings.last_page} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>}
  </section>;
}
