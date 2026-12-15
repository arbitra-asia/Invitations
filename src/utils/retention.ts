import type { WeddingEvent } from '../types/invitation';

export const POST_EVENT_RETENTION_MIN_DAYS = 15;
export const POST_EVENT_RETENTION_MAX_DAYS = 20;
export const POST_EVENT_RETENTION_DAYS = 18;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Top-level app and legal routes that cannot be claimed as an invitation slug. */
export const RESERVED_ROUTES = new Set<string>([
  'create',
  'dashboard',
  'admin',
  'terms',
  'privacy',
  'cookies',
  'legal',
  'faq',
  'p',
  'api',
  'login',
  'signin',
  'signup',
  'about',
  'support',
  'contact',
  'assets',
]);

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isReservedSlug(rawSlug: string): boolean {
  const clean = normalizeSlug(rawSlug);
  return clean.length > 0 && RESERVED_ROUTES.has(clean);
}

/** Finds the latest valid scheduled event date in the invitation's schedule. */
export function latestEventDate(events: Array<Pick<WeddingEvent, 'dateTimeIso'>>): Date | null {
  let latestMs: number | null = null;
  for (const ev of events || []) {
    if (!ev?.dateTimeIso) continue;
    const ms = new Date(ev.dateTimeIso).getTime();
    if (Number.isNaN(ms)) continue;
    if (latestMs === null || ms > latestMs) {
      latestMs = ms;
    }
  }
  return latestMs === null ? null : new Date(latestMs);
}

/**
 * Computes when an invitation link expires and is scheduled for removal:
 * 18 days (within the 15-20 day post-event retention window) after the final event date.
 * Pass ensureMinDaysFromNow=true on initial publish/drafting so a newly created card with a past date is not dead on arrival.
 */
export function computePostEventExpiryDate(
  events: Array<Pick<WeddingEvent, 'dateTimeIso'>>,
  referenceNowMs = Date.now(),
  options?: { ensureMinDaysFromNow?: boolean }
): Date {
  const latest = latestEventDate(events);
  if (!latest) {
    return new Date(referenceNowMs + 90 * DAY_MS);
  }
  const candidateMs = latest.getTime() + POST_EVENT_RETENTION_DAYS * DAY_MS;
  if (options?.ensureMinDaysFromNow) {
    const minLiveMs = referenceNowMs + POST_EVENT_RETENTION_DAYS * DAY_MS;
    return new Date(Math.max(candidateMs, minLiveMs));
  }
  return new Date(candidateMs);
}

export function computePostEventExpiryIso(
  events: Array<Pick<WeddingEvent, 'dateTimeIso'>>,
  referenceNowMs = Date.now(),
  options?: { ensureMinDaysFromNow?: boolean }
): string {
  return computePostEventExpiryDate(events, referenceNowMs, options).toISOString();
}

export type RetentionPhase = 'upcoming' | 'post_event_window' | 'expired';

export interface RetentionSummary {
  phase: RetentionPhase;
  lastEventDate: Date | null;
  expiresAtDate: Date;
  expiresDateLabel: string;
  daysUntilEvent: number | null;
  daysAfterEvent: number | null;
  daysRemainingBeforeRemoval: number;
  isExpired: boolean;
}

export function formatRetentionDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isTimestampExpired(isoOrMs: string | number | undefined, nowMs = Date.now()): boolean {
  if (isoOrMs === undefined || isoOrMs === '') return false;
  const ms = typeof isoOrMs === 'number' ? isoOrMs : new Date(isoOrMs).getTime();
  if (Number.isNaN(ms)) return false;
  return ms <= nowMs;
}

export function getRetentionSummary(
  invitation: { expiresAt?: string; events?: Array<Pick<WeddingEvent, 'dateTimeIso'>> },
  nowMs = Date.now()
): RetentionSummary {
  const lastEventDate = latestEventDate(invitation.events || []);
  const parsedExpiry = invitation.expiresAt ? new Date(invitation.expiresAt) : null;
  const expiresAtDate =
    parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
      ? parsedExpiry
      : computePostEventExpiryDate(invitation.events || [], nowMs);

  const expiresMs = expiresAtDate.getTime();
  const isExpired = expiresMs <= nowMs;
  const daysRemainingBeforeRemoval = isExpired ? 0 : Math.max(1, Math.ceil((expiresMs - nowMs) / DAY_MS));

  let daysUntilEvent: number | null = null;
  let daysAfterEvent: number | null = null;
  if (lastEventDate) {
    const diffMs = lastEventDate.getTime() - nowMs;
    if (diffMs >= 0) {
      daysUntilEvent = Math.ceil(diffMs / DAY_MS);
    } else {
      daysAfterEvent = Math.floor(-diffMs / DAY_MS);
    }
  }

  let phase: RetentionPhase = 'upcoming';
  if (isExpired) {
    phase = 'expired';
  } else if (lastEventDate && lastEventDate.getTime() <= nowMs) {
    phase = 'post_event_window';
  }

  return {
    phase,
    lastEventDate,
    expiresAtDate,
    expiresDateLabel: formatRetentionDate(expiresAtDate),
    daysUntilEvent,
    daysAfterEvent,
    daysRemainingBeforeRemoval,
    isExpired,
  };
}
