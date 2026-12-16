import { describe, expect, it } from 'vitest';
import type { CardPlacement } from '../types/invitation';
import {
  builtinDefaultPlacements,
  clampPlacementToCard,
  defaultPlacementsForDesign,
  movePlacement,
  normalizeCardPlacements,
  placementHasTextKey,
  resolveCardPlacements,
  serializeCardPlacements,
} from './cardPlacements';

describe('cardPlacements', () => {
  it('clamps placements inside the card box', () => {
    const clamped = clampPlacementToCard({
      id: 'names',
      kind: 'text',
      xPct: 95,
      yPct: -10,
      wPct: 40,
      hPct: 20,
      zIndex: 99,
      payload: { textKey: 'names' },
    });
    expect(clamped.xPct).toBeLessThanOrEqual(60);
    expect(clamped.yPct).toBe(0);
    expect(clamped.zIndex).toBe(40);
  });

  it('normalizes and drops invalid kinds', () => {
    const raw = [
      { id: 'ok', kind: 'floral', xPct: 10, yPct: 10, zIndex: 2 },
      { id: 'bad', kind: 'rsvp', xPct: 1, yPct: 1, zIndex: 1 },
      { id: '', kind: 'text', xPct: 1, yPct: 1, zIndex: 1 },
    ];
    const normalized = normalizeCardPlacements(raw);
    expect(normalized).toHaveLength(1);
    expect(normalized[0].id).toBe('ok');
  });

  it('seeds theme defaults for shwe-maroon', () => {
    const defaults = defaultPlacementsForDesign('shwe-maroon');
    expect(defaults.length).toBeGreaterThanOrEqual(4);
    expect(defaults.some((p) => p.kind === 'floral')).toBe(true);
    expect(defaults.some((p) => p.kind === 'monogram')).toBe(true);
    expect(placementHasTextKey(defaults, 'names')).toBe(true);
    expect(placementHasTextKey(defaults, 'date')).toBe(true);
  });

  it('falls back to builtin defaults for unknown designs', () => {
    const defaults = defaultPlacementsForDesign('not-a-real-design');
    expect(defaults.length).toBe(builtinDefaultPlacements().length);
  });

  it('resolve prefers saved placements over theme defaults', () => {
    const saved: CardPlacement[] = [
      {
        id: 'floral-only',
        kind: 'floral',
        xPct: 5,
        yPct: 5,
        wPct: 20,
        hPct: 18,
        zIndex: 2,
      },
    ];
    const resolved = resolveCardPlacements(saved, 'shwe-maroon');
    expect(resolved).toHaveLength(1);
    expect(resolved[0].id).toBe('floral-only');
  });

  it('resolve uses theme defaults when saved is empty', () => {
    const resolved = resolveCardPlacements([], 'shwe-maroon');
    expect(resolved.length).toBeGreaterThan(1);
  });

  it('moves a placement and clamps', () => {
    const base = builtinDefaultPlacements();
    const target = base.find((p) => p.id === 'monogram');
    expect(target).toBeTruthy();
    const moved = movePlacement(base, 'monogram', 200, 200);
    const next = moved.find((p) => p.id === 'monogram')!;
    expect(next.xPct).toBeLessThanOrEqual(100 - (next.wPct || 0));
    expect(next.yPct).toBeLessThanOrEqual(100 - (next.hPct || 0));
  });

  it('serializes without undefined fields for Firestore', () => {
    const serialized = serializeCardPlacements(builtinDefaultPlacements());
    for (const item of serialized) {
      expect(item.id).toBeTruthy();
      expect(item.kind).toBeTruthy();
      expect(typeof item.xPct).toBe('number');
      expect(typeof item.yPct).toBe('number');
      expect(Number.isInteger(item.zIndex)).toBe(true);
      expect(JSON.parse(JSON.stringify(item))).toEqual(item);
    }
  });
});
