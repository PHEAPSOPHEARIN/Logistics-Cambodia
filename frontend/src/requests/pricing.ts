import { api } from "@/lib/api-client";

export type Tier = { min: number; max: number | null; premium: number };

export interface PricingSettings {
  base_rate?: { amount: number };
  cbm_rate?: { amount: number };
  minimum_fee?: { amount: number };
  collection_fee_rate?: { amount: number };
  exchange_rate?: { rate: number };
  size_prices?: Record<string, number>;
  insurance_tiers?: Tier[];
  zone_pair_rates?: Record<string, number>;
  province_pair_rates?: Record<string, number>;
}

export async function getPricing() {
  return (await api.get<PricingSettings>("admin/pricing")).data;
}

export const updatePricing = (key: string, value: unknown) => api.put(`admin/pricing/${key}`, { value });
