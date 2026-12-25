import { PrismaClient, Prisma } from '@prisma/client';
import { resolveRouteRule } from '../src/modules/routing/route-rules';
import { hashPassword } from '../src/modules/auth/password';

const prisma = new PrismaClient();

// Zones as in logistic-api/database/seeders/Local/Data/province.json
const PROVINCES: [name: string, slug: string, zone: number][] = [
  ['Banteay Meanchey', 'banteay-meanchey', 1],
  ['Battambang', 'battambang', 1],
  ['Kampong Cham', 'kampong-cham', 2],
  ['Kampong Chhnang', 'kampong-chhnang', 2],
  ['Kampong Speu', 'kampong-speu', 2],
  ['Kampong Thom', 'kampong-thom', 2],
  ['Kampot', 'kampot', 3],
  ['Kandal', 'kandal', 2],
  ['Koh Kong', 'koh-kong', 3],
  ['Kratié', 'kratie', 4],
  ['Mondulkiri', 'mondulkiri', 4],
  ['Phnom Penh', 'phnom-penh', 2],
  ['Preah Vihear', 'preah-vihear', 4],
  ['Prey Veng', 'prey-veng', 1],
  ['Pursat', 'pursat', 1],
  ['Ratanak Kiri', 'ratanak-kiri', 4],
  ['Siem Reap', 'siem-reap', 1],
  ['Preah Sihanouk', 'preah-sihanouk', 3],
  ['Steung Treng', 'steung-treng', 4],
  ['Svay Rieng', 'svay-rieng', 1],
  ['Takéo', 'takeo', 3],
  ['Otdar Meanchey', 'otdar-meanchey', 1],
  ['Kep', 'kep', 3],
  ['Pailin', 'pailin', 1],
  ['Tboung Khmum', 'tboung-khmum', 1],
];

const VEHICLE_TYPES = [
  { name: 'Motorbike', description: 'Fast last-mile delivery for small parcels.', capacityDescription: 'Up to 25 kg' },
  { name: 'Van', description: 'Mid-size inter-city delivery vehicle.', capacityDescription: 'Up to 1 ton' },
  { name: 'Truck', description: 'Bulk transfer vehicle for high-volume routes.', capacityDescription: 'Up to 5 tons' },
  { name: 'Pickup', description: 'Versatile for city and rural delivery.', capacityDescription: 'Up to 500 kg' },
];

const PLATES = ['AA-1234-A', 'BB-5678-B', 'CC-9012-C', 'DD-3456-D'];

// Same keys and shapes as Laravel's PricingSettingsSeeder.
const zonePairs = [
  [2, 4, 6, 8],
  [4, 2.5, 5, 7],
  [6, 5, 3, 6],
  [8, 7, 6, 4],
];
const SETTINGS: Record<string, Prisma.InputJsonValue> = {
  base_rate: { amount: 5 },
  cbm_rate: { amount: 10 },
  minimum_fee: { amount: 2 },
  collection_fee_rate: { amount: 0.02 },
  exchange_rate: { rate: 4100 },
  size_prices: { s: 1.5, m: 3, l: 5, xl: 8 },
  size_thresholds: { s: { max_length: 30 }, m: { max_length: 50 }, l: { max_length: 100 } },
  insurance_tiers: [
    { min: 0, max: 100, premium: 0.01 },
    { min: 100, max: 500, premium: 0.008 },
    { min: 500, max: null, premium: 0.005 },
  ],
  zone_pair_rates: Object.fromEntries(
    zonePairs.flatMap((row, from) => row.map((rate, to) => [`zone_${from + 1}_to_zone_${to + 1}`, rate])),
  ),
  province_pair_rates: { phnom_penh_to_siem_reap: 12 },
};

/** Safe to re-run: existing rows are left alone, so admin edits survive. */
async function main(): Promise<void> {
  for (const [name, slug, zone] of PROVINCES) {
    await prisma.province.upsert({ where: { slug }, update: {}, create: { name, slug, zone } });
  }
  const provinces = await prisma.province.findMany({ orderBy: { id: 'asc' } });
  const phnomPenh = provinces.find((p) => p.slug === 'phnom-penh')!;

  for (const province of provinces) {
    const isHub = province.id === phnomPenh.id;
    const name = isHub ? 'Phnom Penh Central Hub' : `${province.name} Warehouse`;
    const exists = await prisma.warehouse.findFirst({ where: { provinceId: province.id, name } });
    if (!exists) {
      await prisma.warehouse.create({ data: { provinceId: province.id, name, isHub, status: 'active' } });
    }
  }
  const hub = await prisma.warehouse.findFirstOrThrow({ where: { isHub: true } });

  for (const type of VEHICLE_TYPES) {
    await prisma.vehicleType.upsert({ where: { name: type.name }, update: {}, create: { ...type, status: 'active' } });
  }
  // One default vehicle of each type, all based at the hub.
  for (const [i, type] of VEHICLE_TYPES.entries()) {
    const { id: vehicleTypeId } = await prisma.vehicleType.findUniqueOrThrow({ where: { name: type.name } });
    await prisma.vehicle.upsert({
      where: { licensePlate: PLATES[i] },
      update: {},
      create: { name: type.name, licensePlate: PLATES[i], isDefault: true, vehicleTypeId, warehouseId: hub.id },
    });
  }

  await prisma.route.createMany({
    skipDuplicates: true,
    data: provinces.flatMap((origin) =>
      provinces.map((destination) => {
        const rule = resolveRouteRule(origin, destination);
        return {
          originProvinceId: origin.id,
          destinationProvinceId: destination.id,
          hubWarehouseId: rule.transitType === 'via_hub' ? hub.id : null,
          ...rule,
        };
      }),
    ),
  });

  await prisma.setting.createMany({
    skipDuplicates: true,
    data: Object.entries(SETTINGS).map(([key, value]) => ({ key, value })),
  });

  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password, NODE_ENV } = process.env;
  if (email && password && NODE_ENV !== 'production') {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name: 'Local Admin', email, role: 'admin', password: await hashPassword(password) },
    });
  }

  const shopEmail = process.env.SEED_SHOP_EMAIL;
  if (shopEmail && password && NODE_ENV !== 'production') {
    await prisma.user.upsert({
      where: { email: shopEmail },
      update: {},
      create: { name: 'Local Shop', email: shopEmail, role: 'shop', password: await hashPassword(password) },
    });
  }

  console.log({
    provinces: await prisma.province.count(),
    warehouses: await prisma.warehouse.count(),
    vehicleTypes: await prisma.vehicleType.count(),
    vehicles: await prisma.vehicle.count(),
    routes: await prisma.route.count(),
    settings: await prisma.setting.count(),
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
