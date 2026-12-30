# How SAA 2025 is checked for real

Needs Docker and the local Supabase stack (`npm start` in `backend/`). Stop any `next dev` of `web/` first: the browser tests start their own on port 3100.

## static
- purpose: Lint and typecheck the web app
- kind: smoke
- when: web/**

```bash
cd web && npm run lint && npm run typecheck
```

## unit
- purpose: Unit tests with the coverage bar (90% lines, 80% branches on src/lib and src/hooks)
- kind: smoke
- when: web/src/**, web/messages/**

```bash
cd web && npm run test:coverage
```

## database
- purpose: Apply new migrations and run the database rule tests (who may read and change what)
- kind: real
- when: backend/supabase/**

```bash
cd backend && npx supabase migration up && npx supabase test db
```

## build
- purpose: Production build of the web app
- kind: build
- when: web/**
- timeout: 900

```bash
cd web && npm run build
```

## browser
- purpose: Drive the real app in a browser against local Supabase, ending with the prelaunch lock and the full kudo journey
- kind: ui
- when: web/**, backend/supabase/**
- needs: database
- timeout: 1200

```bash
cd web && npm run test:e2e
```

## google-sign-in
- purpose: Sign in with a real Google account
- kind: real
- manual: needs a Google OAuth client in backend/.env and a person at the browser; the automated tests sign in without Google

```bash
echo "Open http://localhost:3000/login and sign in with Google"
```
