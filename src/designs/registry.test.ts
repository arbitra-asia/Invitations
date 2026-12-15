import { describe, expect, it } from 'vitest';
import { DESIGN_CATALOG, DESIGN_IDS } from '../utils/plans';
import {
  DESIGN_IDS as REGISTRY_IDS,
  DESIGN_REGISTRY,
  buildBuiltinCatalog,
  getBuiltinBaseLayout,
} from './registry';
import { isGateOpening, openingFromRitualStyle, resolveOpeningPreset } from './opening';
import { resolveTheme } from './resolveTheme';

describe('design registry (Step 1)', () => {
  it('registers exactly the five builtin editions', () => {
    expect(REGISTRY_IDS).toEqual([
      'shwe-maroon',
      'emerald-champagne',
      'midnight-silver',
      'ivory-rosegold',
      'noir-deco',
    ]);
    expect(DESIGN_IDS).toEqual(REGISTRY_IDS);
    for (const id of REGISTRY_IDS) {
      expect(DESIGN_REGISTRY[id].id).toBe(id);
      expect(DESIGN_REGISTRY[id].palettes.length).toBeGreaterThanOrEqual(1);
      expect(DESIGN_REGISTRY[id].baseLayout).toBeTruthy();
      expect(DESIGN_REGISTRY[id].opening).toBeTruthy();
    }
  });

  it('builds DESIGN_CATALOG from registry with stable palette ids', () => {
    const catalog = buildBuiltinCatalog();
    expect(Object.keys(catalog).sort()).toEqual([...REGISTRY_IDS].sort());
    expect(DESIGN_CATALOG['shwe-maroon'].palettes[0].id).toBe('silk-pearl-champagne');
    expect(DESIGN_CATALOG['noir-deco'].palettes[0].ritualStyle).toBe('split-curtain');
    expect(DESIGN_CATALOG['emerald-champagne'].demoSlug).toBe('emerald-thura-hnin');
  });

  it('maps layouts to the former thin Theme wrappers', () => {
    expect(getBuiltinBaseLayout('shwe-maroon')).toBe('editorial');
    expect(getBuiltinBaseLayout('emerald-champagne')).toBe('botanical');
    expect(getBuiltinBaseLayout('midnight-silver')).toBe('silk-card');
    expect(getBuiltinBaseLayout('ivory-rosegold')).toBe('archival');
    expect(getBuiltinBaseLayout('noir-deco')).toBe('evening');
  });
});

describe('opening preset compat', () => {
  it('maps legacy ritualStyle to opening geometry like OpeningRitual did', () => {
    expect(openingFromRitualStyle('split-curtain')).toBe('gate');
    expect(isGateOpening(openingFromRitualStyle('split-curtain'))).toBe(true);
    expect(isGateOpening(openingFromRitualStyle('silk-veil'))).toBe(false);
    expect(isGateOpening(openingFromRitualStyle('wax-seal'))).toBe(false);
    expect(isGateOpening(openingFromRitualStyle('editorial-fade'))).toBe(false);
    expect(isGateOpening(openingFromRitualStyle('minimal'))).toBe(false);
  });

  it('lets palette split-curtain win gate geometry in resolveTheme', () => {
    const noir = resolveTheme({ designId: 'noir-deco', paletteId: 'obsidian-velvet-gold' });
    expect(noir.opening).toBe('gate');
    expect(isGateOpening(noir.opening)).toBe(true);

    const ivory = resolveTheme({ designId: 'ivory-rosegold', paletteId: 'dusk-rose-silk' });
    expect(isGateOpening(ivory.opening)).toBe(false);
    expect(ivory.layout).toBe('archival');
  });

  it('resolveOpeningPreset prefers explicit opening then ritualStyle', () => {
    expect(resolveOpeningPreset('gate', 'wax-seal')).toBe('gate');
    expect(resolveOpeningPreset(undefined, 'split-curtain')).toBe('gate');
    expect(resolveOpeningPreset(undefined, 'silk-veil')).toBe('veil');
  });
});
