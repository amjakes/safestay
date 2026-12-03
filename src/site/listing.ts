import type { AccommodationListing } from "../api/accommodationApi";

export const ROOM_TYPES = ["Single Rooms", "Bedsitter", "1-Bedroom", "2-Bedroom", "3-Bedroom"] as const;

export const BUDGETS = [
  { id: "any", label: "Any budget", min: 0, max: Infinity },
  { id: "u6", label: "Under KES 6,000", min: 0, max: 5999 },
  { id: "6-10", label: "KES 6,000 to 10,000", min: 6000, max: 10000 },
  { id: "10-20", label: "KES 10,000 to 20,000", min: 10000, max: 20000 },
  { id: "o20", label: "Over KES 20,000", min: 20001, max: Infinity },
] as const;

export const FACILITIES = ["Wi-Fi", "Water", "Security", "Study area", "Ensuite", "Parking"] as const;

/** Amenity text is free-form, so facilities match by keyword. */
const FACILITY_WORDS: Record<string, RegExp> = {
  "Wi-Fi": /wi-?fi|internet/i,
  Water: /water|borehole/i,
  Security: /secur|gate|guard|fence|biometric|access control/i,
  "Study area": /study/i,
  Ensuite: /ensuite|self-contained/i,
  Parking: /parking|cabro/i,
};

/** The house photo from the original SafeStay design, shown when a place has no photo of its own. */
export const HOUSE_PHOTO = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=75";

export const CAMPUS: [number, number] = [-1.4525, 36.964];

export const fmt = (amount: number | string) => new Intl.NumberFormat("en-KE").format(Number(amount));

export function rent(listing: AccommodationListing): number | null {
  const value = listing.rent_min ?? listing.monthly_rent;
  return value === null || value === undefined ? null : Number(value);
}

export function rentLabel(listing: AccommodationListing): string {
  const min = rent(listing);
  if (min === null) return "Rent on request";
  const max = listing.rent_max !== null ? Number(listing.rent_max) : min;
  return max > min ? `KES ${fmt(min)} to ${fmt(max)}` : `KES ${fmt(min)}`;
}

export function hasFacility(listing: AccommodationListing, facility: string): boolean {
  const pattern = FACILITY_WORDS[facility];
  return listing.amenities.some((amenity) => (pattern ? pattern.test(amenity) : amenity === facility));
}

export function availability(listing: AccommodationListing): { label: string; tone: "open" | "low" | "full" | "none" } {
  if (listing.occupancy_status === "unconfigured") return { label: "Ask for availability", tone: "none" };
  if (listing.available_beds === 0) return { label: "Fully booked", tone: "full" };
  const low = listing.total_beds > 0 && listing.available_beds / listing.total_beds < 0.25;
  return { label: `${listing.available_beds} ${listing.available_beds === 1 ? "space" : "spaces"} free`, tone: low ? "low" : "open" };
}

export function photos(listing: AccommodationListing): string[] {
  return Array.from(new Set([listing.cover_image_url, ...(listing.gallery_urls ?? [])].filter((url): url is string => Boolean(url))));
}

export function area(listing: AccommodationListing): string {
  const location = listing.location ?? "";
  const plusCode = /\b[A-Z0-9]{4}\+[A-Z0-9]{2,3}\b/g;
  return location.replace(plusCode, "").replace(/\s*,\s*,/g, ",").replace(/^[\s,]+|[\s,]+$/g, "").trim() || "Athi River";
}

export function distanceLine(listing: AccommodationListing): string {
  return [area(listing), listing.travel_time ? `${listing.travel_time} to campus` : listing.distance].filter(Boolean).join(" · ");
}

/** Haversine distance from the campus gate, used for sorting by distance. */
export function kmFromCampus(listing: AccommodationListing): number {
  if (listing.latitude === null || listing.longitude === null) return Infinity;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(listing.latitude - CAMPUS[0]);
  const dLng = rad(listing.longitude - CAMPUS[1]);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(CAMPUS[0])) * Math.cos(rad(listing.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface ListingFilters {
  q: string;
  budget: string;
  type: string;
  facilities: string[];
  sort: string;
}

export function applyFilters(listings: AccommodationListing[], filters: ListingFilters): AccommodationListing[] {
  const budget = BUDGETS.find((item) => item.id === filters.budget) ?? BUDGETS[0];
  const query = filters.q.trim().toLowerCase();
  const result = listings.filter((listing) => {
    const price = rent(listing);
    if (budget.id !== "any" && (price === null || price < budget.min || price > budget.max)) return false;
    if (filters.type && listing.category !== filters.type) return false;
    if (filters.facilities.some((facility) => !hasFacility(listing, facility))) return false;
    if (query && !`${listing.title} ${listing.location ?? ""} ${listing.category ?? ""} ${listing.amenities.join(" ")}`.toLowerCase().includes(query)) return false;
    return true;
  });
  const byPrice = (a: AccommodationListing, b: AccommodationListing) => (rent(a) ?? Infinity) - (rent(b) ?? Infinity);
  if (filters.sort === "price") result.sort(byPrice);
  else if (filters.sort === "price-desc") result.sort((a, b) => byPrice(b, a));
  else if (filters.sort === "distance") result.sort((a, b) => kmFromCampus(a) - kmFromCampus(b));
  else if (filters.sort === "spaces") result.sort((a, b) => b.available_beds - a.available_beds);
  return result;
}
