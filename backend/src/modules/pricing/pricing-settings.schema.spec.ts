import { PRICING_SCHEMAS } from './pricing-settings.schema';

const ok = (key: keyof typeof PRICING_SCHEMAS, value: unknown) => PRICING_SCHEMAS[key].safeParse(value).success;

describe('pricing setting shapes', () => {
  it('rejects negative money and unknown fields', () => {
    expect(ok('base_rate', { amount: -1 })).toBe(false);
    expect(ok('base_rate', { amount: 1, extra: 1 })).toBe(false);
  });
  it('requires insurance tiers to be contiguous', () => {
    const tier = (min: number, max: number | null) => ({ min, max, premium: 0.01 });
    expect(ok('insurance_tiers', [tier(0, 100), tier(100, null)])).toBe(true);
    expect(ok('insurance_tiers', [tier(0, 100), tier(200, null)])).toBe(false);
    expect(ok('insurance_tiers', [tier(0, null), tier(100, null)])).toBe(false);
  });
  it('checks rate keys', () => {
    expect(ok('zone_pair_rates', { zone_1_to_zone_4: 8 })).toBe(true);
    expect(ok('zone_pair_rates', { zone_9_to_zone_1: 8 })).toBe(false);
  });
});
