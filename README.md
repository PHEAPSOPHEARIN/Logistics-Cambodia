# Logistics Platform (Node.js)

Port of the Laravel API in `logistic-api`. Done so far: auth, and the admin pages (applications, shops, warehouses, routes, vehicles, pricing, settings)
with their APIs, and a first Flutter app in [mobile/](mobile/README.md). Not started: price calculation, orders and delivery, the shop portal pages, AI screening.

## Run the backend

Needs Node 22.12+ and Docker.

```bash
docker compose up -d --wait      # MySQL on 3307, Redis on 6380 (Redis holds rate limits)
cd backend
cp .env.example .env             # fill in the two JWT secrets and SEED_ADMIN_PASSWORD
npm install
npx prisma generate
npm run db:migrate
npm run db:seed                  # safe to re-run
npm run dev
```

API: http://localhost:3001/api/v1/health. Swagger (non-production): http://localhost:3001/api/docs

Tests: `npm test`, and `npm run test:e2e` (needs the database running).

## Run the web app

Start the backend first, then:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                      # http://localhost:3000
```

Sign in with the seeded dev accounts from `backend/.env` (both use `SEED_ADMIN_PASSWORD`).

To add an account or change a password: `npm run user:create -- you@example.com "your-password" admin` (run in `backend`; role `admin` or `shop`).

- `npm test`: unit tests
- `npm run test:e2e`: browser tests; needs the backend running, `npm run build` done, and once `npx playwright install chromium`
- `npm run api:types`: regenerate `src/lib/api-types.ts` after API changes

## Before deploying

- The browser talks only to the web server. `API_URL` is server-only; tokens stay in httpOnly cookies.
- The reverse proxy in front of the web app must set `X-Forwarded-For` (nginx: `$proxy_add_x_forwarded_for`),
  and the API's `TRUST_PROXY` must list the web server's address. Otherwise rate limits are wrong or can be bypassed.
- Password reset emails are not sent yet; there is no mail or SMS worker.
