# SAA 2025 backend (Supabase)

Local Supabase stack for the web app: Auth (Google) and Postgres (awards, event settings, people, kudos, Secret Boxes, notifications, admin functions).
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
| `npx supabase test db` | Run the database tests in `supabase/tests/` (pgTAP) |
| `npx supabase migration up` | Apply migrations added since the stack was started |
| `npm stop` | Stop the stack |

Restart the stack after changing `.env` or `supabase/config.jsonc`.

## Data

Row level security is on for every table, and nothing is exposed through the API without an explicit grant.
Signed-in users read through views that hide what they may not see, and write only through the functions below; the service role is for scripts and tests.

| Table | Holds |
|---|---|
| `awards`, `award_translations` | Awards and their text per language (`vi`, `en`) |
| `event_settings` | Single row: event start time and venue (homepage countdown), and `opens_at`, the prelaunch lock: while it is in the future, users see only the countdown page. `null` (the default) means no lock. Set it in Studio or a migration |
| `departments`, `profiles` | Units and people; `profiles.role` is `user` or `admin` |
| `hashtags`, `kudos`, `kudo_hashtags`, `kudo_images`, `hearts` | Kudos and reactions; `kudos.status` is `public` or `spam` |
| `campaigns` | Double-heart windows; they cannot overlap |
| `secret_boxes`, `badges`, `user_badges`, `gift_awards` | One box per 5 heart points on kudos you sent; each box holds one of 6 icons, fixed when the box is granted; all 6 earn one gift |
| `notifications` | Per-person notices, written by triggers |

| Read through | For |
|---|---|
| `kudos_feed`, `profile_stats`, `profile_badges`, `latest_gifts`, spotlight views | Board, profiles and statistics. An anonymous kudo never exposes its sender here |
| `notifications` (own rows only) | Bell and notifications page |

| Function | Who | Does |
|---|---|---|
| `my_profile`, `touch_last_login` | signed-in | Own profile; records the last login |
| `send_kudo`, `update_kudo`, `toggle_heart` | signed-in | Write a kudo, edit your own, give or take back a heart (worth 2 during a campaign) |
| `open_secret_box` | signed-in | Opens your oldest unopened box |
| `mark_notification_read`, `mark_all_notifications_read` | signed-in | Own notifications |
| `event_locked` | signed-in | Whether the prelaunch lock applies to the caller (never to an admin) |
| `set_kudo_status` | admin | Mark a kudo spam or restore it |
| `admin_overview`, `admin_kudos`, `admin_users` | admin | Admin tables; `admin_kudos` shows the real sender of anonymous kudos |
| `set_user_role` | admin | Change someone else's role |
| `save_campaign`, `delete_campaign` | admin | Campaigns; a finished one cannot be changed, none can be created in the past |

Every admin function checks the caller's role itself and answers `ADMIN_ONLY` otherwise.
Award and event content ships in a migration; change it with a new migration (Studio at http://127.0.0.1:54323 is fine for local experiments).
The English text is machine-translated and needs review before release.

## People for local work

- `supabase/seed.sql` creates 30 sample people (`sunner01`–`sunner30@example.com`) with kudos, hearts and one past campaign; `sunner01` is the admin. `npm run dev-user` gives them a password for `/auth/dev-login`.
- The browser tests create and remove their own `e2e.*@example.com` users on every run.
- To make a real account an admin: `update public.profiles set role = 'admin' where email = '<address>';` in Studio, or use the User page of the admin area once one admin exists.

## Sign-in rules

- Only Google sign-in creates accounts. The `only_google_signups` database hook rejects every other signup, including email and password.
- Local development can skip Google: after `npm run dev-user`, open `/auth/dev-login` in the web app. That route answers 404 unless the app runs in development mode against local Supabase with a dev user configured.
- Any Google account can sign in. There is no company-domain restriction yet.
- Logging out clears the session of that browser. An access token that was copied elsewhere stays valid until it expires (one hour at most).

## Going beyond local

`supabase/config.jsonc` holds local values (localhost redirect URLs). For a hosted project, set the site URL, the redirect allow-list,
the Google provider and the `before_user_created` hook in that project's own settings, then apply the migrations with `supabase db push`.
