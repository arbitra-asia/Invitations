# Invitations By Arbitra — Multi-Tenant Myanmar Digital Wedding Invitation Platform

A luxury, mobile-first multi-tenant digital wedding invitation platform hosted on `invitations.arbitra.asia` for couples in Myanmar. Built around two core promises: **effortless, guided simplicity** inside the Couple Studio and Admin Console, and **opulent, animated Myanmar wedding card artistry** (intricate *Kanote* filigree, ceremonial opening rituals, and tactile motion) designed to rival multi-million-kyat bespoke printed invitations.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Updated per your feedback: removed wedding-day check-in, added bilingual bride/groom bio & job-title paragraphs, and added clean ON/OFF section toggles so couples can hide any card feature they do not want shown.

- **Latest Refinements**:
  1. **Bride & Groom Titles / Description Paragraphs**: Dedicated bilingual (`EN` / `မြန်မာ`) subtitle and description fields for both the bride and groom (for job titles, degrees, workplace, or family lineage—a staple of Myanmar wedding cards) displayed gracefully under their names and parents' honorifics (*မိဘနှစ်ပါးအမည်*).
  2. **Per-Section Visibility Toggles**: Simple ON/OFF switches in the Couple Studio allowing couples to hide or show any optional module (*Countdown*, *Our Story*, *Gallery*, *Dress Code*, *Parking/Hotel/Transport*, *FAQ*, *Live Stream*, *Gifts & KBZPay/Wave QR*, *Wishing Well*, *Table Lookup*, *Music*, *Video*, *Myanmar Lunar Date*).
  3. **Removed Usher Check-In**: Removed the wedding-day check-in toggle to keep the Couple Studio focused purely on invitations, RSVPs, guests, and wishes.
  4. **Myanmar Cultural Details**: Retains parents' honorifics, traditional Myanmar lunar date line, 1-tap KBZPay/Wave number copy alongside QR codes, interlocking monogram crest, built-in Web Audio gentle chime fallback, and formal-elder vs. friends invite copy templates.
- **Domain, Auth & Deferred Scope**: Zero extra purchases needed for `invitations.arbitra.asia` (free DNS `CNAME` to Vercel Hobby + Firebase Spark). Supports **Email/Password + Google Sign-In**; Google Drive uploads and Telegram notifications remain excluded for now.

---

## 1. Overview & Core Concept

- **What It Does**: The Arbitra admin provisions a couple's invitation slug (`invitations.arbitra.asia/{slug}`) in under 30 seconds. Couples sign in via Google or Email/Password, customize bilingual **Burmese (မြန်မာ)** and **English** content, toggle which card sections appear, upload photos and KBZPay/Wave QR codes, pick their luxury design and palette, import guests for personalized `?g={guestCode}` links, and share directly on Viber or Messenger. Guests experience a theatrical opening ritual, bilingual script toggle, group-filtered multi-venue schedule with Google Maps + `.ics` calendar saves, tap-to-play music, video invite, QR blessings, table lookup, Wishing Well, and RSVP.
- **Target Audience**:
  - **Guests**: Myanmar wedding attendees expecting the prestige and ceremonial beauty of luxury embossed gold-foil invitations on their phones.
  - **Couples**: Busy engaged couples needing an ultra-intuitive mobile/desktop editor with zero confusing settings.
  - **Admin (Arbitra)**: Platform owner creating tenants, switching plans, tracking MMK payments, and cloning templates rapidly.

---

## 2. User Experience & Visual Design

### A. Effortless Couple Studio & Admin Console (Arbitra Indigo & Lilac Theme)

Built on the **Arbitra** gallery-white (`#FFFFFF` / `#F7F8FB`), Deep Indigo (`#0F2B5B`), and Wisteria Lilac (`#B98FD0`) palette with the uploaded Arbitra prism logo:

