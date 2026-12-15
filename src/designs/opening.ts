import type { RitualStyleId } from '../types/invitation';
import type { OpeningPresetId } from '../types/theme';

/**
 * Legacy ritualStyle → opening preset (Step 1 visual parity).
 * Only `split-curtain` used the gate-fold geometry; everything else used the flap envelope.
 */
export function openingFromRitualStyle(ritualStyle: RitualStyleId | undefined): OpeningPresetId {
  if (ritualStyle === 'split-curtain') return 'gate';
  if (ritualStyle === 'minimal') return 'envelope';
  if (ritualStyle === 'silk-veil') return 'veil';
  if (ritualStyle === 'wax-seal') return 'envelope';
  if (ritualStyle === 'editorial-fade') return 'envelope';
  return 'envelope';
}

/**
 * Opening preset → whether OpeningRitual should use gate-fold geometry.
 * Step 2 will add door / ribbon / scroll geometries; until then they share envelope or gate.
 */
export function isGateOpening(opening: OpeningPresetId | undefined): boolean {
  return opening === 'gate' || opening === 'door';
}

/** Prefer explicit opening; else map from ritualStyle for backward compatibility. */
export function resolveOpeningPreset(
  opening: OpeningPresetId | undefined,
  ritualStyle: RitualStyleId | undefined
): OpeningPresetId {
  if (opening) return opening;
  return openingFromRitualStyle(ritualStyle);
}
