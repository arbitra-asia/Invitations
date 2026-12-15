import type {
  CardPlacement,
  CardPlacementKind,
  CardPlacementPayload,
  CardPlacementTextKey,
} from '../types/invitation';
import type { PlacementHint } from '../types/theme';
import { getDesign } from '../designs/registry';

/** v1 drag whitelist — structured RSVP/map stay non-freeform. */
export const V1_PLACEMENT_KINDS: readonly CardPlacementKind[] = [
  'floral',
  'monogram',
  'text',
  'calendar',
  'ornament',
] as const;

export const MAX_CARD_PLACEMENTS = 12;

const DEFAULT_SIZE: Record<CardPlacementKind, { wPct: number; hPct: number }> = {
  floral: { wPct: 22, hPct: 18 },
  monogram: { wPct: 24, hPct: 14 },
  text: { wPct: 70, hPct: 12 },
  calendar: { wPct: 36, hPct: 28 },
  ornament: { wPct: 18, hPct: 14 },
  photo: { wPct: 40, hPct: 32 },
};

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function inferTextKey(id: string, kind: CardPlacementKind): CardPlacementTextKey | undefined {
  if (kind !== 'text') return undefined;
  const lower = id.toLowerCase();
  if (lower.includes('date')) return 'date';
  if (lower.includes('greet')) return 'greeting';
  return 'names';
}

function normalizePayload(
  kind: CardPlacementKind,
  id: string,
  payload?: CardPlacementPayload
): CardPlacementPayload | undefined {
  if (kind === 'text') {
    const textKey = payload?.textKey || inferTextKey(id, kind);
    return { ...payload, textKey };
  }
  if (kind === 'monogram') {
    return payload;
  }
  if (kind === 'floral' || kind === 'ornament' || kind === 'photo') {
    if (payload?.assetUrl || payload?.mediaId || payload?.label) return payload;
    return payload;
  }
  if (kind === 'calendar') {
    return { calendarRef: payload?.calendarRef || 'primary', ...payload };
  }
  return payload;
}

export function isV1PlacementKind(kind: string): kind is CardPlacementKind {
  return (V1_PLACEMENT_KINDS as readonly string[]).includes(kind);
}

/** Clamp a placement so its box stays inside the card (0–100%). */
export function clampPlacementToCard(placement: CardPlacement): CardPlacement {
  const size = DEFAULT_SIZE[placement.kind] || DEFAULT_SIZE.ornament;
  const wPct = clamp(placement.wPct ?? size.wPct, 8, 100);
  const hPct = clamp(placement.hPct ?? size.hPct, 6, 100);
  const xPct = clamp(placement.xPct, 0, 100 - wPct);
  const yPct = clamp(placement.yPct, 0, 100 - hPct);
  const zIndex = clamp(Math.round(placement.zIndex || 1), 1, 40);
  return {
    ...placement,
    xPct: Math.round(xPct * 100) / 100,
    yPct: Math.round(yPct * 100) / 100,
    wPct: Math.round(wPct * 100) / 100,
    hPct: Math.round(hPct * 100) / 100,
    zIndex,
  };
}

export function hintToPlacement(hint: PlacementHint): CardPlacement {
  const kind = isV1PlacementKind(hint.kind) ? hint.kind : 'ornament';
  const size = DEFAULT_SIZE[kind];
  return clampPlacementToCard({
    id: hint.id,
    kind,
    xPct: hint.xPct,
    yPct: hint.yPct,
    wPct: hint.wPct ?? size.wPct,
    hPct: hint.hPct ?? size.hPct,
    zIndex: hint.zIndex ?? (kind === 'floral' || kind === 'ornament' ? 2 : 6),
    themeSlotId: hint.themeSlotId,
    payload: normalizePayload(kind, hint.id, undefined),
  });
}

