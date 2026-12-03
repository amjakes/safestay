import { api, unwrap } from "./axios";
import type { AccommodationListing } from "./accommodationApi";
import type { SafeStayUser } from "./authApi";

const apiRoot = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/v1\/?$/, "");
export const TENANT_SLUG = "daystar-residence";

export type ViewingStatus = "pending" | "confirmed" | "declined" | "cancelled";

export interface ViewingRequest {
  id: number;
  listing_id: number;
  student_id: number;
  preferred_date: string;
  preferred_time: "morning" | "afternoon" | "evening";
  phone: string | null;
  message: string | null;
  status: ViewingStatus;
  response_note: string | null;
  responded_at: string | null;
  created_at: string;
  listing?: { id: number; title: string; location: string | null; contact_phone?: string | null; contact_name?: string | null; owner_id?: number | null };
  student?: { id: number; name: string; email: string; phone: string | null };
}

export interface Enquiry {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "new" | "answered";
  reply: string | null;
  created_at: string;
  listing?: { id: number; title: string } | null;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirmation: string;
  role: "student" | "landlord";
}

export interface LandlordListingPayload {
  title: string;
  description: string;
  location: string;
  category: string;
  rent_min: number;
  rent_max?: number | null;
  room_count: number;
  rooms_available: number;
  distance?: string;
  travel_time?: string;
  latitude?: number | null;
  longitude?: number | null;
  contact_name?: string;
  contact_phone: string;
  contact_email?: string;
  amenities: string[];
}

export const siteApi = {
  async register(payload: RegisterPayload) {
    return unwrap(await api.post<{ data: { user: SafeStayUser; token: string } }>("/auth/register", payload));
  },
  async requestCode(email: string) {
    await api.post("/auth/challenges", { email, tenant_slug: TENANT_SLUG, purpose: "otp" });
  },
  async verifyCode(email: string, code: string) {
    return unwrap(await api.post<{ data: { user: SafeStayUser; token: string } }>("/auth/otp/verify", { email, code, tenant_slug: TENANT_SLUG }));
  },
  async updateProfile(payload: Record<string, unknown>) {
    return unwrap(await api.put<{ data: SafeStayUser }>("/me/profile", payload));
  },

  async saved() {
    return unwrap(await api.get<{ data: AccommodationListing[] }>("/me/saved"));
  },
  async save(id: number) {
    await api.put(`/me/saved/${id}`);
  },
  async unsave(id: number) {
    await api.delete(`/me/saved/${id}`);
  },
  async myViewings() {
    return unwrap(await api.get<{ data: ViewingRequest[] }>("/me/viewings"));
  },
  async requestViewing(listingId: number, payload: { preferred_date: string; preferred_time: string; phone?: string; message?: string }) {
    return unwrap(await api.post<{ data: ViewingRequest }>(`/listings/${listingId}/viewings`, payload));
  },
  async cancelViewing(id: number) {
    return unwrap(await api.patch<{ data: ViewingRequest }>(`/me/viewings/${id}/cancel`));
  },

  async landlordListings() {
    return unwrap(await api.get<{ data: AccommodationListing[] }>("/landlord/listings"));
  },
  async saveLandlordListing(payload: LandlordListingPayload, id?: number) {
    return unwrap(id
      ? await api.put<{ data: AccommodationListing }>(`/landlord/listings/${id}`, payload)
      : await api.post<{ data: AccommodationListing }>("/landlord/listings", payload));
  },
  async setAvailability(id: number, roomsAvailable: number) {
    return unwrap(await api.patch<{ data: AccommodationListing }>(`/landlord/listings/${id}/availability`, { rooms_available: roomsAvailable }));
  },
  async deleteLandlordListing(id: number) {
    await api.delete(`/landlord/listings/${id}`);
  },
  async uploadLandlordPhotos(id: number, files: File[]) {
    const form = new FormData();
    files.forEach((file) => form.append("images[]", file));
    return unwrap(await api.post<{ data: AccommodationListing }>(`/landlord/listings/${id}/images`, form, { headers: { "Content-Type": "multipart/form-data" } }));
  },
  async deleteLandlordPhoto(id: number, imageId: number) {
    return unwrap(await api.delete<{ data: AccommodationListing }>(`/landlord/listings/${id}/images/${imageId}`));
  },
  async landlordViewings() {
    return unwrap(await api.get<{ data: ViewingRequest[] }>("/landlord/viewings"));
  },
  async answerViewing(id: number, status: "confirmed" | "declined", note: string, asAdmin = false) {
    const url = asAdmin ? `/admin/viewings/${id}` : `/landlord/viewings/${id}`;
    return unwrap(await api.patch<{ data: ViewingRequest }>(url, { status, response_note: note || null }, asAdmin ? { baseURL: apiRoot } : undefined));
  },

  async sendEnquiry(payload: { name: string; email: string; phone?: string; subject: string; message: string; listing_id?: number }) {
    await api.post("/public/enquiries", payload, { baseURL: apiRoot });
  },

  async adminViewings() {
    return unwrap(await api.get<{ data: ViewingRequest[] }>("/admin/viewings", { baseURL: apiRoot }));
  },
  async adminEnquiries() {
    return unwrap(await api.get<{ data: Enquiry[] }>("/admin/enquiries", { baseURL: apiRoot }));
  },
  async replyEnquiry(id: number, reply: string) {
    return unwrap(await api.patch<{ data: Enquiry }>(`/admin/enquiries/${id}`, { reply }, { baseURL: apiRoot }));
  },
  async approveListing(id: number) {
    return unwrap(await api.patch<{ data: AccommodationListing }>(`/admin/listings/${id}/approve`, {}, { baseURL: apiRoot }));
  },
  async rejectListing(id: number, note: string) {
    return unwrap(await api.patch<{ data: AccommodationListing }>(`/admin/listings/${id}/reject`, { review_note: note }, { baseURL: apiRoot }));
  },
};
