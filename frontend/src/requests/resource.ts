import { api } from "@/lib/api-client";
import type { Page } from "@/lib/types";

/** The list and write calls that every admin resource shares. */
export function createResource<T>(path: string, listPath = path) {
  return {
    /** API path of writes; page permissions are checked against it */
    path,
    listPath,
    async getPage(params: Record<string, string>, cursor?: string): Promise<Page<T>> {
      const { data } = await api.get(listPath, { params: { ...params, ...(cursor ? { cursor } : {}) } });
      return Array.isArray(data) ? { data, nextCursor: null } : data;
    },
    create: (body: object) => api.post(path, body),
    update: (uuid: string, body: object) => api.put(`${path}/${uuid}`, body),
    remove: (uuid: string) => api.delete(`${path}/${uuid}`),
  };
}

export type Resource<T> = ReturnType<typeof createResource<T>>;
