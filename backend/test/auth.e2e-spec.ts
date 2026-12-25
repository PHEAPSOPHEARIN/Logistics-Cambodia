import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

describe('auth', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const phone = `0${Date.now().toString().slice(-9)}`;
  const password = 'correct-horse-1';

  const post = (path: string, body?: object, token?: string) => {
    const req = request(app.getHttpServer()).post(`/api/v1/auth/${path}`);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body);
  };
  const me = (token: string) =>
    request(app.getHttpServer()).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
  const login = () => post('login', { identifier: phone, password }).expect(200);

  beforeAll(async () => {
    // Rate limiting is checked separately so it cannot make these tests flaky.
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ThrottlerStorage)
      .useValue({ increment: async () => ({ totalHits: 1, timeToExpire: 60, isBlocked: false, timeToBlockExpire: 0 }) })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (user) {
      await prisma.revokedToken.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
    await app.close();
  });

  it('registers a customer and never returns the password', async () => {
    const res = await post('register', { name: 'Test', phone, password }).expect(201);
    expect(res.body.user).toMatchObject({ phone, role: 'general' });
    expect(JSON.stringify(res.body)).not.toContain('$2b$');
    await me(res.body.accessToken).expect(200);
  });

  it('rejects a duplicate phone, a short password and a self-assigned role', async () => {
    await post('register', { name: 'Test', phone, password }).expect(409);
    await post('register', { name: 'Test', phone: '099999999', password: 'short' }).expect(422)
      .expect((res) => expect(res.body.errors.password).toHaveLength(1));
    await post('register', { name: 'Test', phone: '099999998', password, role: 'admin' }).expect(422);
  });

  it('logs in with a differently formatted phone, and rejects a wrong password', async () => {
    await post('login', { identifier: `+855${phone.slice(1)}`, password }).expect(200);
    await post('login', { identifier: phone, password: 'wrong-password' }).expect(401);
    await post('login', { identifier: 'nobody@example.com', password }).expect(401);
  });

  it('rotates refresh tokens, and replaying an old one ends the session', async () => {
    const first = (await login()).body;
    const second = (await post('refresh', { refreshToken: first.refreshToken }).expect(200)).body;
    await me(second.accessToken).expect(200);

    // Age the used token past the grace window.
    const user = await prisma.user.findUniqueOrThrow({ where: { phone } });
    await prisma.revokedToken.updateMany({
      where: { userId: user.id, reason: 'rotated' },
      data: { createdAt: new Date(Date.now() - 60_000) },
    });

    await post('refresh', { refreshToken: first.refreshToken }).expect(401);
    await me(second.accessToken).expect(401);
    await post('refresh', { refreshToken: second.refreshToken }).expect(401);
  });

  it('does not accept a refresh token as an access token', async () => {
    const { refreshToken } = (await login()).body;
    await me(refreshToken).expect(401);
  });

  it('logs out one session and leaves the others', async () => {
    const [a, b] = [(await login()).body, (await login()).body];
    await post('logout', undefined, a.accessToken).expect(204);
    await me(a.accessToken).expect(401);
    await post('refresh', { refreshToken: a.refreshToken }).expect(401);
    await me(b.accessToken).expect(200);
  });

  it('cuts off a blocked user immediately', async () => {
    const { accessToken } = (await login()).body;
    await prisma.user.update({ where: { phone }, data: { blockedAt: new Date() } });
    await me(accessToken).expect(401);
    await post('login', { identifier: phone, password }).expect(401);
    await prisma.user.update({ where: { phone }, data: { blockedAt: null } });
  });
});
