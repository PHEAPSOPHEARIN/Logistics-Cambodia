import { api } from "@/lib/api-client";
import type { Activity } from "@/lib/types";

export async function getActivity() {
  return (await api.get<Activity[]>("admin/activity")).data;
}
