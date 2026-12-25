import { z } from 'zod';

const money = z.number().min(0).max(1_000_000);
const rates = (key: RegExp) => z.record(z.string().regex(key), money);

/** Shape of each editable pricing setting (same as the Laravel app). */
export const PRICING_SCHEMAS = {
  base_rate: z.strictObject({ amount: money }),
  cbm_rate: z.strictObject({ amount: money }),
  minimum_fee: z.strictObject({ amount: money }),
  collection_fee_rate: z.strictObject({ amount: z.number().min(0).max(1) }),
  exchange_rate: z.strictObject({ rate: z.number().positive().max(100_000) }),
  size_prices: z.strictObject({ s: money, m: money, l: money, xl: money }),
  insurance_tiers: z
    .array(z.strictObject({ min: money, max: money.nullable(), premium: z.number().min(0).max(1) }))
    .min(1)
    .refine(
      (tiers) =>
        tiers.every((t, i) =>
          i === tiers.length - 1 ? t.max === null || t.max > t.min : t.max !== null && t.max > t.min && t.max === tiers[i + 1].min,
        ),
      'Each tier must end where the next one starts; only the last may have no maximum',
    ),
  zone_pair_rates: rates(/^zone_[1-4]_to_zone_[1-4]$/),
  province_pair_rates: rates(/^[a-z_]+_to_[a-z_]+$/),
};

export type PricingKey = keyof typeof PRICING_SCHEMAS;
