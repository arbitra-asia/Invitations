# Adding an invitation design

**One design = one config module + one asset folder.**

| Piece | Path |
| --- | --- |
| Theme config | `src/designs/<id>.ts` (registered in `src/designs/index.ts`) |
| Static assets | `public/designs/<id>/` |
| Shared textures | `public/designs/_shared/` (optional paper noise, etc.) |

Guest rendering and studios read the theme config only. Do **not** hand-draw florals or frames inside React components — drop exported assets and reference them from `cardLayers` / `ornaments.assets`.

> Theme config types (`InvitationThemeConfig`, `cardLayers`) land with the theme-system refactor. Until that registry exists, use this folder layout and the checklists below so assets are ready to wire.

---

## Authoring paths

### 1. Figma (preferred)

Use Figma as the system of record for stationery frames, lace, foil, and floral placements.

1. Build the card as **named frames / components** (paper, foil frame, lace corners, floral sprays, seal, ribbon).
2. Name layers so export maps cleanly to filenames below (`frame-foil`, `lace-corner-tl`, `floral-1`, …).
3. Export:
   - **SVG** for foil, lace, and line ornaments (keep paths simple; avoid embedded bitmaps in SVG).
   - **PNG → WebP** for florals, porcelain fills, seals, ribbons, previews (transparent cutouts where needed).
4. Drop exports into `public/designs/<id>/`, rename to the convention, then fill `cardLayers` in the design config.

### 2. Canva (florals / mood only)

Canva is fine for **mood boards and one-off floral rasters**, not as the design-system source.

1. Compose florals / collage mood, then export PNG with transparency where possible.
2. Trim, clean edges, and re-export (or re-save via Figma/Squoosh) before drop-in.
3. Convert to WebP and rename to `floral-*.webp`. Do not rely on Canva for foil/lace SVG consistency.

### 3. Designer ZIP + thin design JSON

Freelancers without a Figma seat can hand over a ZIP:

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
  floral-{1..n}.webp            # sprays / porcelain tiles — required for floral editions
  seal.webp|svg
  ribbon.webp|svg
  preview-card.webp             # studio / catalog thumbnail
```

**Rules**

- `<id>` is kebab-case, matches the config module id (`baroque-gold-frame`, …).
- Prefer **WebP** for rasters and **SVG** for foil/lace line work.
- No spaces or uppercase in filenames.
- Do **not** put ChungDoi (or any third-party template) assets in this tree. Use licensed stock, commissioned art, or original drawings. ChungDoi is craft/structure inspiration only.

### Size budgets (v1)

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

Compress before commit: `cwebp -q 80 input.png -o floral-1.webp`, [Squoosh](https://squoosh.app/), or equivalent. Convert heavy PNG frames to WebP or simplify SVG paths.

---

## `cardLayers` asset checklist

When wiring the theme config (Step 1+), each on-card decoration should be a `cardLayers[]` entry that:

1. **`src`** — public URL path, e.g. `/designs/<id>/floral-1.webp` (leading slash; file must exist under `public/`).
2. **`role`** — one of `corner` | `border` | `spray` | `fill` | `seal` | `ribbon` | `paper` (exact union lives on `InvitationThemeConfig` once typed).
3. **`anchor`** — placement hint (`tl` / `tr` / `bl` / `br` / `center` / percent box), not hardcoded pixel CSS in React.
4. **`opacity`** / **`parallaxDepth`** — optional; keep depth shallow for mid-range Android.
5. **Florals required** for floral-forward editions — reject empty / color-only layer lists in review.

Also point `ornaments.assets[]` at any shared or per-design ornament files. Prefer `/designs/_shared/…` for textures reused across editions.

### Optional `manifest.json`

Hand-written or emitted later by a Figma export. Minimal shape:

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
2. Drop assets into `public/designs/<id>/` meeting naming + size budgets; PNG → WebP; sanitize SVG if needed (reuse `sanitizeCustomSvg` patterns in `src/utils/kanotePatterns.ts` for path SVGs).
3. Fill `cardLayers` / `ornaments.assets` so every floral/foil file is referenced — **florals required** for floral-forward editions.
4. Register in `src/designs/index.ts`; add demo slug + plan `allowedDesigns` if gated.
5. Run `npm run check:design-assets`.
6. Visual QA on mid Android + desktop; check text contrast over florals (scrim if needed). Prefer reduced-motion safe opacity/transform only.

---

## v1 automation

| Automated | Manual |
| --- | --- |
| `npm run check:design-assets` — max-byte + naming lint; verifies `/designs/…` paths referenced from `src/designs/*.ts` exist | Figma/Canva/ZIP authoring and creative review |
| Typecheck against `InvitationThemeConfig` once configs land | Writing `cardLayers` positions / density |
| Registry missing ids fail CI once Step 1 registry exists | Confirm inspiration ≠ clone (no scraped ChungDoi assets) |

Compress stays **manual** in v1 (see size budgets). A dedicated compress script is optional later.

**Out of scope for v1:** Figma plugin / REST export that emits `manifest.json` + `cardLayers` stubs.

---

## Design direction reminders

- Card surface first: foil, lace, florals **on the sheet**; page atmosphere stays quiet.
- New editions: floral / porcelain / lace / garden stationery — not empty recolors.
- Avoid Bagan, temple, and Burmese-motif-heavy **new** selling directions unless product asks.
- Do not use Dragon / Phoenix / Double Happiness as primary new lines unless asked.
