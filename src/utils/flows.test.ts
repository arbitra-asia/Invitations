import { describe, expect, it } from 'vitest';
import { applyOccasion, applyWhen, createBlankDraft, suggestSlug, withPreviewFallbacks } from './blankDraft';
import { shouldLeaveOnboarding } from './draftStore';
import { invitationLabel, monogramFor, resolveEventCopy, studioFieldLabels } from './eventCopy';
import {
  allowEditionPhotos,
  galleryPresentation,
  hasText,
  isStockGiftNote,
  sectionVisible,
  visibleText,
} from './pageContent';
import { fitInvitationToPlan, recommendPlan, signalsFromInvitation } from './recommendPlan';
import {
  computePostEventExpiryDate,
  getRetentionSummary,
  isReservedSlug,
  POST_EVENT_RETENTION_DAYS,
  POST_EVENT_RETENTION_MAX_DAYS,
  POST_EVENT_RETENTION_MIN_DAYS,
} from './retention';
import { userFacingError } from './userFacingError';
import { isLikelyZawgyi } from './myanmarText';
import { mapsEmbedUrl } from './safeUrl';
import { isWcagAaText } from './contrast';
import { CRAWLER_UA, SKIP_OG_PATHS } from '../../shared/crawler';
import type { EventType } from '../types/invitation';

const OCCASIONS: EventType[] = ['wedding', 'birthday', 'party', 'corporate', 'general'];

describe('empty fields on the published page', () => {
  it('keeps a blank field in the preview and drops it from the live page', () => {
    expect(visibleText('  ', 'Venue', 'preview')).toBe('Venue');
    expect(visibleText('', 'Venue', 'live')).toBeNull();
    expect(visibleText('  Kandawgyi  ', 'Venue', 'live')).toBe('Kandawgyi');
  });

  it('keeps a switched-on empty section in the preview only', () => {
    expect(sectionVisible(true, false, 'preview')).toBe(true);
    expect(sectionVisible(true, false, 'live')).toBe(false);
    expect(sectionVisible(true, true, 'live')).toBe(true);
    expect(sectionVisible(false, true, 'preview')).toBe(false);
  });

  it('hides an empty gallery on the live page and shows a frame in the preview', () => {
    expect(
      galleryPresentation({ enabled: true, photoCount: 0, weddingStock: true, demo: false, surface: 'live' })
    ).toBe('hidden');
    expect(
      galleryPresentation({ enabled: true, photoCount: 0, weddingStock: true, demo: false, surface: 'preview' })
    ).toBe('stock');
    expect(
      galleryPresentation({ enabled: true, photoCount: 0, weddingStock: false, demo: false, surface: 'preview' })
    ).toBe('placeholder');
    expect(
      galleryPresentation({ enabled: true, photoCount: 2, weddingStock: false, demo: false, surface: 'live' })
    ).toBe('photos');
    expect(
      galleryPresentation({ enabled: true, photoCount: 0, weddingStock: true, demo: true, surface: 'live' })
    ).toBe('stock');
    expect(
      galleryPresentation({ enabled: false, photoCount: 3, weddingStock: true, demo: true, surface: 'preview' })
    ).toBe('hidden');
  });

  it('uses edition photos in the preview and on catalogue demos, not on a published page', () => {
    expect(allowEditionPhotos('preview', false)).toBe(true);
    expect(allowEditionPhotos('live', true)).toBe(true);
    expect(allowEditionPhotos('live', false)).toBe(false);
  });
});

