import { api, unwrap } from "./axios";

const apiRoot = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/v1\/?$/, "");

export interface ListingRoom {
  id: number;
  number: string;
  room_type: string;
  capacity: number;
  occupied: number;
  vacancies: number;
  status: string;
  beds: { id: number; label: string; status: string; monthly_rate: number | string }[];
}

export interface AccommodationListing {
  id: number;
  tenant_id?: number;
  accommodation_block_id?: number | null;
  title: string;
  name: string;
  slug: string;
  description: string | null;
  location: string | null;
  cover_image: string | null;
  cover_image_url: string | null;
  images: { id: number; image_path: string; url: string }[];
  category: string | null;
  monthly_rent: number | string | null;
  rent_min: number | string | null;
  rent_max: number | string | null;
  latitude: number | null;
  longitude: number | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  google_maps_url: string | null;
  distance: string | null;
  travel_time: string | null;
  status: "draft" | "pending" | "published" | "rejected";
  verified: boolean;
  verified_at: string | null;
  review_note: string | null;
  owner_id: number | null;
  listed_by: string;
  room_count: number | null;
  rooms_available: number | null;
  gallery: string[];
  gallery_urls: string[];
  amenities: string[];
  block: { id: number; name: string; code: string } | null;
  total_rooms: number;
  total_beds: number;
  occupied_beds: number;
  available_beds: number;
  vacancies: number;
  occupancy_rate: number;
  occupancy_status: "available" | "fully_occupied" | "unconfigured";
  rooms?: ListingRoom[];
}

export interface VacancyMetrics {
  total_listings: number;
  total_rooms: number;
  total_beds: number;
  occupied_spaces: number;
  available_spaces: number;
  occupancy_rate: number;
  available_properties: number;
  fully_occupied_properties: number;
}

/**
 * When the site is online without an API server (VITE_API_URL not set), public pages read
 * a saved copy of the listings from /data. Set VITE_API_URL once the server is hosted.
 */
export const usingSavedListings = !import.meta.env.VITE_API_URL && typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname);

async function savedCopy<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error("This place could not be found.");
  return ((await response.json()) as { data: T }).data;
}

export const accommodationApi = {
  async publicListings() {
    if (usingSavedListings) return savedCopy<AccommodationListing[]>("/data/listings.json");
    return unwrap(await api.get<{ data: AccommodationListing[] }>("/public/listings", { baseURL: apiRoot }));
  },
  async publicListing(id: number | string) {
    if (usingSavedListings) return (await savedCopy<AccommodationListing[]>("/data/listings.json")).find((item) => String(item.id) === String(id)) ?? Promise.reject(new Error("This place could not be found."));
    return unwrap(await api.get<{ data: AccommodationListing }>(`/public/listings/${id}`, { baseURL: apiRoot }));
  },
  async publicVacancies(id: number | string) {
    if (usingSavedListings) return savedCopy<AccommodationListing>(`/data/vacancies/${encodeURIComponent(String(id))}.json`);
    return unwrap(await api.get<{ data: AccommodationListing }>(`/public/listings/${id}/vacancies`, { baseURL: apiRoot }));
  },
  async adminListings(params: Record<string, string | number> = {}) {
    return unwrap(await api.get<{ data: { data: AccommodationListing[]; total: number; current_page: number; last_page: number } }>("/admin/listings", { baseURL: apiRoot, params }));
  },
  async saveListing(payload: Record<string, unknown>, id?: number) {
    const method = id ? "put" : "post";
    const path = id ? `/admin/listings/${id}` : "/admin/listings";
    return unwrap(await api.request<{ data: AccommodationListing }>({ method, url: path, baseURL: apiRoot, data: payload }));
  },
  async deleteListing(id: number) {
    return unwrap(await api.delete(`/admin/listings/${id}`, { baseURL: apiRoot }));
  },
  async setPublished(id: number, published: boolean) {
    const action = published ? "publish" : "unpublish";
    return unwrap(await api.patch<{ data: AccommodationListing }>(`/admin/listings/${id}/${action}`, {}, { baseURL: apiRoot }));
  },
  async uploadImages(id: number, cover: File | null, images: File[]) {
    const form = new FormData();
    if (cover) form.append("cover", cover);
    images.forEach((image) => form.append("images[]", image));
    return unwrap(await api.post<{ data: AccommodationListing }>(`/admin/listings/${id}/images`, form, {
      baseURL: apiRoot,
      headers: { "Content-Type": "multipart/form-data" },
    }));
  },
  async deleteImage(listingId: number, imageId: number) {
    return unwrap(await api.delete(`/admin/listings/${listingId}/images/${imageId}`, { baseURL: apiRoot }));
  },
  async vacancyReport(params: Record<string, string | number> = {}) {
    return unwrap(await api.get<{ data: { metrics: VacancyMetrics; listings: { data: AccommodationListing[]; total: number; current_page: number; last_page: number } } }>("/admin/vacancy-report", { baseURL: apiRoot, params }));
  },
  async adminBlocks() {
    return unwrap(await api.get<{ data: { data: { id: number; name: string; code: string }[] } }>("/blocks", { params: { per_page: 100 } }));
  },
};