- **Guided 5-Tab Couple Studio (`/dashboard`)**:
  1. **Overview & RSVPs**: 4 clear numbers (`Attending`, `Declined`, `Pending`, `Total Seats`), optional meal breakdown, search box, status filter, and `Export CSV`.
  2. **Edit Card & Toggles**: Clean accordion sections (*Couple, Titles & Parents*, *Visible Sections Toggles*, *Our Story*, *Events & Maps*, *Gifts, QR & Account Copy*, *Music & Video*, *Dress Code, Travel & FAQ*, *RSVP Fields & Deadline*, *Thank-You Mode*) with side-by-side `English` and `မြန်မာ` fields, a **"Fill Sample Myanmar Copy"** helper button, and an inline **Mobile / Desktop Live Preview**.
  3. **Design & Colors**: Visual thumbnail picker for the 5 designs + 3 luxury preset palettes + WCAG AA contrast-checked custom accent picker (blocks unreadable combos below `4.5:1` / `3:1` before saving).
  4. **Guests & Share**: Paste a list of names (`U Kyaw Zin, 2, family, Table 5`) to bulk-generate personalized `?g=` links, copy Formal Elder or Casual Friend Viber/Messenger messages in 1 tap, and download the event QR code.
  5. **Wishes & Keepsake**: One-tap `Approve / Hide / Delete` on guest wishes, `Export CSV` (Standard+), and `Print PDF Keepsake Book` (Premium).
- **30-Second Admin Console (`/admin`)**:
  - Single-form **Create Couple** drawer (`slug`, `loginEmail`, `plan`, `priceMmk`, `expiryDate`, `designId`), searchable customer table with live RSVP totals, 1-click `Paid / Unpaid` toggle, `Extend +30 Days`, `Duplicate`, `Edit Invitation`, and a 1-click **Seed 5 Demo Couples** button.

### B. Opulent Invitation Cards (5 Bespoke Animated Designs)

Every invitation card uses compositor-only GPU animations (`transform`, `opacity`, SVG `stroke-dashoffset`) for silky 60fps mobile performance, plus a clean `Skip` button and full `prefers-reduced-motion` support:

1. **Shwe Maroon & Gold (ရွှေမရွန်းနှင့်ရွှေ) — Royal Lacquer & Kanote Gold-Leaf**:
   - *Opening Ritual*: An ornate circular Burmese **lacquerware box (`Hsun-ok`) lid** embossed with rotating gold **Kanote (`ကနုတ်`)** filigree lifts open to reveal the couple's interlocking monogram crest and gold shimmer sweep.
   - *Hero & Kanote Architecture*: Custom multi-layered **Pyatthat (`ပြာသာဒ်`) pagoda-spire arch** framed by self-drawing SVG *Kanote* lotus scrollwork (`stroke-dashoffset`), drifting gold-leaf & Padauk petal particles, parents' honorifics & couple job-title bio block, and embossed *Kanote* medallion dividers between every visible section.
   - *Typography*: `Cinzel` + `Cormorant Garamond` + `Noto Serif Myanmar`.
2. **Emerald & Champagne (မြစိမ်းနှင့်ရွှေရည်) — Botanical Art Nouveau**:
   - *Opening Ritual*: Delicate emerald and champagne **botanical vines & Myanmar orchid stems** draw themselves across the screen before parting into an asymmetric editorial split hero.
   - *Hero & Motion*: Overlapping framed portrait with corner floral SVG filigree, gentle floating botanical silhouettes, and smooth scroll-linked reveal choreography across timeline cards.
   - *Typography*: `Cormorant Garamond` + `DM Sans` + `Noto Serif Myanmar`.
3. **Midnight & Silver (ညဥ့်နက်နှင့်ငွေရောင်) — Celestial Constellation**:
   - *Opening Ritual*: Deep obsidian sky awakens as silver stars ignite one by one and trace a glowing constellation around the couple's names and wedding date's **lunar phase**.
   - *Hero & Motion*: Subtle twinkling starfield canvas, live moon-phase illustration, and an **animated SVG constellation timeline** whose silver lines connect schedule events on scroll.
   - *Typography*: `Bodoni Moda` + `Manrope` + `Noto Sans Myanmar`.
4. **Ivory & Rose Gold (ဆင်စွယ်နှင့်နှင်းဆီရွှေ) — Wax-Seal & Silk Foil Stationery**:
   - *Opening Ritual*: A textured ivory stationery envelope with a **burnished rose-gold wax seal** breaks open, its triangular flap folds back in 3D perspective, and the invitation card rises out.
   - *Hero & Motion*: Full-bleed edge-to-edge portrait with measured contrast scrim, foil-sheen sweep across the couple's calligraphic names, and delicate drifting silk petals.
   - *Typography*: `Playfair Display` + `Plus Jakarta Sans` + `Noto Serif Myanmar`.
