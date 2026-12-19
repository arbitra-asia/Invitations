# Deploy

## What this repo actually configures

- Local and Node hosting: `npm run build` then `npm start`. `server.ts` serves the SPA and the `/api/*` handlers.
- `netlify.toml`: build `npm run build`, publish `dist`, rewrite `/*` to `/index.html`. No functions folder is present.
- `vercel.json`: rewrite non-`api` paths to `/index.html`. Serverless entry for `api/` is not declared in this repo beyond that rewrite file.
- Firebase: `firebase.json` points rules at named database `ai-studio-invitations-1cfb02b3-8488-4c34-894f-17a67eec8696` in project `steel-forklift-b7jcg`.

To serve guest writes, translation, calendar files, and crawler previews, deploy the Express server or add a host that runs `api/*.ts`. A static `dist` upload alone serves pages, not those APIs.

## Domain

The UI and metadata use `invitations.arbitra.asia`. Company site: `arbitra.asia`. Point the invitation host at the running app. Set `APP_URL` if Open Graph cannot read the request host.

Firebase Auth authorized domains must include the production host.

## Environment

Set names from [README.md](./README.md). Server routes need `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, and `FIREBASE_API_KEY`. Translation also needs `GEMINI_API_KEY`. Maps need `VITE_GOOGLE_MAPS_API_KEY` at build time; without it the draft form uses a city/venue text field.

Browser Firebase config currently lives in `firebase-applet-config.json`. Keep that file aligned with the production project. Do not commit `.env`.

Deploy rules after every rules change:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules,storage
```

Use the Firebase project that owns the named database (`steel-forklift-b7jcg` in the checked-in client config).

App Check: follow [APPCHECK.md](./APPCHECK.md). Leave Console enforcement off until `VITE_APPCHECK_RECAPTCHA_SITE_KEY` is set.

## Backups

The repository has no backup script, scheduled export, or restore runbook. Before launch, turn on Firestore export or backups in Google Cloud for the named database, and keep Storage versioning or a bucket copy for `invitations/`. Soft-deleted weddings remain in Firestore until an admin hard-deletes them.

## Monitoring

The repository has no uptime check, error tracker, or log drain. Watch at least:

- App process / host health for `server.ts`
- `/api/public` 4xx and 5xx
- Firebase Auth, Firestore, and Storage usage
- Gemini quota if translation is enabled
- Maps quota. The app already shows a banner on `gmp-quota-exceeded`

Admin queue analytics (`draft_started`, `preview_shared`, `claim_submitted`) are product counters, not infrastructure monitoring.
