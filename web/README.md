# SAA 2025 web

The Sun* Annual Awards 2025 site: Login, Homepage, Awards, Sun* Kudos (board, Spotlight, write and edit a kudo, hearts, Secret Box), profiles, notifications, community standards, the admin area and the prelaunch countdown.
Next.js App Router, TypeScript, Tailwind, next-intl (VN / EN) and Supabase (Auth with Google sign-in, Postgres for all data).

## Setup

Start the local Supabase stack first (see [../backend/README.md](../backend/README.md)), then:

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local`:

| Variable | Meaning |
|---|---|
| `SUPABASE_URL` | Supabase API URL. Local: `http://127.0.0.1:54321` |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key, printed by `npm run status` in `backend/` |

Both are read on the server only. The Google OAuth client is configured in Supabase, not here.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run test` / `npm run test:coverage` | Unit tests (Vitest); coverage bar 90% lines / 80% branches on `src/lib`, `src/hooks` |
| `npm run test:e2e` | Playwright on port 3100. Needs the local Supabase stack running and no other `next dev` of this app (Next allows one per folder); recreates its own `e2e.*` test users on every run, no Google account needed. Spec files run in parallel against the one local database; files named `*.serial.spec.ts` (the prelaunch lock and the full journey) run alone afterwards because they change settings every user shares |
| `VISUAL_OUT=<folder> npx playwright test e2e/visual` | Full-page screenshots at the Figma frame widths, 768 and 375 |

## Routes

Every route except `/login` requires sign-in (`src/proxy.ts`, and again in each page or layout).

| Route | What it is |
|---|---|
| `/login` | Public; signed-in visitors are sent to `/` |
| `/` | Homepage with the event countdown |
| `/awards` | Awards; `/awards#<slug>` opens on that award |
| `/kudos` | Live board: highlights, Spotlight, feed with hashtag and department filters, statistics, Secret Box. `?kudo=<id>` opens one kudo |
| `/profile`, `/profile/<id>` | My profile (sent and received kudos, icon collection, edit a kudo) and another person's profile |
| `/notifications` | All notifications; the bell in the header shows the latest |
| `/standards` | Community standards (static text) |
| `/admin`, `/admin/review`, `/admin/users`, `/admin/settings` | Admins only (403 for everyone else): overview per unit, spam review, users and roles, double-heart campaigns |
| `/admin/export/overview`, `/review`, `/users` | CSV (UTF-8 with BOM) of the rows matching the query string; admins only |
| `/prelaunch` | Countdown shown instead of every other page while `event_settings.opens_at` is in the future; admins are not locked |
| `/auth/callback` | Where Supabase returns after Google sign-in |
| `/auth/dev-login` | Development only: signs in a seeded sample person after `npm run dev-user` in `backend/` (`sunner02` by default; `?as=sunner01@example.com` for the admin, any `sunnerNN@example.com` for someone else). 404 otherwise |
| `/dev/ui` | Development only: samples of the shared modal, side panel, toast, avatar and empty state |

The dev server listens on this machine only (`127.0.0.1`), because the development sign-in can reach an admin.

The prelaunch lock is a screen, not a security rule: it only redirects pages, it lets requests through if the lock check itself fails, and the database functions stay callable by signed-in users while it is on. Everything else is enforced in the database. The pages are a second check only. The database decides who may read or change what: the browser reads through views and writes through database functions, so the rules hold for direct API calls too (see [../backend/README.md](../backend/README.md)).

Interface text lives in `messages/vi.json` and `messages/en.json` (same keys, checked by a unit test). Award details, the event time and the venue come from Supabase migrations; sample people and kudos come from `backend/supabase/seed.sql`. The English text is machine-translated and needs review before release.
