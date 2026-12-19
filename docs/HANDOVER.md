# Handover

Audience: the developer who will finish admin, roles, and payment.

## Done

- Landing, legal pages, bilingual guest cards, opening rituals, plan masking.
- Self-serve `/create` with local draft, map picker or city/venue text, family preview `/p/{token}`.
- Publish creates a `pending_approval` invitation and slug. The guest link stays closed until admin verifies payment.
- Host studio: RSVPs, guest list and share links, wish approve/hide/delete, CSV on Standard+, PDF keepsake on Premium, soft-delete wedding.
- Hosts cannot edit card content after claim. Admin can edit from `/dashboard?inv=`.
- Admin console: create invitation, duplicate, pause/unpause, change plan, mark order paid, verify and publish, extend 30 days, hard delete, purge expired, seed demos, content review, custom design builder.
- Guest RSVP and wishes go through `/api/public`.
- Firestore and Storage rules, including host soft-delete and blocked host edits.

## Not done

- Real KBZPay or WavePay checkout. Publish only records method and an optional reference.
- `/paymentRefs` is closed.
- Add-on orders do not collect payment or turn features on.
- Admin cannot manage a couple’s guests, view that couple’s RSVPs, or export RSVP/wish CSV. Those tools exist only in the host studio.
- Admin “enable plan features” is only the plan dropdown on the tenant row. There is no per-feature override.
- Extra admins can exist in `admins/{uid}`, but these list rules still allow only `arbitra.co@gmail.com`: `invitations`, `orders`, `designs`, `coupleAccess`, `rsvps`, `wishes`, and `admins`. Guest and media list rules do accept `isAdmin()`. `deleteInvitation` treats only the bootstrap email as the admin caller when it queries orders.
- No admin UI to add or remove admins.
- App Check site key is empty. Enforcement must stay off until it is set. See `docs/APPCHECK.md`.
- `security_spec.md` still says self-serve publish is immediately `active` with `paywall_gap`. Current claim code writes `pending_approval` and `unpaid`.

## What to build next

### Admin dashboard

Extend `/admin` (`src/components/admin/AdminConsole.tsx`):

1. Create and edit couples. Create exists (`provisionCoupleTenant`). Edit today opens the studio. Add a real edit form for login email, names, slug, plan, design, expiry, and status.
2. Assign design. Create drawer already picks `designId`. Add a later reassignment that updates the invitation and stays within the plan’s allowed designs.
3. Manage guests. Reuse `addGuestsBatch`, `updateGuestRecord`, `deleteGuestRecord`. Admin rules already allow these writes.
4. View RSVPs. Reuse `fetchStudioSubcollections`. There is no admin RSVP screen.
5. Export wishes and RSVPs as CSV. Host studio uses `downloadCsv` in `src/utils/media.ts`, gated by `plan.csvExport`. Add the same export for admin, and decide whether admin export ignores the host plan.
6. Enable plan features. Changing plan already calls `updateInvitationStatusAndPlan`. Guest rendering follows `PLAN_DEFINITIONS` and `applyPlanMask`. If you add per-feature switches, update rules and the mask together.

### Authentication and roles

- Keep Firebase Auth. Hosts must verify email before studio or publish.
- Admin is bootstrap email or `admins/{uid}`. Add an admin-only screen to create `admins` docs (`isValidAdminUser` in rules).
- Update list rules that hard-code `arbitra.co@gmail.com` so a second admin can list invitations, orders, designs, couple access, RSVPs, wishes, and admin records. Update the bootstrap-email check in `deleteInvitation`. File: `firestore.rules` and `src/services/firestoreService.ts`.
- Do not trust a client `isAdmin` flag for writes. Rules are the authority.

### Payment

Current hook:

- UI: `src/components/draft/PaywallGap.tsx` and publish in `DraftStudio`.
- Write: `claimDraftInvitation` stores `paymentMethod` (`KBZPay` or `WavePay`) and optional `paymentRef`.
- Queue: `AdminQueue` “Verify Payment & Publish” calls `verifyOrderAndActivateInvitation`.
- Comment in `src/utils/plans.ts`: add-on prices sit beside the tiers until the paywall is connected.
- Rules: hosts can create unpaid orders; only admin can update orders; `paymentRefs` deny all.

Build:

1. Show Arbitra’s KBZPay / WavePay collection details at publish. Do not invent account numbers in code without a product source.
2. Let the host submit method plus reference. Keep the public link closed until verified.
3. Admin verifies against the transfer, then activates. Keep a manual path even if a gateway is added later.
4. Open `paymentRefs` only with admin-only rules, if you store references there.
5. Decide how add-on orders (`createAddonOrder`) get paid and which invitation fields they unlock (`guestAlbum`, seating export, thank-you). Today they unlock nothing.

### Plan feature gating

Already enforced in three places:

- `PLAN_DEFINITIONS` and UI checks in studio and draft.
- `applyPlanMask` / `fitInvitationToPlan` on the guest card.
- Firestore `isPlanCompliant` and photo-cap checks.

When payment activates a plan, set `invitations.plan` and `orders.plan` together. Hosts cannot change `plan` themselves.

## Hooks already in the code

| Place | What is there |
| --- | --- |
| `src/components/draft/PaywallGap.tsx` | Method and optional reference; says the link activates after verification |
| `src/services/firestoreService.ts` `claimDraftInvitation` | Writes pending invitation and unpaid order |
| `src/components/admin/AdminQueue.tsx` | Manual verify and publish |
| `src/services/firestoreService.ts` `verifyOrderAndActivateInvitation` | Sets paid, `billingState: paid`, status `active` |
| `src/services/firestoreService.ts` `toggleOrderPaidStatus` | Flips order paid flag only; does not publish the card |
| `firestore.rules` `paymentRefs` | Deny all |
| `src/components/studio/LifecyclePrompts.tsx` | Creates unpaid add-on orders |
| `src/utils/plans.ts` | Prices and feature flags |
| `src/App.tsx` `resolveAdminStatus` | Admin role check |
| `docs/APPCHECK.md` | App Check launch steps |

## Known issues

- `netlify.toml` rewrites `/*` to `/index.html` and the repo has no Netlify functions. A static Netlify deploy will not run `/api/public`, `/api/translate`, `/api/ics`, or `/api/og` unless those routes are hosted elsewhere. `server.ts` serves them. `vercel.json` leaves `/api/` out of the SPA rewrite.
- Public API rate limits are in memory and reset when the process restarts.
- `toggleOrderPaidStatus` can mark an order paid while the invitation stays `pending_approval`.
- Admin-provisioned invitations are `active` before the order is paid.
- On the admin tenant row, clicking a `pending_approval` or `paused` status sets the invitation `active` without marking the order paid.
- Slug rules mention `reservedUntil`, but `hasOnly` omits that key.
- Admin success text says the host can sign in to edit the card. Hosts cannot edit card content after claim.
- Soft-delete and host-edit rule changes must be deployed. Merging the app is not enough.
- `isSlugAvailable` returns true if the slug read fails.
- Additional admins are incomplete because of bootstrap-email list rules.
- App Check key is empty. Direct client RSVP/wish/preview/analytics creates need App Check; the public API is the intended guest path.
- No backup, uptime, or error-monitoring setup is in this repository.
- `docs/AUDIT.md` marks older launch bugs fixed. Re-check any item you rely on against current rules and code.
- Showcase guest slugs in `src/data/demoInvitations.ts` can render locally even when Firestore has no matching live invitation.
