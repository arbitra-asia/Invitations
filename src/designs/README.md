# Invitation designs

Each builtin edition is **one config module** under this folder plus an asset folder at `public/designs/<id>/`.

## Add a design (later steps)

1. Copy an existing `src/designs/<id>.ts` and set id, palettes, `baseLayout`, `opening`, ornaments.
2. Create `public/designs/<id>/` for foil/floral/lace assets (Step 3+ pipeline).
3. Register the config in `src/designs/registry.ts` (`DESIGN_REGISTRY` + `DESIGN_IDS`).
4. Extend `BuiltinDesignId` in `src/types/invitation.ts` and plan `allowedDesigns` if gated.

Shared rendering goes through `ThemeRenderer` → `EditorialThemeShell`. Do **not** add new `*Theme.tsx` wrappers.

Step 1 is structural migration only — visual parity with the previous five builtins.
