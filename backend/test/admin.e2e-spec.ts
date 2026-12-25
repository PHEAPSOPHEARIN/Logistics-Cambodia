import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { hashPassword } from '../src/modules/auth/password';
import { PrismaService } from '../src/prisma/prisma.service';

describe('admin API', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let token: string;
  let customer: string;
  let adminId: number;
  const run = Date.now().toString().slice(-7);
  const adminEmail = `e2e-admin-${run}@example.com`;
  const shopPhone = `071${run}`;
  const customerPhone = `072${run}`;

  const call = (method: 'get' | 'post' | 'put' | 'delete', path: string, bearer = token) =>
    request(app.getHttpServer())[method](`/api/v1/${path}`).set('Authorization', `Bearer ${bearer}`);
  const login = async (identifier: string, password: string) =>
    (await request(app.getHttpServer()).post('/api/v1/auth/login').send({ identifier, password }).expect(200)).body;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ThrottlerStorage)
      .useValue({ increment: async () => ({ totalHits: 1, timeToExpire: 60, isBlocked: false, timeToBlockExpire: 0 }) })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    prisma = app.get(PrismaService);
    const password = await hashPassword('admin-pass-123');
    adminId = (await prisma.user.create({ data: { email: adminEmail, name: 'E2E', role: 'admin', password } })).id;
    await prisma.user.create({ data: { phone: customerPhone, name: 'Customer', password } });
    token = (await login(adminEmail, 'admin-pass-123')).accessToken;
    customer = (await login(customerPhone, 'admin-pass-123')).accessToken;
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({ where: { OR: [{ email: adminEmail }, { phone: { in: [shopPhone, customerPhone] } }] } });
    const ids = users.map((u) => u.id);
    await prisma.shop.deleteMany({ where: { ownerUserId: { in: ids } } });
    await prisma.shopApplication.deleteMany({ where: { phone: shopPhone } });
    await prisma.activityLog.deleteMany({ where: { causerId: { in: ids } } });
    await prisma.vehicle.deleteMany({ where: { licensePlate: `E2E-${run}` } });
    await prisma.warehouse.deleteMany({ where: { name: `E2E ${run}` } });
    await prisma.vehicleType.deleteMany({ where: { name: `E2E ${run}` } });
    await prisma.revokedToken.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('is closed to customers', async () => {
    for (const path of ['shops', 'shop-applications', 'warehouses', 'routes', 'vehicles', 'vehicle-types', 'pricing', 'activity']) {
      await call('get', `admin/${path}`, customer).expect(403);
    }
  });

  it('pages through lists without exposing internal ids', async () => {
    const first = (await call('get', 'admin/routes?limit=2').expect(200)).body;
    const second = (await call('get', `admin/routes?limit=2&cursor=${first.nextCursor}`).expect(200)).body;
    expect(first.data).toHaveLength(2);
    expect(second.data[0].uuid).not.toBe(first.data[1].uuid);
    expect(first.data[0]).not.toHaveProperty('id');
  });

  it('approves an application once, creating the shop and its owner', async () => {
    const body = { applicantName: 'Sok', phone: shopPhone, businessName: `E2E Shop ${run}` };
    const application = (await call('post', 'shop-applications', customer).send(body).expect(201)).body;
    await call('post', 'admin/shop-applications').send(body).expect(409);
    await call('put', `admin/shop-applications/${application.uuid}/review`).send({ status: 'rejected' }).expect(422);

    const reviewed = (await call('put', `admin/shop-applications/${application.uuid}/review`).send({ status: 'approved' }).expect(200)).body;
    expect(reviewed.status).toBe('approved');
    await call('put', `admin/shop-applications/${application.uuid}/review`).send({ status: 'approved' }).expect(409);

    const owner = await login(shopPhone, reviewed.temporaryPassword);
    expect(owner.user).toMatchObject({ role: 'shop', mustChangePassword: true });

    const [shop] = (await call('get', `admin/shops?search=${run}`).expect(200)).body.data;
    expect(shop).toMatchObject({ ownerPhone: shopPhone, billingCycle: 'monthly', status: 'active' });
    const updated = (
      await call('put', `admin/shops/${shop.uuid}`)
        .send({ creditLimitUsd: 500, status: 'suspended', customPricing: { discount_percentage: 10, size_prices: { s: 1 } } })
        .expect(200)
    ).body;
    expect(updated).toMatchObject({ creditLimitUsd: 500, customPricing: { discount_percentage: 10, size_prices: { s: 1 } } });
    await call('put', `admin/shops/${shop.uuid}`).send({ customPricing: { discount_percentage: 200 } }).expect(422);
    await call('delete', `admin/shops/${shop.uuid}`).expect(409);
  });

  it('manages warehouses, their users, and vehicles', async () => {
    const [province] = (await call('get', 'provinces').expect(200)).body;
    const warehouse = (
      await call('post', 'admin/warehouses')
        .send({ name: `E2E ${run}`, provinceUuid: province.uuid, isHub: false, status: 'active' })
        .expect(201)
    ).body;
    await call('post', `admin/warehouses/${warehouse.uuid}/users`).send({ identifier: customerPhone }).expect(204);
    await call('post', `admin/warehouses/${warehouse.uuid}/users`).send({ identifier: customerPhone }).expect(409);
    const [member] = (await call('get', `admin/warehouses/${warehouse.uuid}/users`).expect(200)).body;
    await call('delete', `admin/warehouses/${warehouse.uuid}/users/${member.uuid}`).expect(204);

    const type = (await call('post', 'admin/vehicle-types').send({ name: `E2E ${run}`, status: 'active' }).expect(201)).body;
    const vehicle = (
      await call('post', 'admin/vehicles')
        .send({ name: 'E2E', vehicleTypeUuid: type.uuid, licensePlate: `E2E-${run}`, isDefault: false, status: 'available' })
        .expect(201)
    ).body;
    await call('put', `admin/vehicles/${vehicle.uuid}`).send({ driver: customerPhone }).expect(400);
    await call('delete', `admin/vehicle-types/${type.uuid}`).expect(409);
    await call('delete', `admin/vehicles/${vehicle.uuid}`).expect(204);
    await call('delete', `admin/vehicle-types/${type.uuid}`).expect(204);
  });

  it('validates pricing and keeps the current value', async () => {
    const before = (await call('get', 'admin/pricing').expect(200)).body;
    await call('put', 'admin/pricing/base_rate').send({ value: { amount: -5 } }).expect(422);
    await call('put', 'admin/pricing/nope').send({ value: 1 }).expect(404);
    await call('put', 'admin/pricing/base_rate').send({ value: before.base_rate }).expect(200);
    expect((await call('get', 'admin/activity').expect(200)).body[0]).toMatchObject({ event: 'pricing.updated' });
  });

  it('bulk-seeds only missing routes', async () => {
    expect((await call('post', 'admin/routes/bulk-seed').expect(200)).body).toEqual({ created: 0 });
    expect(adminId).toBeGreaterThan(0);
  });
});
