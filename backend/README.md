# SAA 2025 backend (Supabase)

Local Supabase stack for the web app: Auth (Google) and Postgres (awards, event settings).
Needs Docker running.

## Setup

```bash
npm install
cp .env.example .env
```

Fill `.env` with a Google OAuth client (Google Cloud Console → Credentials → OAuth client, type "Web application").
Authorized redirect URI on Google: `http://127.0.0.1:54321/auth/v1/callback`.

| Variable | Meaning |
|---|---|
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | Google OAuth client secret |

## Commands

| Command | What it does |
|---|---|
| `npm start` | Start the stack; applies migrations and the seed on first start |
| `npm run status` | Print the API URL and keys (copy the URL and publishable key into `web/.env.local`) |
| `npm run reset` | Drop the local database, re-apply migrations and `supabase/seed.sql` |
| `npm run dev-user` | Give the 30 seeded sample people (`sunner01`–`sunner30@example.com`, `sunner01` is the admin) a fresh shared password and write `DEV_LOGIN_*` into `web/.env.local`, for signing in without Google. Run it again after every `npm run reset` |
| `npm stop` | Stop the stack |

Restart the stack after changing `.env` or `supabase/config.jsonc`.

## Data

| Table | Holds | Access |
|---|---|---|
| `awards` | One row per award: order, picture, quantity, prize in VND | Read: signed-in users. Write: nobody through the API |
| `award_translations` | Award text per language (`vi`, `en`) | same |
| `event_settings` | Single row: event start time (drives the countdown and the date) and venue | same |

Row level security is on for every table, and new tables are not exposed through the API without explicit grants.
Award and event content ships in a migration; change it with a new migration (Studio at http://127.0.0.1:54323 is fine for local experiments).
The English text is machine-translated and needs review before release.

## Sign-in rules

- Only Google sign-in creates accounts. The `only_google_signups` database hook rejects every other signup, including email and password.
- Local development can skip Google: after `npm run dev-user`, open `/auth/dev-login` in the web app. That route answers 404 unless the app runs in development mode against local Supabase with a dev user configured.
- Any Google account can sign in. There is no company-domain restriction yet.
- Logging out clears the session of that browser. An access token that was copied elsewhere stays valid until it expires (one hour at most).

## Going beyond local

`supabase/config.jsonc` holds local values (localhost redirect URLs). For a hosted project, set the site URL, the redirect allow-list,
the Google provider and the `before_user_created` hook in that project's own settings, then apply the migrations with `supabase db push`.
