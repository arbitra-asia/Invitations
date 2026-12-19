# Architecture

## Folders

| Path | Role |
| --- | --- |
| `src/App.tsx` | Client routes |
| `src/components/LandingPage.tsx` | Marketing home |
| `src/components/draft/` | Self-serve create, customize, map picker, paywall gap |
| `src/components/dashboard/` | Host studio |
| `src/components/admin/` | Admin console, payment queue, design builder |
| `src/components/invitations/` | Guest card, themes, sections |
| `src/designs/` | Builtin theme configs and registry |
| `src/services/firestoreService.ts` | Firestore reads and writes |
| `src/types/invitation.ts` | Document types |
| `src/utils/plans.ts` | Plan prices and feature flags |
| `api/` | Translate, public writes, calendar, Open Graph |
| `server.ts` | Express + Vite or static `dist` |
| `firestore.rules`, `storage.rules` | Security rules |
| `public/designs/` | Design asset folders |

## Routes

| Path | Who | What |
| --- | --- | --- |
| `/` | Anyone | Landing |
| `/create` | Anyone; publish needs verified email | Draft studio |
| `/dashboard` | Verified host, or admin | Host studio. Admin edit uses `?inv=` |
| `/admin` | Admin | Console |
| `/{slug}` | Anyone | Guest card. Optional `?g=` guest code and `?design=` |
| `/p/{token}` | Anyone with the token | Family draft preview |
| `/terms`, `/privacy`, `/cookies`, `/legal` | Anyone | Legal pages |

Reserved slugs are in `RESERVED_ROUTES` in `src/utils/retention.ts`.

## Roles

- Guest: unauthenticated. Public card only when invitation and slug are `active` and unexpired.
- Host: Firebase user with verified email. Sees invitations they own or that match `coupleAccess.email`.
- Admin: verified email `arbitra.co@gmail.com`, or a document in `admins/{uid}`. Client check is in `src/App.tsx`. Rules use the same two checks.

After claim, a host cannot update invitation content. Rules allow the host only to set status `deleted`, or to claim `ownerUid` on an admin-provisioned invitation. Admin can edit content via `/dashboard?inv={id}`. Admin hard-deletes.

## Data model

Firestore has no SQL tables. Timestamps below are Firestore timestamps. The client often hydrates them to ISO strings.

### `admins/{uid}`

`uid`, `email`, `role` (`admin`), `createdAt`.

### `slugs/{slug}`

`invitationId`, `status` (`active` \| `draft` \| `paused` \| `pending_approval` \| `reserved` \| `deleted`), `expiresAt`, `updatedAt`. Rules validation mentions optional `reservedUntil`, but `hasOnly` does not include that key, so a write that sets `reservedUntil` is rejected. Client code still reads it when deciding if a reserved slug can be reused.

### `coupleAccess/{invitationId}`

`email`, `invitationId`, `uid`, `role` (`couple`), `updatedAt`.

### `invitations/{invitationId}`

Required: `slug`, `ownerUid`, `status`, `plan`, `expiresAt`, `designId`, `paletteId`, `customAccentColor`, `autoApproveWishes`, `thankYouMode`, `visibleSections`, `content`, `events`, `giftAccounts`, `rsvpConfig`, `createdAt`, `updatedAt`.

Optional: `customSurfaceColors`, `musicConfig`, `videoConfig`, `counters`, `eventType`, `verifiedBadge`, `needsReview`, `reviewReasons`, `mediaCount`, `customDomain`, `guestAlbum`, `billingState`, `primaryEventAt`, `displayFont`, `heroStyle`, `cardPlacements`.

`status`: `active` \| `draft` \| `paused` \| `pending_approval` \| `deleted`.  
`plan`: `basic` \| `standard` \| `premium`.  
`billingState`: `paywall_gap` \| `unpaid` \| `paid`.  
`eventType`: `wedding` \| `birthday` \| `party` \| `corporate` \| `general`.

`content.en` and `content.my` hold the localized copy fields on `LocalizedContent` in `src/types/invitation.ts` (names, parents, story, dress, travel, FAQ, livestream, gift note, thank-you, plus optional flexible name fields).

`events[]`: `id`, `titleEn`, `titleMy`, `dateTimeIso`, `timeLabelEn`, `timeLabelMy`, `venueEn`, `venueMy`, `addressEn`, `addressMy`, `googleMapsUrl`, `targetGroups`.

`giftAccounts[]`: `id`, `provider` (`KBZPay` \| `WavePay` \| `CBPay` \| `AYAPay` \| `Bank`), `accountName`, `accountNumber`.

`visibleSections`: `countdown`, `ourStory`, `gallery`, `dressCode`, `travelInfo`, `faq`, `liveStream`, `gifts`, `wishingWell`, `tableLookup`, `music`, `video`, `lunarDate`.

`rsvpConfig`: `deadlineIso`, `askMeal`, `askNotes`, `maxPartySize`.

`musicConfig`: `mode` (`chime` \| `url`), `title`, `audioUrl`.  
`videoConfig`: `youtubeOrVideoUrl`, `captionEn`, `captionMy`.

`cardPlacements[]`: `id`, `kind`, `xPct`, `yPct`, `zIndex`, optional `wPct`, `hPct`, `rotationDeg`, `locked`, `themeSlotId`, `payload`.

### `invitations/{id}/guests/{guestCode}`