5. **Noir & Gold Art Deco (နက်ပြာရောင်နှင့်ရွှေဂျီသြမေတြီ) — Grand Ballroom Gatsby**:
   - *Opening Ritual*: Heavy **velvet theater curtains** trimmed with geometric gold borders glide apart horizontally to unveil a stepped Art Deco marquee.
   - *Hero & Motion*: Slowly rotating **gold Art Deco sunburst**, symmetrical geometric fan ornaments on every section header, double-rule stepped frames, and crisp horizontal line-draw animations.
   - *Typography*: `Cinzel` + `Manrope` + `Noto Sans Myanmar`.

### Ergonomic & Burmese Script Discipline

- **Minimum `44x44px` Touch Targets**: Every button, language switch (`EN | မြန်မာ`), audio tap, copy-account button, and RSVP choice is thumb-friendly on mobile; sticky mobile bars stay strictly under 15% viewport height.
- **Burmese Script Excellence**: Generous line-height (`1.8` prose, `1.5` headings) for `Noto Serif Myanmar` and `Noto Sans Myanmar` prevents tall diacritics and stacked consonants from clipping inside animated containers.
- **Zero Slop**: No generic pill tags, no nested bordered card clutter, `tabular-nums` for countdowns/seats/pricing, and authentic bilingual Myanmar wedding copywriting.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: SVG Kanote & Compositor-Only Animation Engine**
  - *Chosen Approach*: Craft custom, reusable vector **Kanote (`ကနုတ်`)**, Art Nouveau botanical, Art Deco sunburst, wax-seal, and constellation SVG assemblies animated strictly via CSS/Motion `transform`, `opacity`, and `stroke-dashoffset`.
  - *Why*: Crisp at Retina zoom, lightweight (<15 KB SVG vs. megabytes of video/GIFs on Myanmar 4G), and runs smoothly on mid-range Android phones.
- **Decision 2: Client-Side WebP Compression + Spark-Compatible Media Persistence**
  - *Chosen Approach*: Compress uploaded photos in the browser to WebP (`<= 140 KB`) and store in Firestore's media subcollection (`invitations/{id}/media/{mediaId}`), with optional Storage URL support.
  - *Why*: Works with zero credit card on Firebase Spark while keeping guest mobile data usage minimal.
- **Decision 3: Three-Layer Plan Enforcement (`Basic` / `Standard` / `Premium`)**
  - *Chosen Approach*: Enforce photo caps (`3 / 12 / 30`), allowed designs (`1` vs. `5`), wishing well, music, personalized guest links, multi-event guest groups, PDF keepsake, and Thank-You mode across Firestore rules, shared plan helpers, and clean dashboard upgrade prompts.
- **Decision 4: Bundle-Split Design Loaders**
  - *Chosen Approach*: Lazy-load (`React.lazy`) only the active invitation theme on `/{slug}` so mobile guests never download the other 4 themes' SVG ornaments and layout code.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture Diagram

