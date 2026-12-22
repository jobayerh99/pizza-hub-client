# PizzaHub — Frontend

PizzaHub is a pizza ordering & delivery platform connecting customers, pizza
vendors, and admins. Customers browse approved menus and place orders;
vendors manage menu items and customer orders; their Premium subscription
(Stripe, one-time $20 for one year — activation only via verified Stripe
webhooks in the Express backend) unlocks unlimited menu items and featured
placement; admins approve menus, manage users, and audit transactions.

- **Client repository:** https://github.com/jobayerh99/pizza-hub-client
- **Server repository:** https://github.com/jobayerh99/pizza-hub-server
- **Live URL:** not deployed yet (set `BETTER_AUTH_URL` and `NEXT_PUBLIC_SERVER_URL` to the production origins when deploying — see `.env.example`).

## Tech stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui (Base UI) + lucide-react icons
- Better Auth (email/password + Google OAuth) with MongoDB adapter — **auth lives only here**, never in Express
- `next-themes` (light/dark/system, persisted), `framer-motion` (homepage reveals, reduced-motion aware), `sonner` (toasts)

## Run locally

```bash
npm install
cp .env.example .env   # then fill in real values (never commit .env)
npm run dev            # http://localhost:3000
```

The Express server (`pizza-hub-server`) must also be running (default
`http://localhost:5000`) and both apps must share the same `MONGODB_URI` /
database. Scripts: `npm run dev`, `npm run build`, `npm run start`,
`npm run lint`, `npm run typecheck`.

## Environment variables (names only — see `.env.example`)

| Variable | Purpose |
|---|---|
| `BETTER_AUTH_SECRET` | Better Auth signing secret (server-side) |
| `BETTER_AUTH_URL` | Canonical app origin; also the JWT issuer |
| `BETTER_AUTH_JWT_ISSUER` / `BETTER_AUTH_JWT_AUDIENCE` | JWT plugin issuer/audience (must match server) |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Browser-safe auth base URL (optional; defaults to same origin) |
| `MONGODB_URI`, `MONGODB_DATABASE` | MongoDB Atlas (same DB as the server; Better Auth uses it directly) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `NEXT_PUBLIC_SERVER_URL` | Express API base URL used by `lib/api.ts` |

Stripe secret key, webhook secret, and ImgBB key must **never** be defined in
this app — all payment/image business operations go through Express.

## How it fits together

- `lib/api.ts` — centralized Express client: fetches a short-lived Better
  Auth JWT from `/api/auth/token` (in-memory only), sends it as
  `Authorization: Bearer …`, unwraps `{ success, data }`.
- Role checks happen three ways (defense in depth): `proxy.ts` (session
  cookie presence only), server layouts via `lib/auth-guard.ts` (role from
  the trusted server session/DB), and Express (JWT + MongoDB role on every
  protected API). Frontend navigation is never authorization.
- Pages: `/` (hero, featured, categories, Why PizzaHub, How It Works),
  `/browse-menu`, `/menu/[id]` (order form for customers),
  `/customer-dashboard`, `/vendor-dashboard` (+ menu CRUD, orders,
  `/subscription`), `/admin-dashboard` (overview with charts, users, menu
  approval, transactions), `/profile/settings`, `/payment/success`,
  `/payment/cancel`, `/sign-in`, `/sign-up`.
- The payment success page only *polls* Express subscription status — it
  never activates Premium; only the verified Stripe webhook (in Express) does.