`guestCode`, `name`, `maxSeats`, `group`, `tableNumber`, `seatLabel`, `rsvpStatus`, `publicTableLookup`, `ownerUid`, `createdAt`, `updatedAt`.  
`group`: `all` \| `family` \| `friends` \| `vip` \| `colleagues`.  
`rsvpStatus`: `pending` \| `attending` \| `declined`.  
Document id equals `guestCode` (`g_` plus 16 random characters).

### `invitations/{id}/rsvps/{rsvpId}`

`guestName`, `phone`, `attending`, `seats`, `mealChoice`, `notes`, `guestCode`, `ownerUid`, `createdAt`.

### `invitations/{id}/wishes/{wishId}`

`guestName`, `relationship`, `message`, `approved`, `ownerUid`, `createdAt`.

### `invitations/{id}/media/{mediaId}`

`kind` (`hero` \| `groom` \| `bride` \| `gallery` \| `kbzqr` \| `waveqr` \| `album`), `dataUrl`, `caption`, `sortOrder`, `ownerUid`, `createdAt`, optional `storagePath`.

### `orders/{orderId}`

`invitationId`, `slug`, `coupleName`, `loginEmail`, `plan`, `priceMmk`, `paid`, `paymentMethod`, `expiresAt`, `createdAt`, `updatedAt`. Optional: `kind` (`plan` \| `pre_event` \| `keepsake`), `billingState`, `paymentRef`.

### `designs/{designId}`

Custom admin templates. Fields match `DesignTemplate` in `src/types/invitation.ts`: names, status (`published` \| `draft`), `tierAccess`, layout, colors, fonts, border and ritual tokens, optional `presentation` and `customSvg`, `createdByUid`, timestamps.

### `previews/{token}`

Draft snapshot for `/p/{token}`: `slugLabel`, `designId`, `paletteId`, `content`, `events`, `visibleSections`, `expiresAt`, `createdAt`, plus optional look, gifts, plan, and `coverDataUrl`. List is denied. Get is allowed while unexpired.

### `analyticsEvents/{eventId}`

`type` (`draft_started` \| `preview_shared` \| `claim_submitted`), `createdAt`, optional `plan`. Admin read only.

### `paymentRefs/{ref}`

Closed. No reads or writes.

### `test/connection`

Public get, used by `testConnection()`.

### Storage

`invitations/{invitationId}/{mediaId}`. Read while the invitation is active and unexpired, or by the owner or an admin. Owner write only while status is `pending_approval`. Admin can write anytime. Uploads must be under 5 MB and an image type (`jpeg`, `png`, `webp`, `gif`, `avif`).

## Guest links and tokens

1. Public card: `/{slug}`. `resolveInvitationBySlug` reads `slugs/{slug}`, then the invitation. Guests see the card only if both are `active` and `expiresAt` is in the future. `paused`, `draft`, and `pending_approval` show as paused. `deleted` or a missing slug shows not found. After `expiresAt` the link shows removed. Links stay up for 18 days after the last event (`POST_EVENT_RETENTION_DAYS`).
2. Personalized guest: `/{slug}?g={guestCode}`. The guest doc is fetched by id. Public listing of the guest roster is disabled.
3. Family preview: `/p/{token}`. Token is created by `POST /api/public` action `preview`, expires in 7 days, and is not the live invitation.
4. RSVP ids: `rsvp_g_{guestCode}` when a guest code is present, otherwise `rsvp_p_{phoneDigits}` when the phone has at least 6 digits, otherwise a new `rsvp_{timestamp}_{hex}` id.

Self-serve publish (`claimDraftInvitation`) writes invitation and slug as `pending_approval`, order unpaid. `verifyOrderAndActivateInvitation` marks the order paid and sets invitation and slug `active`. Admin `provisionCoupleTenant` creates the invitation as `active` immediately, with the order still `paid: false`. On the tenant table, clicking a non-active, non-deleted status also sets status to `active` and does not mark the order paid.

## Themes

A builtin design is a module in `src/designs/` registered in `src/designs/registry.ts`. `resolveTheme` turns a builtin id or a published `designs/{id}` template into palette, fonts, opening ritual, and card layers. Guest rendering goes through `ThemeRenderer` and `EditorialThemeShell`. `applyPlanMask` hides plan-blocked sections, designs, and extra photos on the guest card.

Admin Design Studio writes custom templates to `designs`. Those are data-only themes, not new builtin asset packs.

## Add a builtin design

Follow `src/designs/README.md`:

1. Add `src/designs/{id}.ts` and assets under `public/designs/{id}/`.
2. Register it in `DESIGN_REGISTRY` and `DESIGN_IDS`.
3. Add the id to `BuiltinDesignId`.
4. Add it to the right `allowedDesigns` lists in `PLAN_DEFINITIONS`.
5. Run `npm run check:design-assets` and `npm test`.

## Plans

Defined in `src/utils/plans.ts`.

| Plan | Photos | Events | Wishes, music/video, table lookup, thank-you, personalized links, CSV | PDF keepsake | Designs |
| --- | --- | --- | --- | --- | --- |
| Basic | 3 | 1 | No | No | `shwe-maroon` |
| Standard | 12 | 3 | Yes | No | Standard `allowedDesigns` list |
| Premium | 30 | 6 | Yes | Yes | All builtins |

Guest album and custom domain are premium-only in rules. Add-on list prices: pre-event pack 25,000 MMK, keepsake pack 35,000 MMK. Those orders are recorded as `paywall_gap` and do not unlock features by themselves.
