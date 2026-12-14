# Security Specification — Invitations By Arbitra

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths deny read and write access (`match /{document=**} { allow read, write: if false; }`).
2. **PII Isolation**: `loginEmail` and commercial MMK pricing live strictly in `/orders/{orderId}` (Admin-only) and `/coupleAccess/{invitationId}` (verified owner email or Admin). Private guest phone numbers and dietary notes live in `/invitations/{invitationId}/rsvps/{rsvpId}` (readable only by owning couple and Admin). Public `/invitations/{invitationId}` contains zero owner emails or guest phone numbers.
3. **Admin Privileges**: Admin identity is verified via `request.auth.token.email_verified == true` and either the bootstrapped admin email (`arbitra.co@gmail.com`) or existence of `/admins/$(request.auth.uid)`. No user can write to `/admins` unless already an admin.
4. **Plan & Expiry Enforcement**:
   - Guests cannot create `wishes` if the parent invitation `plan == 'basic'`.
   - Guests cannot create `rsvps` or `wishes` if the parent invitation `status != 'active'` or `request.time > parent.expiresAt`.
   - Couple owners cannot escalate their own `plan`, `status`, `expiresAt`, or `slug` on `/invitations/{invitationId}`; only Admin can change commercial plan/status/expiry.
5. **Media Size Guard**: Uploaded WebP `dataUrl` in `/media/{mediaId}` is capped at `240000` characters (`<= 240 KB`), preventing Firestore 1 MB document exhaustion.
6. **Immutability & Timestamps**: `createdAt` must equal `request.time` on creation and never change on update; `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Signed-in user with `email: "arbitra.co@gmail.com"` and `email_verified: false` attempts to `create` `/orders/ord_1` -> **DENIED**.
2. **Couple Plan Escalation**: Couple owner attempts `update` on `/invitations/{id}` changing `plan` from `'basic'` to `'premium'` -> **DENIED**.
3. **Couple Expiry Extension**: Couple owner attempts `update` on `/invitations/{id}` extending `expiresAt` -> **DENIED**.
4. **Shadow Field Injection on RSVP**: Public guest submits RSVP with extra field `isAdmin: true` or `approved: true` -> **DENIED** (`hasOnly` check).
5. **Basic-Plan Wishing Well Bypass**: Guest attempts `create` on `/invitations/{basicId}/wishes/w1` where parent `plan == 'basic'` -> **DENIED**.
6. **Auto-Approve Forgery on Wish**: Guest creates a wish with `approved: true` when parent `autoApproveWishes == false` -> **DENIED**.
7. **Public RSVP Scraping (PII Leak)**: Non-owner or unauthenticated user attempts `get` or `list` on `/invitations/{id}/rsvps` -> **DENIED**.
8. **Public Orders Read**: Non-admin signed-in couple attempts `get` or `list` on `/orders` -> **DENIED**.
9. **ID Poisoning**: Attacker attempts `setDoc` on `/invitations/{id}/rsvps/` with a 300-character ID or invalid characters (`../bad`) -> **DENIED** (`isValidId`).
10. **Denial-of-Wallet Media Bloat**: Couple attempts `create` on `/invitations/{id}/media/m1` with a 500,000-byte `dataUrl` -> **DENIED**.
11. **Backdated Timestamp Spoofing**: Guest attempts `create` on `/invitations/{id}/rsvps/r1` with `createdAt` in the past instead of `request.time` -> **DENIED**.
12. **Cross-Tenant Hijack**: Couple A attempts `update` on Couple B's `/invitations/{coupleBId}` -> **DENIED**.
13. **Anonymous Storage Write**: Unauthenticated `create` on `invitations/{id}/{file}` -> **DENIED**.
14. **Gallery Over Plan Cap**: Basic-plan media `create` with `sortOrder >= 3` -> **DENIED**.
15. **Couple Sets Paid**: Owner `create` on `/orders/{id}` with `paid: true` -> **DENIED**.
16. **Couple Sets Verified Badge**: Owner `update` setting `verifiedBadge` from false to true -> **DENIED**.
17. **Active Slug Takeover**: Non-admin `create` on an existing active `/slugs/{slug}` -> **DENIED** (create only; active docs are not overwritten by couples).
18. **Unapproved Wish Read**: Public `get` of a wish with `approved == false` -> **DENIED**.
19. **Paywall Reference Collection**: Any read or write on `/paymentRefs/{ref}` -> **DENIED** until payment is connected.

## 3. Paywall gap
Self-serve claim publishes `status: active` with `billingState: paywall_gap` and `paid: false`. The page is not held for payment. KBZPay and Wave collection is intentionally not implemented. `/paymentRefs` stays closed. App Check is required on public RSVP, wish, preview, and analytics creates once rules are deployed; register `VITE_APPCHECK_RECAPTCHA_SITE_KEY` before enforcing those rules in production.
