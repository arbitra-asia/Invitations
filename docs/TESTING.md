# Testing checklist

## Automated

- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run check:design-assets`
- [ ] `npm run build`

Current unit tests are `registry.test.ts`, `cardPlacements.test.ts`, `guestSections.test.ts`, and `flows.test.ts`. They do not sign in or hit Firestore.

## Public site

- [ ] `/` loads on desktop and a narrow phone
- [ ] Language switch on the landing page
- [ ] Legal routes open
- [ ] Unknown slug shows Invitation Not Found
- [ ] Paused invitation shows the paused screen
- [ ] Deleted invitation shows not found, not paused
- [ ] Expired invitation shows “Invitation Link Removed”
- [ ] Showcase or live `/{slug}` opens, RSVP form respects the deadline
- [ ] Wish submit appears for the host; unapproved wishes stay hidden on the card
- [ ] `?g=` prefills the matching guest
- [ ] Save-the-date downloads an `.ics` file
- [ ] Crawler user-agent on a live slug returns Open Graph HTML

## Create and publish

- [ ] Draft survives reload on the same browser
- [ ] Venue search works when Maps is configured
- [ ] Without a Maps key, city/venue text still saves
- [ ] Family preview link opens at `/p/{token}`
- [ ] Unverified email cannot publish
- [ ] Taken slug is rejected
- [ ] Publish stores KBZPay or WavePay and optional reference
- [ ] Guest link stays closed until admin verify

## Host studio

- [ ] Signed-out `/dashboard` asks for sign-in
- [ ] Unverified host sees the verify screen
- [ ] Host sees Overview, Guests, and Wishes only
- [ ] Host can add, edit, and remove guests and copy share links
- [ ] Host can approve or delete wishes
- [ ] Host soft-delete removes the wedding from the list
- [ ] After soft-delete, the public slug is not found
- [ ] Host cannot save card or design changes

## Admin

- [ ] Non-admin `/admin` is refused
- [ ] Create invitation, then host signs in with the invited email
- [ ] Queue verify publishes a self-serve claim
- [ ] Pause hides the guest card; unpause restores it
- [ ] Plan change updates guest feature gates
- [ ] +30 days extends expiry
- [ ] Hard delete removes invitation, slug, and related records
- [ ] Purge removes expired invitations
- [ ] Design builder can save a draft and a published custom design
- [ ] Admin can open `/dashboard?inv=` and still edit the card

## Payments still to test after they are built

- [ ] Host sees collection details and can submit a reference
- [ ] Admin can match that reference to a transfer
- [ ] Failed or missing payment never activates the guest link
- [ ] Add-on payment unlocks only the purchased feature

## Rules smoke checks

- [ ] Guest RSVP on an inactive or expired invitation is rejected
- [ ] Basic invitation rejects a public wish
- [ ] Host cannot write `status: active` on their own invitation
- [ ] Host soft-delete can set invitation and slug to `deleted`
- [ ] Host cannot delete the invitation document
