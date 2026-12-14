import { describe, expect, it } from 'vitest';
import { applyOccasion, applyWhen, createBlankDraft, suggestSlug, withPreviewFallbacks } from './blankDraft';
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
import { userFacingError } from './userFacingError';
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

describe('guest-facing errors', () => {
  const cases: Array<[unknown, string]> = [
    [{ code: 'auth/wrong-password', message: 'Firebase: Error (auth/wrong-password).' }, "That email and password don't match."],
    [{ code: 'auth/invalid-credential', message: 'Firebase: Error (auth/invalid-credential).' }, "That email and password don't match."],
    [{ message: 'Firebase: Error (auth/invalid-email).' }, 'Enter a valid email address.'],
    [{ message: 'Firebase: Error (auth/email-already-in-use).' }, 'That email already has an account. Sign in instead.'],
    [{ message: 'Firebase: Error (auth/weak-password).' }, 'Use a password of at least 6 characters.'],
    [{ message: 'Firebase: Error (auth/too-many-requests).' }, 'Too many attempts. Wait a moment, then try again.'],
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