describe('create flow for every gathering', () => {
  for (const occasion of OCCASIONS) {
    it(`walks ${occasion} from a blank card through who, when, and look`, () => {
      const blank = applyOccasion(createBlankDraft(), occasion);
      expect(blank.eventType).toBe(occasion);
      expect(blank.content.en.storyText).toBe('');
      expect(blank.content.en.dressCodeText).toBe('');
      expect(blank.events[0].venueEn).toBe('');
      expect(invitationLabel(blank)).not.toMatch(/Aung|May/);
      expect(monogramFor(occasion, '', '', '')).toBe('');
      expect(studioFieldLabels(occasion).primaryEn.length).toBeGreaterThan(0);

      const named = {
        ...blank,
        content: {
          ...blank.content,
          en: {
            ...blank.content.en,
            primaryNames: occasion === 'corporate' ? 'Arbitra' : 'Hla',
            secondaryNames: occasion === 'wedding' ? 'Su' : '',
            eventTitle: occasion === 'wedding' || occasion === 'birthday' ? '' : 'Evening at the lake',
            storyText: '',
          },
        },
      };
      const dated = applyWhen(named, '2026-12-20', occasion === 'corporate' ? '' : 'Kandawgyi');
      expect(dated.content.en.weddingDateLabel).toMatch(/20/);
      expect(dated.events[0].venueEn).toBe(occasion === 'corporate' ? '' : 'Kandawgyi');

      const headline = resolveEventCopy(dated, 'en').headline;
      if (occasion === 'wedding') expect(headline).toBe('Hla & Su');
      if (occasion === 'birthday') {
        expect(headline).toBe('Hla');
        expect(resolveEventCopy(dated, 'en').scheduleEyebrow).toBe('Celebration timeline');
      }
      if (occasion !== 'wedding' && occasion !== 'birthday') expect(headline).toBe('Evening at the lake');
      expect(headline).not.toMatch(/Aung/);

      expect(visibleText(dated.content.en.storyText, 'Your story appears here.', 'live')).toBeNull();
      expect(visibleText(dated.content.en.storyText, 'Your story appears here.', 'preview')).toBe(
        'Your story appears here.'
      );
      expect(visibleText(dated.events[0].venueEn, 'Venue', 'live')).toBe(
        occasion === 'corporate' ? null : 'Kandawgyi'
      );

      const styled = {
        ...dated,
        designId: 'emerald-champagne' as const,
        customAccentColor: '#1F6B4A',
        displayFont: 'outfit' as const,
        heroStyle: 'split' as const,
      };
      const plan = recommendPlan(signalsFromInvitation(styled, 0));
      expect(plan.tier).not.toBe('basic');
      const fitted = fitInvitationToPlan(styled, 'basic');
      expect(fitted.designId).toBe('shwe-maroon');
      expect(fitted.plan).toBe('basic');
    });
  }

  it('suggests a link from the names and never invents a couple in the preview', () => {
    const draft = applyOccasion(createBlankDraft(), 'birthday');
    const named = {
      ...draft,
      content: {
        ...draft.content,
        en: { ...draft.content.en, primaryNames: 'Hla Hla', groomName: 'Hla Hla' },
      },
    };
    expect(suggestSlug(named)).toBe('hla-hla');
    const preview = withPreviewFallbacks(createBlankDraft());
    expect(preview.content.en.groomName).toBe('');
    expect(preview.content.en.brideName).toBe('');
    expect(JSON.stringify(preview)).not.toMatch(/Aung|Yangon/);
  });

  it('keeps the sample gift sentence in the preview and off the published page', () => {
    const note = createBlankDraft().content.en.giftNote;
    expect(isStockGiftNote(note)).toBe(true);
    expect(isStockGiftNote('A book, if you like')).toBe(false);
    expect(note.trim().length).toBeGreaterThan(0);
  });

  it('does not treat whitespace as content', () => {
    expect(hasText('   ')).toBe(false);
    expect(hasText('Hla')).toBe(true);
  });
});

describe('signed-in hosts leave the question screens', () => {
  it('skips most questions but keeps Date & Place (map) for signed-in hosts', () => {
    expect(shouldLeaveOnboarding(true, 'gathering', false)).toBe(true);
    expect(shouldLeaveOnboarding(true, 'who', false)).toBe(true);
    expect(shouldLeaveOnboarding(true, 'when', false)).toBe(false);
    expect(shouldLeaveOnboarding(true, 'look', false)).toBe(true);
    expect(shouldLeaveOnboarding(true, 'ready', false)).toBe(true);
  });

  it('keeps checkout open so a draft can be published after sign-in', () => {
    expect(shouldLeaveOnboarding(true, 'confirm', false)).toBe(false);
  });

  it('lets a guest stay, and lets a signed-in host start a card on purpose', () => {
    expect(shouldLeaveOnboarding(false, 'gathering', false)).toBe(false);
    expect(shouldLeaveOnboarding(true, 'gathering', true)).toBe(false);
    expect(shouldLeaveOnboarding(true, 'look', true)).toBe(false);
  });
});

describe('guest-facing errors', () => {
  const cases: Array<[unknown, string]> = [
    [{ code: 'auth/wrong-password', message: 'Firebase: Error (auth/wrong-password).' }, "That email and password don't match."],
    [{ code: 'auth/invalid-credential', message: 'Firebase: Error (auth/invalid-credential).' }, "That email and password don't match."],
    [{ message: 'Firebase: Error (auth/invalid-email).' }, 'Enter a valid email address.'],
    [{ message: 'Firebase: Error (auth/email-already-in-use).' }, 'That email already has an account. Sign in instead.'],
    [{ message: 'Firebase: Error (auth/weak-password).' }, 'Use a password of at least 6 characters.'],
    [{ message: 'Firebase: Error (auth/too-many-requests).' }, 'Too many attempts. Wait a moment, then try again.'],
    [{ code: 'auth/expired-action-code' }, 'That reset link expired. Request a new one from Sign in.'],
    [{ message: 'Firebase: Error (auth/invalid-action-code).' }, 'That reset link is no longer valid. Request a new one from Sign in.'],
    [{ message: 'Firebase: Error (auth/popup-closed-by-user).' }, 'Sign-in was cancelled.'],
    [{ code: 'permission-denied' }, 'That could not be saved for this account. Sign in again and retry.'],
    ['Missing or insufficient permissions.', 'That could not be saved for this account. Sign in again and retry.'],
    [{ message: '{"code":"unavailable","message":"offline"}' }, "We couldn't reach the server. Check your connection and try again."],
    [new Error('That link is already taken. Try another.'), 'That link is already taken. Try another.'],
    [new Error('That photo is too large. Use a smaller one.'), 'That photo is too large. Use a smaller one.'],
    [new Error('Firebase: Error (auth/internal-error).'), "Sign-in didn't complete. Try again."],
  ];

  for (const [error, expected] of cases) {
    it(`maps ${typeof error === 'string' ? error : JSON.stringify(error).slice(0, 80)}`, () => {
      const message = userFacingError(error, 'Something went wrong. Try again.');
      expect(message).toBe(expected);
      expect(message.toLowerCase()).not.toContain('firebase');
    });
  }
});

