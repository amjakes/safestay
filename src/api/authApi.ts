import { api, unwrap } from "./axios";

export interface SafeStayUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  role: { id: number; name: string; slug: string; permissions?: { slug: string }[] };
  tenant?: { id: number; name: string; slug: string };
}

export interface LoginPayload {
  email: string;
  password: string;
  tenant_slug: string;
  device_name?: string;
}

export const authApi = {
  async login(payload: LoginPayload) {
    return unwrap(
      await api.post<{ data: { user: SafeStayUser; token: string } }>(
        "/auth/login",
        payload,
      ),
    );
  },
  async currentUser() {
    return unwrap(await api.get<{ data: SafeStayUser }>("/auth/me"));
  },
  async logout() {
    await api.post("/auth/logout");
  },
};
