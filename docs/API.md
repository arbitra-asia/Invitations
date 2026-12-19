# API

There is no separate REST backend for studio data. The browser talks to Firestore and Storage under `firestore.rules` and `storage.rules`. HTTP handlers in `api/` are mounted by `server.ts`.

Auth below means: none, Firebase ID token, verified host, or admin.

## HTTP

### `POST /api/public`

No Firebase user. Same-origin if an `Origin` header is sent. Optional `X-Firebase-AppCheck`. Per-IP limits in a process-local map: RSVP 10 / 10 min, wish 10 / 10 min, preview 6 / 10 min, analytics 30 / 10 min.

Needs `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_API_KEY`. Missing config returns 503.

Body always includes `action`.

| action | Input | Output |
| --- | --- | --- |
| `rsvp` | `invitationId`, `guestName`, optional `phone`, `guestCode`, `attending`, `seats`, `mealChoice`, `notes`, `ownerUid` | `{ id }` |
| `wish` | `invitationId`, `guestName`, `message`, optional `relationship`, `approved`, `ownerUid` | `{ id }` |
| `preview` | draft card fields (`content`, `events`, `designId`, …), optional `coverDataUrl` | `{ token }` |
| `analytics` | `type`, optional `plan` | `{ id }` |

Errors: 400, 403, 405, 429, 502, 503. Rules still decide whether the Firestore write is allowed. RSVP and wish writes require the invitation to be active and unexpired.

### `POST /api/translate`

Signed-in Firebase user. Header `Authorization: Bearer {idToken}`. The handler checks that the token belongs to a user. It does not check `emailVerified`. Needs `FIREBASE_API_KEY` and `GEMINI_API_KEY`. Same-origin check. 20 requests / 10 min per IP.

Input: `{ text, sourceLang?, targetLang? }`. `targetLang` `en` translates to English; any other value translates to Myanmar. Output: `{ text }`. Text is capped at 1200 characters. Model: `gemini-2.0-flash`. Errors: 400, 401, 403, 405, 429, 502, 503.

### `GET /api/ics`

No auth. Query: `slug`, `title`, optional `events` JSON (`t`, `s`, `v`, `a`), or `eventTitle`, `start`, `venue`, `address`. Returns a `.ics` download. Event times without a zone are treated as Asia/Yangon. Each event lasts 2 hours.

### `GET /api/og`

No auth. Query `path`. Returns HTML Open Graph tags and always responds 200. Uses the same Firebase server env vars. An expired live link gets an “Invitation Link Removed” title. A missing or inactive invitation keeps the brand title and image. A live preview uses the draft names. An expired preview uses “Draft Link Expired”. Crawler requests to invitation paths are rewritten to this handler by `server.ts` and `middleware.ts`.

## Client service functions

File: `src/services/firestoreService.ts`. Failures throw via `handleFirestoreError` unless noted.

### Public reads

| Function | Input | Output | Auth |
| --- | --- | --- | --- |
| `resolveInvitationBySlug` | slug | `{ invitation, statusReason? }` | Public, subject to rules |
| `fetchPublicInvitationBundles` | invitationId, optional guestCode | media, approved wishes, matched guest | Public for a live invitation |
| `fetchFamilyPreview` | token | preview or null | Public get if unexpired |
| `fetchDesignById` | designId | template or null | Published, or admin |
| `fetchPublishedDesigns` | none | published templates | Public list of published designs |
| `isSlugAvailable` | slug | boolean | Public get. False for reserved or invalid slugs. A reserved slug past `reservedUntil`, or a slug past `expiresAt`, counts as available. Returns true on read error |

### Guest writes

| Function | Input | Output | Auth |
| --- | --- | --- | --- |
| `submitGuestRsvp` | invitationId, ownerUid, RSVP fields | rsvp id | Calls `/api/public` |
| `submitGuestWish` | invitationId, ownerUid, autoApprove, wish fields | wish | Calls `/api/public` |
| `publishFamilyPreview` | invitation, coverDataUrl | token | Calls `/api/public` |

### Host

| Function | Input | Output | Auth |
| --- | --- | --- | --- |
| `findCoupleInvitations` | user, isAdmin | invitations; hosts do not see `deleted` | Verified user |
| `fetchInvitationById` | id | invitation or null | Owner, admin, or public if live |
| `fetchStudioSubcollections` | invitationId, ownerUid, isAdmin | guests, rsvps, wishes, media | Owner or admin |
| `claimDraftInvitation` | user, invitation, media, paymentMethod?, paymentRef? | invitationId, slug | Verified user. Creates `pending_approval` |
| `saveCoupleInvitation` | invitation, custom designs, expiry option | optional new expiry ISO | Used by the admin studio. Host invitation updates other than soft-delete are rejected by rules |
| `addGuestsBatch` | invitationId, ownerUid, entries | guest records | Owner or admin |
| `updateGuestRecord` | invitationId, guestId, patch | void | Owner or admin |
| `deleteGuestRecord` | invitationId, guestId | void | Owner or admin |
| `updateWishApproval` | invitationId, wishId, approved | void | Owner or admin |
| `removeWishEntry` | invitationId, wishId | void | Owner or admin |
| `saveMediaAsset` | invitationId, ownerUid, asset, flagReview? | media | Owner while `pending_approval`, or admin |
| `removeMediaAsset` | invitationId, mediaId, decrement?, storagePath? | void | Same as save |
| `softDeleteInvitation` | invitationId, slug | void | Owner. Sets status `deleted` |
| `fetchOrdersForInvitation` | invitationId, loginEmail | orders | Matching login email |
| `createAddonOrder` | invitation, loginEmail, kind, price | void | Verified owner. Unpaid `paywall_gap` |

### Admin

| Function | Input | Output | Auth |
| --- | --- | --- | --- |
| `fetchAllAdminOrders` | none | orders newest first | List rule allows `arbitra.co@gmail.com` or the order’s own `loginEmail` |
| `provisionCoupleTenant` | slug, email, names, plan, price, expiry, design, optional template/source | invitationId, orderId | Admin. Invitation starts `active` |
| `toggleOrderPaidStatus` | orderId, paid | void | Admin. Updates order only |
| `verifyOrderAndActivateInvitation` | orderId, invitationId, slug | void | Admin. Marks paid and sets invitation and slug `active` |
| `extendOrderExpiry` | orderId, invitationId, slug, current expiry, days=30 | new expiry ISO | Admin |
| `updateInvitationStatusAndPlan` | orderId, invitationId, slug, status and/or plan | void | Admin |
| `setInvitationReview` | invitationId, review flags | void | Admin |
| `deleteInvitation` | invitationId, slug, optional orderId | void | Admin hard delete. Order lookup uses the bootstrap admin email |
| `purgeExpiredInvitations` | invitations, orders | count | Admin |
| `seedFiveDemoCouples` | admin uid and email | count added | Admin |
| `fetchAllAdminDesigns` | none | all templates | Bootstrap admin email in list rules |
| `saveDesignTemplate` | template | void | Admin |
| `deleteDesignTemplate` | designId | void | Admin |

## Auth helpers

`src/firebase.ts`: Google popup, email/password, email verification, password reset, sign out. `getAppCheckToken()` returns an empty string when App Check is not configured.