/** Builtin fallback when a design has no defaultPlacements. */
export function builtinDefaultPlacements(): CardPlacement[] {
  return [
    hintToPlacement({
      id: 'floral-tl',
      kind: 'floral',
      xPct: 3,
      yPct: 4,
      wPct: 24,
      hPct: 20,
      zIndex: 2,
      themeSlotId: 'corner-tl',
    }),
    hintToPlacement({
      id: 'floral-br',
      kind: 'floral',
      xPct: 72,
      yPct: 76,
      wPct: 24,
      hPct: 20,
      zIndex: 2,
      themeSlotId: 'corner-br',
    }),
    hintToPlacement({
      id: 'monogram',
      kind: 'monogram',
      xPct: 38,
      yPct: 16,
      wPct: 24,
      hPct: 12,
      zIndex: 6,
      themeSlotId: 'monogram',
    }),
    hintToPlacement({
      id: 'names',
      kind: 'text',
      xPct: 10,
      yPct: 30,
      wPct: 80,
      hPct: 16,
      zIndex: 6,
      themeSlotId: 'names',
    }),
    hintToPlacement({
      id: 'date',
      kind: 'text',
      xPct: 18,
      yPct: 50,
      wPct: 64,
      hPct: 8,
      zIndex: 6,
      themeSlotId: 'date',
    }),
  ].map((p) =>
    p.id === 'names'
      ? { ...p, payload: { textKey: 'names' } }
      : p.id === 'date'
        ? { ...p, payload: { textKey: 'date' } }
        : p
  );
}

export function defaultPlacementsForDesign(designId: string | undefined | null): CardPlacement[] {
  const config = getDesign(designId || undefined);
  const hints = config?.defaultPlacements;
  if (hints && hints.length > 0) {
    return hints.slice(0, MAX_CARD_PLACEMENTS).map(hintToPlacement);
  }
  return builtinDefaultPlacements();
}

/** Normalize arbitrary stored / inbound placements for editor + guest. */
export function normalizeCardPlacements(input: unknown): CardPlacement[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: CardPlacement[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const id = String(item.id || '').trim().slice(0, 64);
    const kind = String(item.kind || '');
    if (!id || seen.has(id) || !isV1PlacementKind(kind)) continue;
    seen.add(id);
    const payload =
      item.payload && typeof item.payload === 'object'
        ? (item.payload as CardPlacementPayload)
        : undefined;
    out.push(
      clampPlacementToCard({
        id,
        kind,
        xPct: Number(item.xPct),
        yPct: Number(item.yPct),
        wPct: item.wPct != null ? Number(item.wPct) : undefined,
        hPct: item.hPct != null ? Number(item.hPct) : undefined,
        zIndex: Number(item.zIndex) || 1,
        locked: Boolean(item.locked),
        themeSlotId: item.themeSlotId ? String(item.themeSlotId).slice(0, 64) : undefined,
        payload: normalizePayload(kind, id, payload),
      })
    );
    if (out.length >= MAX_CARD_PLACEMENTS) break;
  }
  return out;
}

/** Resolve placements for an invite: saved list, else theme defaults. */
export function resolveCardPlacements(
  saved: CardPlacement[] | undefined | null,
  designId: string | undefined | null
): CardPlacement[] {
  const normalized = normalizeCardPlacements(saved);
  if (normalized.length > 0) return normalized;
  return defaultPlacementsForDesign(designId);
}

export function placementHasTextKey(
  placements: CardPlacement[],
  textKey: CardPlacementTextKey | 'monogram'
): boolean {
  if (textKey === 'monogram') {
    return placements.some((p) => p.kind === 'monogram');
  }
  return placements.some((p) => p.kind === 'text' && p.payload?.textKey === textKey);
}

export function movePlacement(
  placements: CardPlacement[],
  id: string,
  xPct: number,
  yPct: number
): CardPlacement[] {
  return placements.map((p) =>
    p.id === id && !p.locked ? clampPlacementToCard({ ...p, xPct, yPct }) : p
  );
}

/** Firestore-safe payload (strip undefined). */
export function serializeCardPlacements(placements: CardPlacement[]): CardPlacement[] {
  return normalizeCardPlacements(placements).map((p) => {
    const next: CardPlacement = {
      id: p.id,
      kind: p.kind,
      xPct: p.xPct,
      yPct: p.yPct,
      zIndex: p.zIndex,
    };
    if (p.wPct != null) next.wPct = p.wPct;
    if (p.hPct != null) next.hPct = p.hPct;
    if (p.locked) next.locked = true;
    if (p.themeSlotId) next.themeSlotId = p.themeSlotId;
    if (p.payload && Object.keys(p.payload).length > 0) {
      const payload: CardPlacementPayload = {};
      if (p.payload.textKey) payload.textKey = p.payload.textKey;
      if (p.payload.assetUrl) payload.assetUrl = String(p.payload.assetUrl).slice(0, 240);
      if (p.payload.mediaId) payload.mediaId = String(p.payload.mediaId).slice(0, 80);
      if (p.payload.calendarRef) payload.calendarRef = String(p.payload.calendarRef).slice(0, 40);
      if (p.payload.label) payload.label = String(p.payload.label).slice(0, 80);
      if (Object.keys(payload).length > 0) next.payload = payload;
    }
    return next;
  });
}
