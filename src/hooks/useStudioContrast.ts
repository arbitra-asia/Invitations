import { useMemo } from 'react';
import type { DesignTemplate, InvitationDoc } from '../types/invitation';
import { getContrastRatio, isWcagAaText } from '../utils/contrast';
import { getEffectivePalette } from '../utils/plans';

/** Shared accent-on-paper contrast gate for draft and couple studio editors. */
export function useStudioContrast(draft: InvitationDoc | null, customDesigns: DesignTemplate[] = []) {
  return useMemo(() => {
    if (!draft) return { ratio: 7, ok: true };
    const pal = getEffectivePalette(
      draft.designId,
      draft.paletteId,
      draft.customAccentColor,
      draft.customSurfaceColors,
      customDesigns
    );
    const ratio = getContrastRatio(pal.accent, pal.bg);
    return { ratio, ok: isWcagAaText(pal.accent, pal.bg) };
  }, [draft, customDesigns]);
}
