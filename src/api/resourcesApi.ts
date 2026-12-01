import { api, unwrap } from "./axios";

export interface PageResult<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export const resourcesApi = {
  async list<T>(resource: string, params: Record<string, string | number> = {}) {
    const response = await api.get<{ data: PageResult<T> }>(`/${resource}`, {
      params,
    });
    return unwrap(response);
  },
  async create<T>(resource: string, payload: Record<string, unknown>) {
    return unwrap(await api.post<{ data: T }>(`/${resource}`, payload));
  },
  async update<T>(resource: string, id: number, payload: Record<string, unknown>) {
    return unwrap(await api.patch<{ data: T }>(`/${resource}/${id}`, payload));
  },
  async remove(resource: string, id: number) {
    return unwrap(await api.delete<{ data: null }>(`/${resource}/${id}`));
  },
  async action<T>(path: string, payload?: Record<string, unknown>) {
    return unwrap(await api.post<{ data: T }>(path, payload ?? {}));
  },
  async dashboard<T>() {
    return unwrap(await api.get<{ data: T }>("/dashboard"));
  },
  async report<T>(name: string) {
    return unwrap(await api.get<{ data: T }>(`/reports/${name}`));
  },
  async notifications<T>() {
    return unwrap(await api.get<{ data: PageResult<T> }>("/notifications"));
  },
};