describe('post-event retention and reserved routes', () => {
  const DAY = 24 * 60 * 60 * 1000;

  it('sets post-event retention strictly within the 15–20 day window after the final event', () => {
    expect(POST_EVENT_RETENTION_DAYS).toBeGreaterThanOrEqual(POST_EVENT_RETENTION_MIN_DAYS);
    expect(POST_EVENT_RETENTION_DAYS).toBeLessThanOrEqual(POST_EVENT_RETENTION_MAX_DAYS);

    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const ev1 = new Date(now + 10 * DAY).toISOString();
    const ev2 = new Date(now + 20 * DAY).toISOString();
    const expiry = computePostEventExpiryDate([{ dateTimeIso: ev1 }, { dateTimeIso: ev2 }], now);
    expect(expiry.getTime()).toBe(new Date(ev2).getTime() + POST_EVENT_RETENTION_DAYS * DAY);
  });

  it('clamps past event dates only when ensureMinDaysFromNow is requested', () => {
    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const pastEvent = new Date(now - 30 * DAY).toISOString();
    const clamped = computePostEventExpiryDate([{ dateTimeIso: pastEvent }], now, { ensureMinDaysFromNow: true });
    expect(clamped.getTime()).toBe(now + POST_EVENT_RETENTION_DAYS * DAY);

    const unclamped = computePostEventExpiryDate([{ dateTimeIso: pastEvent }], now, { ensureMinDaysFromNow: false });
    expect(unclamped.getTime()).toBeLessThan(now);
  });

  it('classifies upcoming, post-event retention window, and expired phases cleanly', () => {
    const now = Date.UTC(2026, 5, 20, 12, 0, 0);

    const upcoming = getRetentionSummary(
      {
        events: [{ dateTimeIso: new Date(now + 5 * DAY).toISOString() }],
        expiresAt: new Date(now + (5 + POST_EVENT_RETENTION_DAYS) * DAY).toISOString(),
      },
      now
    );
    expect(upcoming.phase).toBe('upcoming');
    expect(upcoming.isExpired).toBe(false);

    const inWindow = getRetentionSummary(
      {
        events: [{ dateTimeIso: new Date(now - 10 * DAY).toISOString() }],
        expiresAt: new Date(now + 8 * DAY).toISOString(),
      },
      now
    );
    expect(inWindow.phase).toBe('post_event_window');
    expect(inWindow.daysAfterEvent).toBe(10);
    expect(inWindow.daysRemainingBeforeRemoval).toBe(8);
    expect(inWindow.isExpired).toBe(false);

    const expired = getRetentionSummary(
      {
        events: [{ dateTimeIso: new Date(now - 25 * DAY).toISOString() }],
        expiresAt: new Date(now - 7 * DAY).toISOString(),
      },
      now
    );
    expect(expired.phase).toBe('expired');
    expect(expired.isExpired).toBe(true);
    expect(expired.daysRemainingBeforeRemoval).toBe(0);
  });

  it('blocks legal and system routes from being claimed as invitation slugs', () => {
    for (const route of ['terms', 'privacy', 'cookies', 'legal', 'faq', 'create', 'dashboard', 'admin']) {
      expect(isReservedSlug(route)).toBe(true);
    }
    expect(isReservedSlug('kyaw-and-su-2026')).toBe(false);
  });
});

describe('P1 helpers', () => {
  it('builds a maps embed URL from a Google Maps query link', () => {
    const embed = mapsEmbedUrl('https://www.google.com/maps?q=Yangon');
    expect(embed).toContain('output=embed');
    expect(embed).toContain('Yangon');
    expect(mapsEmbedUrl('https://example.com/not-maps')).toBe('');
  });

  it('flags Zawgyi-looking Burmese text and accepts plain Unicode ranges lightly', () => {
    expect(isLikelyZawgyi('မင်္ဂလာပါ')).toBe(false);
    expect(isLikelyZawgyi('hello')).toBe(false);
  });

  it('requires 4.5:1 contrast for accent text on paper', () => {
    expect(isWcagAaText('#0F2B5B', '#FFFFFF')).toBe(true);
    expect(isWcagAaText('#F5D0C8', '#FAF8FC')).toBe(false);
  });

  it('matches search crawlers and skips legal/preview paths for OG rewrite', () => {
    expect(CRAWLER_UA.test('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(CRAWLER_UA.test('facebookexternalhit/1.1')).toBe(true);
    expect(SKIP_OG_PATHS.has('/terms')).toBe(true);
    expect(SKIP_OG_PATHS.has('/legal')).toBe(true);
  });
});
