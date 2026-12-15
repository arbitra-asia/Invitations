# Firebase App Check (launch checklist)

Guest RSVP, wish, preview, and analytics mutations go through `/api/public` with per-IP rate limits. Firestore security rules still require `request.app` on any **direct client** creates so spam cannot bypass the API.

## Before enabling App Check enforcement in Firebase Console

1. Create a reCAPTCHA v3 (or Enterprise) site key for the production domain.
2. Set `VITE_APPCHECK_RECAPTCHA_SITE_KEY` in the host environment (and optionally `recaptchaSiteKey` in local config for applet builds).
3. Confirm the client initializes App Check (`isAppCheckConfigured === true`) and that `/api/public` receives `X-Firebase-AppCheck` on guest writes.
4. Only then turn on **Enforce** for Firestore / Storage App Check in Firebase Console.

Until the site key is provisioned, leave enforcement **off**. Public guest flows remain protected by the rate-limited API path; direct client writes stay blocked by rules that require App Check tokens guests cannot mint without a key.
