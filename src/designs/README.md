# Adding an invitation design

**One design = one config module + one asset folder.**

| Piece | Path |
| --- | --- |
| Theme config | `src/designs/<id>.ts` (registered in `src/designs/registry.ts`) |
| Static assets | `public/designs/<id>/` |
| Shared textures | `public/designs/_shared/` (optional paper noise, etc.) |

Guest rendering and studios read the theme config only. Do **not** hand-draw florals or frames inside React components — drop exported assets and reference them from `cardLayers` / `ornaments.assets`. Shared rendering goes through `ThemeRenderer` → `EditorialThemeShell` + `CardLayerStack`.

To register a design: add the module to `DESIGN_REGISTRY` / `DESIGN_IDS` in `registry.ts`, extend `BuiltinDesignId` in `src/types/invitation.ts`, and update plan `allowedDesigns` if gated.

---

## Product decisions (locked)

| Decision | Choice |
| --- | --- |
| **Primary authoring** | **Canva** (free) — compose florals/frames, export, then compress + drop into `public/designs/<id>/` |
| **Optional structured path** | **Figma** when you want named frames/components that map cleanly to `cardLayers` |
| **Studio freeform level** | **Hybrid** — drag within card bounds + optional theme-slot snap; structured RSVP/map stay non-freeform. Implemented in Step 5 ([PR #16](https://github.com/arbitra-asia/Invitations/pull/16)); do not rebuild here. |
| **Extra editions (backlog)** | **Silk ribbon** and **crystal floral** — additional stationery lines beyond the Step 4 five; separate task owns implementation. Prep asset folders with the same naming rules when ready. |
| **Guest card non-negotiables** | **Performance** (WebP budgets, defer heavy layers), **iOS / in-app WebViews** (pointer-first, no orientation-only UX), and **a11y** (contrast over florals, ≥44px targets, `prefers-reduced-motion`) are **required** for guest card work — not optional polish. |

Dense guest sections (countdown+calendar, ceremony map+place, bento gallery, binary RSVP, etc.) already landed via Step 2 ([PR #13](https://github.com/arbitra-asia/Invitations/pull/13), merged) — not this docs PR.

---

## Authoring paths

### 1. Canva (preferred — free primary)

Use Canva as the **default** authoring tool for florals, frames, seals, and mood.

1. Compose the stationery card (paper, foil/frame look, lace corners, floral sprays, seal, ribbon).
2. Export PNG (transparent cutouts where possible). Keep each layer as a separate export when you can — easier to map to `cardLayers`.
3. Trim / clean edges, then convert to **WebP** (or simplify line work to SVG if you have it).
4. Rename to the convention below, drop into `public/designs/<id>/`, fill `cardLayers` in the design config.
5. Run `npm run check:design-assets` before review.

Canva is free-tier friendly; treat exports as rasters that still must meet size budgets.

### 2. Figma (optional — structured)

Use Figma when you want named frames/components and cleaner SVG foil/lace.

1. Build the card as **named frames / components** (paper, foil frame, lace corners, floral sprays, seal, ribbon).
2. Name layers so export maps cleanly to filenames below (`frame-foil`, `lace-corner-tl`, `floral-1`, …).
3. Export **SVG** for foil/lace line ornaments; **PNG → WebP** for florals and previews.
4. Drop into `public/designs/<id>/` and wire `cardLayers` the same way as Canva imports.

### 3. Designer ZIP + thin design JSON

Freelancers can hand over a ZIP (no Canva/Figma seat required):

```
<id>/
  design.json          # thin: id, layer list with src/role/anchor/opacity
  frame-foil.svg
  floral-1.webp
  …
```

Engineers copy assets into `public/designs/<id>/`, adapt `design.json` into `src/designs/<id>.ts` `cardLayers`, and register the design. Manual QA still required.

---

## Folder & naming rules (`public/designs/<id>/`)

```
public/designs/<id>/
  manifest.json                 # optional machine-readable layer list
  paper.webp                    # card texture / noise (optional)
  frame-foil.svg|webp
  lace-corner-{tl,tr,bl,br}.svg|webp
  floral-{1..n}.webp|svg         # sprays / porcelain tiles — required for floral editions
  seal.webp|svg
  ribbon.webp|svg
  preview-card.webp             # studio / catalog thumbnail
```

**Rules**

- `<id>` is kebab-case, matches the config module id (`baroque-gold-frame`, `silk-ribbon-flora`, `crystal-floral-frame`, …).
- Prefer **WebP** for rasters and **SVG** for foil/lace line work.
- No spaces or uppercase in filenames.
- Do **not** put ChungDoi (or any third-party template) assets in this tree. Use licensed stock, commissioned art, or original drawings. ChungDoi is craft/structure inspiration only.

### Size budgets (v1) — performance required

| Asset | Max bytes |
| --- | --- |
| `paper.webp` | 120 KB |
| `frame-foil.*` | 80 KB |
| `lace-corner-*` | 80 KB each |
| `floral-*.webp` | 80 KB each |
| `seal.*` / `ribbon.*` | 80 KB each |
| `preview-card.webp` | 40 KB |
| Other allowed files under the design folder | 100 KB each |
| SVG raw input (sanitize before shipping) | keep lean; prefer &lt; 64 KB |

Compress before commit: `cwebp -q 80 input.png -o floral-1.webp`, [Squoosh](https://squoosh.app/), or equivalent. Convert heavy PNG frames to WebP or simplify SVG paths. Mid-range Android and Messenger/Viber WebViews are first-class targets — stay inside these budgets.

---

## `cardLayers` asset checklist

When wiring the theme config (Step 1+), each on-card decoration should be a `cardLayers[]` entry that:

1. **`src`** — public URL path, e.g. `/designs/<id>/floral-1.webp` (leading slash; file must exist under `public/`).
2. **`role`** — one of `corner` | `border` | `spray` | `fill` | `seal` | `ribbon` | `paper` (exact union lives on `InvitationThemeConfig` once typed).
3. **`anchor`** — placement hint (`tl` / `tr` / `bl` / `br` / `center` / percent box), not hardcoded pixel CSS in React. Hybrid studio drag (Step 5) may override with saved placements; keep theme anchors as defaults.
4. **`opacity`** / **`parallaxDepth`** — optional; keep depth shallow for mid-range Android and reduced-motion.
5. **Florals required** for floral-forward editions — reject empty / color-only layer lists in review.

Also point `ornaments.assets[]` at any shared or per-design ornament files. Prefer `/designs/_shared/…` for textures reused across editions.

### Optional `manifest.json`

Hand-written or emitted later by export tooling. Minimal shape:

```json
{
  "id": "baroque-gold-frame",
  "assets": [
    { "file": "frame-foil.svg", "role": "border" },
    { "file": "floral-1.webp", "role": "spray", "anchor": "tl" },
    { "file": "preview-card.webp", "role": "preview" }
  ]
}
```

The v1 lint script validates filenames and sizes on disk; it does not require `manifest.json`.

---

## Import checklist (human)

1. Create `src/designs/<id>.ts` from an existing design template (colors, opening, calendar chrome, layout density).
2. Author in **Canva** (or optional Figma / ZIP); drop assets into `public/designs/<id>/` meeting naming + size budgets; PNG → WebP; sanitize SVG if needed (reuse `sanitizeCustomSvg` patterns in `src/utils/kanotePatterns.ts` for path SVGs).
3. Fill `cardLayers` / `ornaments.assets` so every floral/foil file is referenced — **florals required** for floral-forward editions.
4. Register in `src/designs/registry.ts` (`DESIGN_REGISTRY` + `DESIGN_IDS`); extend `BuiltinDesignId`; add demo slug + plan `allowedDesigns` if gated.
5. Run `npm run check:design-assets`.
6. Visual QA on mid Android + desktop **and** an iOS / in-app WebView (Messenger or Safari); check text contrast over florals (scrim if needed); tap targets ≥44px; honor `prefers-reduced-motion` (opacity/transform only).

---

## v1 automation

| Automated | Manual |
| --- | --- |
| `npm run check:design-assets` — max-byte + naming lint; verifies `/designs/…` paths referenced from `src/designs/*.ts` exist | Canva/Figma/ZIP authoring and creative review |
| Typecheck against `InvitationThemeConfig` / `cardLayers` | Writing `cardLayers` positions / density |
| Registry missing ids fail CI (`registry.ts` + tests) | Confirm inspiration ≠ clone (no scraped ChungDoi assets) |

Compress stays **manual** in v1 (see size budgets). A dedicated compress script is optional later.

**Out of scope for v1:** Canva/Figma plugin automation that emits `manifest.json` + `cardLayers` stubs; rebuilding the hybrid drag editor (see Step 5 / PR #16).

---

## Design direction reminders

- Card surface first: foil, lace, florals **on the sheet**; page atmosphere stays quiet.
- New editions: floral / porcelain / lace / garden stationery — not empty recolors.
- Planned extras: **silk ribbon** and **crystal floral** (asset folders + configs land in a follow-up task).
- Avoid Bagan, temple, and Burmese-motif-heavy **new** selling directions unless product asks.
- Do not use Dragon / Phoenix / Double Happiness as primary new lines unless asked.

---

## Floral editions (Step 4)

| id | Cluster | Opening |
| --- | --- | --- |
| `baroque-gold-frame` | Baroque gold foil | Gate |
| `porcelain-toile-floral` | Porcelain / toile | Envelope + wax |
| `applique-lace-ivory` | Applique lace | Veil |
| `glass-garden-botanical` | Glass garden | Envelope |
| `royal-editorial-luxury` | Royal editorial | Ribbon / gate |

Shared rendering also uses `CardLayerStack` for on-card assets. Add a demo invite in `src/data/demoInvitations.ts` (slug = `demoSlug`) and a showcase photo mapping in `weddingStockImages.ts` when shipping a new edition.
