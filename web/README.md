# SAA 2025 web

Login, Homepage SAA and the Awards System page of Sun* Annual Awards 2025.
Next.js App Router, TypeScript, Tailwind, next-intl (VN / EN) and Auth.js with Google sign-in.

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local`:

| Variable | Meaning |
|---|---|
| `AUTH_SECRET` | Session signing secret (`npx auth secret`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth client. Redirect URI: `http://localhost:3000/api/auth/callback/google` |
| `NEXT_PUBLIC_EVENT_START_AT` | Countdown target, ISO-8601 with offset, e.g. `2025-12-26T18:30:00+07:00` |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run test` / `npm run test:coverage` | Unit tests (Vitest); coverage bar 90% lines / 80% branches on `src/lib`, `src/hooks` |
| `npm run test:e2e` | Playwright on port 3100; signs in with a locally minted session cookie, no Google account needed |
| `VISUAL_OUT=<folder> npx playwright test e2e/visual` | Full-page screenshots at the Figma frame widths, 768 and 375 |

## Routes

- `/login` — public; signed-in visitors are sent to `/`.
- `/` and `/awards` — require sign-in (`src/proxy.ts`). `/awards#<slug>` opens on that award.

Text lives in `messages/vi.json` and `messages/en.json` (same keys, checked by a unit test). The English text is machine-translated and needs review before release.
