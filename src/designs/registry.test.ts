import { describe, expect, it } from 'vitest';
import { DESIGN_CATALOG, DESIGN_IDS, PLAN_DEFINITIONS } from '../utils/plans';
import {
  DESIGN_IDS as REGISTRY_IDS,
  DESIGN_REGISTRY,
  buildBuiltinCatalog,
  getBuiltinBaseLayout,
} from './registry';
import { isGateOpening, openingFromRitualStyle, resolveOpeningPreset } from './opening';
import { resolveTheme } from './resolveTheme';
import { DEMO_INVITATIONS } from '../data/demoInvitations';

const FLORAL_EDITIONS = [
  'baroque-gold-frame',
  'porcelain-toile-floral',
  'applique-lace-ivory',
  'glass-garden-botanical',
  'royal-editorial-luxury',
] as const;

describe('design registry', () => {
  it('registers ten builtin editions (5 legacy + 5 floral)', () => {
    expect(REGISTRY_IDS).toHaveLength(10);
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
    expect(DESIGN_CATALOG['baroque-gold-frame'].demoSlug).toBe('baroque-elena-marco');
    expect(DESIGN_CATALOG['royal-editorial-luxury'].demoSlug).toBe('royal-amelia-henri');
  });

  it('maps layouts for legacy and floral editions', () => {
    expect(getBuiltinBaseLayout('shwe-maroon')).toBe('editorial');
    expect(getBuiltinBaseLayout('emerald-champagne')).toBe('botanical');
    expect(getBuiltinBaseLayout('midnight-silver')).toBe('silk-card');
    expect(getBuiltinBaseLayout('ivory-rosegold')).toBe('archival');
    expect(getBuiltinBaseLayout('noir-deco')).toBe('evening');
    expect(getBuiltinBaseLayout('baroque-gold-frame')).toBe('archival');
    expect(getBuiltinBaseLayout('porcelain-toile-floral')).toBe('botanical');
    expect(getBuiltinBaseLayout('applique-lace-ivory')).toBe('silk-card');
    expect(getBuiltinBaseLayout('glass-garden-botanical')).toBe('botanical');
    expect(getBuiltinBaseLayout('royal-editorial-luxury')).toBe('evening');
  });

  it('requires rich floral cardLayers on Step 4 editions', () => {
    for (const id of FLORAL_EDITIONS) {
      const layers = DESIGN_REGISTRY[id].cardLayers || [];
      expect(layers.length).toBeGreaterThanOrEqual(4);
      expect(layers.some((l) => l.role === 'floral' || l.role === 'lace')).toBe(true);
      expect(DESIGN_REGISTRY[id].layoutDensity).toBe('compact');
      expect(DEMO_INVITATIONS[id]?.slug).toBe(DESIGN_REGISTRY[id].demoSlug);
    }
  });

  it('gates floral editions on standard/premium plans', () => {
    expect(PLAN_DEFINITIONS.basic.allowedDesigns).not.toContain('baroque-gold-frame');
    expect(PLAN_DEFINITIONS.standard.allowedDesigns).toEqual(
      expect.arrayContaining([
        'porcelain-toile-floral',
        'applique-lace-ivory',
        'glass-garden-botanical',
      ])
    );
    expect(PLAN_DEFINITIONS.premium.allowedDesigns).toEqual(
      expect.arrayContaining([...FLORAL_EDITIONS])
    );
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

    const baroque = resolveTheme({ designId: 'baroque-gold-frame', paletteId: 'ivory-baroque-gold' });
    expect(baroque.opening).toBe('gate');
    expect(isGateOpening(baroque.opening)).toBe(true);
  });

  it('resolveOpeningPreset prefers explicit opening then ritualStyle', () => {
    expect(resolveOpeningPreset('gate', 'wax-seal')).toBe('gate');
    expect(resolveOpeningPreset(undefined, 'split-curtain')).toBe('gate');
    expect(resolveOpeningPreset(undefined, 'silk-veil')).toBe('veil');
    expect(resolveOpeningPreset('ribbon', 'wax-seal')).toBe('ribbon');
  });
});
