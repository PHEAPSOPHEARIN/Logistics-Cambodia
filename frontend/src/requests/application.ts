import { api } from "@/lib/api-client";
import type { Application } from "@/lib/types";
import { createResource } from "./resource";

export const applicationResource = createResource<Application>("admin/shop-applications");

export interface ReviewResult {
  status: string;
  temporaryPassword: string | null;
}

export async function reviewApplication(uuid: string, body: { status: "approved" | "rejected"; note?: string }) {
  return (await api.put<ReviewResult>(`admin/shop-applications/${uuid}/review`, body)).data;
}