```
┌───────────────────────────────────────────────────────────────────────────┐
│                 invitations.arbitra.asia (Vite + React)                   │
│                                                                           │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌─────────────────┐  │
│  │ Arbitra Catalogue (/)│  │ Guest Invite (/:slug)│  │ Arbitra Auth    │  │
│  │ · Indigo/Lilac Theme │  │ · ?g=guestCode       │  │ · Google OAuth  │  │
│  │ · Arbitra Prism Logo │  │ · Lazy Design Loader │  │ · Email/Pass    │  │
│  │ · 5 Animated Demos   │  │ · Kanote / Rituals   │  │ · Role Routing  │  │
│  └──────────┬───────────┘  └──────────┬───────────┘  └────────┬────────┘  │
│             │                         │                       │           │
│             │         ┌───────────────┴───────────────┐       │           │
│             │         ▼                               ▼       ▼           │
│             │  ┌─────────────────────────┐   ┌─────────────────────────┐  │
│             │  │ Simple Couple Studio    │   │ 30-Sec Admin Console    │  │
│             │  │ · Guided 5-Tab Editor   │   │ · Provision Couples     │  │
│             │  │ · Section Toggles       │   │ · Plan & MMK Orders     │  │
│             │  │ · Live RSVPs & CSV      │   │ · Duplicate / Expiry    │  │
│             │  │ · WCAG Contrast Studio  │   │ · 5-Design Demo Seeder  │  │
│             │  └────────────┬────────────┘   └────────────┬────────────┘  │
└─────────────┼───────────────┼─────────────────────────────┼───────────────┘
              │               │                             │
              ▼               ▼                             ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                  Firebase Platform (Free Spark Tier)                      │
│                                                                           │
│  ┌─────────────────────┐  ┌────────────────────────┐  ┌────────────────┐  │
│  │ Firebase Auth       │  │ Cloud Firestore        │  │ Security Rules │  │
│  │ · Google Sign-In    │  │ · /invitations/{id}    │  │ · Master Gate  │  │
│  │ · Email / Password  │  │   ├─ /guests/{guestId} │  │ · Plan Caps    │  │
│  │ · Authorized Domain │  │   ├─ /rsvps/{rsvpId}   │  │ · Size/Rate    │  │
│  └─────────────────────┘  │   ├─ /wishes/{wishId}  │  │   Guards       │  │
│                           │   └─ /media/{mediaId}  │  │ · PII Isolation│  │
│                           │ · /orders/{orderId}    │  └────────────────┘  │
│                           │ · /slugs/{slug}        │                      │
│                           │ · /admins/{uid}        │                      │
│                           └────────────────────────┘                      │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Collections

- **`invitations/{invitationId}`**: Tenant root storing `slug`, `ownerUid`, `ownerEmail`, `status`, `plan`, `expiresAt`, `designId`, `paletteId`, `customAccentColor`, `customSurfaceColors`, `visibleSections` (per-module boolean toggles), bilingual `content` (`en` / `my` including parents' honorifics, bride/groom titles & description paragraphs, and Myanmar lunar date), `events` (with `targetGroups`, Google Maps links, ISO times), `giftAccounts` (KBZPay/Wave phone & account names), `rsvpConfig`, media IDs, and summary counters.
- **`invitations/{invitationId}/guests/{guestId}`**: Guest directory (`guestCode`, `name`, `maxSeats`, `group`, `tableNumber`, `seatLabel`, `rsvpStatus`) supporting personalized `?g=` lookups and table search.
- **`invitations/{invitationId}/rsvps/{rsvpId}`**: Publicly creatable RSVP submissions guarded by deadline, field limits, and schema checks; readable/exportable only by owning couple and admin.
- **`invitations/{invitationId}/wishes/{wishId}`**: Publicly creatable wishes when permitted by plan; guests list approved wishes while couples moderate, export CSV, or print the PDF Keepsake Book.
- **`invitations/{invitationId}/media/{mediaId}`**: Client-compressed WebP payloads (`hero`, `gallery`, `kbzqr`, `waveqr`) with captions and sort order.
- **`orders/{orderId}`**, **`slugs/{slug}`**, and **`admins/{uid}`**: Admin-only commercial order ledger, public constant-time slug resolver, and role verification store.

### Interactive Component & State Mapping

- **Animation & Ornament Registry**: Each design loads its dedicated opening ritual, floating particle layer, interlocking monogram crest, custom SVG *Kanote*/botanical/constellation/foil/Art-Deco frame components, and scroll-reveal wrappers cleanly inside its lazy-loaded bundle.
- **Section Toggle Gate**: Both the Couple Studio editor and the guest renderer read `visibleSections` alongside plan flags so hidden modules never clutter the invitation layout or section dividers.
- **Route & Domain Resolver**: History API routing (`vercel.json` SPA rewrites) for `invitations.arbitra.asia/{slug}?g={guestCode}`, resolving `slugs/{slug}` and verifying `active` + non-expired status.
- **WCAG Contrast Validator**: Real-time luminance check blocking unreadable custom color combinations below `4.5:1` / `3:1`.
- **QR, Share & Export Suite**: Downloadable SVG/PNG QR codes for `https://invitations.arbitra.asia/{slug}`, 1-tap Elder/Friend Viber & Messenger bilingual invite copy, `.ics` multi-event calendar downloads, CSV exports, and print-optimized Burmese/English PDF Keepsake Book.
