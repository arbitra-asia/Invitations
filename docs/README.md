# Invitations By Arbitra

Bilingual (English and Myanmar) digital invitations. A host creates a card at `/create`, publishes it, and guests open `/{slug}`. RSVPs, wishes, and gift QR details live on that public card. The product site name in the UI is Invitations By Arbitra. The intended public host is `invitations.arbitra.asia`.

Event types: `wedding`, `birthday`, `party`, `corporate`, `general`. Plans: Basic 45,000 MMK, Standard 95,000 MMK, Premium 165,000 MMK.

## Stack

- React 19, TypeScript, Vite 8, Tailwind CSS 4
- Express server in `server.ts` (`tsx` in development)
- Firebase Auth, a named Cloud Firestore database, Firebase Storage
- Google Maps (`VITE_GOOGLE_MAPS_API_KEY`) and Gemini translation (`GEMINI_API_KEY`)
- Lockfile: `bun.lock`. Scripts also run with npm.

## Run

```bash
npm install
cp .env.example .env
npm run dev
```

Dev server: `http://localhost:3000`.

```bash
npm run lint    # tsc --noEmit
npm test        # vitest
npm run build
npm start       # NODE_ENV=production node server.ts
npm run check:design-assets
```

## Environment variable names

Client / Vite:

- `VITE_APPCHECK_RECAPTCHA_SITE_KEY`
- `VITE_APPCHECK_DEBUG`
- `VITE_GOOGLE_MAPS_API_KEY`
- `VITE_FACEBOOK_APP_ID`
- `DISABLE_HMR`

Server:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_DATABASE_ID`
- `FIREBASE_API_KEY`
- `GEMINI_API_KEY`
- `APP_URL`
- `PORT`
- `NODE_ENV`

The browser Firebase project is also configured in `firebase-applet-config.json`. Do not put server secrets in that file. See [DEPLOY.md](./DEPLOY.md) and [APPCHECK.md](./APPCHECK.md).

## Docs

- [ARCHITECTURE.md](./ARCHITECTURE.md) — folders, data model, links, themes
- [API.md](./API.md) — HTTP routes and Firestore service functions
- [HANDOVER.md](./HANDOVER.md) — done, not done, next build
- [DEPLOY.md](./DEPLOY.md) — hosting and operations
- [LAUNCH_CHECKLIST.md](./LAUNCH_CHECKLIST.md) — before the first paying customer
- [TESTING.md](./TESTING.md) — manual and automated checks
- [TESTING.md](./TESTING.md) — manual and automated checks
