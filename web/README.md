# SAA 2025 web

Login, Homepage SAA and the Awards System page of Sun* Annual Awards 2025.
Next.js App Router, TypeScript, Tailwind, next-intl (VN / EN) and Supabase (Auth with Google sign-in, Postgres for award and event data).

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
| `npm run test:e2e` | Playwright on port 3100. Needs the local Supabase stack running and no other `next dev` of this app (Next allows one per folder); creates a throwaway test user there, no Google account needed |
| `VISUAL_OUT=<folder> npx playwright test e2e/visual` | Full-page screenshots at the Figma frame widths, 768 and 375 |

## Routes

- `/login` — public; signed-in visitors are sent to `/`.
- `/` and `/awards` — require sign-in (`src/proxy.ts`, and again in each page). `/awards#<slug>` opens on that award.
- `/auth/callback` — where Supabase returns after Google sign-in.
- `/auth/dev-login` — development only: signs in a seeded sample person after `npm run dev-user` in `backend/` (`sunner02` by default; `?as=sunner01@example.com` for the admin, any `sunnerNN@example.com` for someone else). 404 otherwise.
- `/dev/ui` — development only: samples of the shared modal, side panel, toast, avatar and empty state.
- The dev server listens on this machine only (`127.0.0.1`), because the development sign-in can reach an admin.

Interface text lives in `messages/vi.json` and `messages/en.json` (same keys, checked by a unit test). Award details, the event time and the venue come from Supabase (`backend/supabase/seed.sql`). The English text is machine-translated and needs review before release.
