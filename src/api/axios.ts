import axios from "axios";

export const TOKEN_KEY = "safestay_access_token";
export const USER_KEY = "safestay_user";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1",
  headers: { Accept: "application/json", "Content-Type": "application/json" },
  timeout: 15000,
});

/** Online without a hosted API: never call the visitor's own computer, explain instead. */
const noServer = !import.meta.env.VITE_API_URL && typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
export const OFFLINE_MESSAGE = "Accounts, saving and viewing requests open soon. You can browse every place now.";

api.interceptors.request.use((config) => {
  if (noServer) return Promise.reject(new Error(OFFLINE_MESSAGE));
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event("safestay:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function unwrap<T>(response: { data: { data: T } }): T {
  return response.data.data;
}

export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    const validation = payload?.errors
      ? Object.values(payload.errors).flat()[0]
      : undefined;
    return (
      validation ??
      payload?.message ??
      (error.code === "ECONNABORTED"
        ? "The API request timed out."
        : "Unable to connect to SafeStay API. Check that Laravel is running.")
    );
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
