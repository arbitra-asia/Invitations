# Launch checklist

Tick these before the first paying customer. Details are in the other docs.

## Product

- [ ] `/create` can publish a wedding and a non-wedding event
- [ ] Publish leaves the guest link closed (`pending_approval`)
- [ ] Admin verify publishes the same slug
- [ ] Host studio shows RSVPs, guests, and wishes, and has no card edit tabs
- [ ] Host soft-delete hides the studio card and the guest link
- [ ] Admin can still open, edit, pause, and hard-delete that wedding
- [ ] Basic / Standard / Premium gates match `PLAN_DEFINITIONS` on the guest card
- [ ] Standard and Premium CSV export works; Basic does not
- [ ] Premium PDF keepsake prints; lower plans do not
- [ ] Map picker works with a Maps key; without a key the venue text field still works
- [ ] Family preview `/p/{token}` opens and expires after 7 days
- [ ] Personalized `?g=` link loads that guest only
- [ ] Expired link shows removed, about 18 days after the last event

## Payment and admin

- [ ] Host can record KBZPay or WavePay and an optional reference
- [ ] Admin sees that unpaid claim in the queue
- [ ] Verify marks the order paid and activates invitation and slug together
- [ ] Marking an order paid without verify does not get mistaken for publish
- [ ] Clicking a pending status on the tenant row is understood: it sets the card `active` without marking the order paid
- [ ] Admin-created invitations are intentional if they go live before payment
- [ ] Prices charged match 45,000 / 95,000 / 165,000 MMK unless product changes them
- [ ] Add-on request does not unlock features until that flow is built

## Security and data

- [ ] Production Firestore and Storage rules are deployed, including `deleted`
- [ ] A host cannot edit another host’s invitation
- [ ] A host cannot set `paid`, `plan`, or `active` themselves
- [ ] Guest cannot read RSVP phone numbers or unapproved wishes
- [ ] `paymentRefs` stays closed until payment storage is designed
- [ ] App Check key is set before Console enforcement
- [ ] `.env` and server secrets are not in the client bundle
- [ ] Admin access works for every operator who needs it, not only the bootstrap email if a second admin exists

## Hosting

- [ ] Production host serves `/api/public`, `/api/translate`, `/api/ics`, and crawler Open Graph
- [ ] Refreshing `/{slug}`, `/dashboard`, and `/admin` does not 404
- [ ] Auth authorized domains include the production host
- [ ] Firestore and Storage backups exist and a restore has been tried
- [ ] Someone is watching uptime and API errors

## Legal and support

- [ ] `/terms`, `/privacy`, `/cookies`, and `/legal` match the live payment and retention behavior
- [ ] Support contact on the legal pages is monitored
