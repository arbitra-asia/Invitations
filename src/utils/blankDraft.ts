import type { EventType, InvitationDoc, LocalizedContent } from '../types/invitation';
import { defaultSectionsFor, eventTypeOf, invitationLabel } from './eventCopy';
import { computePostEventExpiryIso, isReservedSlug, yangonDateKey, YANGON_OFFSET } from './retention';

const WEEKDAYS_MY = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];
const MONTHS_MY = [
  'ဇန်နဝါရီ',
  'ဖေဖော်ဝါရီ',
  'မတ်',
  'ဧပြီ',
  'မေ',
  'ဇွန်',
  'ဇူလိုင်',
  'ဩဂုတ်',
  'စက်တင်ဘာ',
  'အောက်တိုဘာ',
  'နိုဝင်ဘာ',
  'ဒီဇင်ဘာ',
];

const GREETINGS: Record<EventType, { en: string; my: string }> = {
  wedding: { en: 'With the blessings of our families', my: 'နှစ်ဖက်မိဘများ၏ ဂုဏ်ကျေးဇူးနှင့်' },
  birthday: { en: 'Please join the celebration', my: 'ပွဲသို့ ဖိတ်ကြားအပ်ပါသည်' },
  party: { en: 'You are invited', my: 'ဖိတ်ကြားအပ်ပါသည်' },
  corporate: { en: 'You are invited', my: 'ဖိတ်ကြားအပ်ပါသည်' },
  general: { en: 'You are invited', my: 'ဖိတ်ကြားအပ်ပါသည်' },
};

const STORIES: Record<EventType, { en: string; my: string }> = {
  wedding: { en: 'Our story', my: 'ကျွန်ုပ်တို့၏ ဇာတ်လမ်း' },
  birthday: { en: 'The story', my: 'ဇာတ်လမ်း' },
  party: { en: 'About the night', my: 'ညအကြောင်း' },
  corporate: { en: 'About the programme', my: 'အစီအစဉ်အကြောင်း' },
  general: { en: 'Story', my: 'ဇာတ်လမ်း' },
};

const SCHEDULES: Record<EventType, { en: string; my: string }> = {
  wedding: { en: 'Ceremony', my: 'အခမ်းအနား' },
  birthday: { en: 'Celebration', my: 'ပွဲ' },
  party: { en: 'Evening', my: 'ညပိုင်း' },
  corporate: { en: 'Programme', my: 'အစီအစဉ်' },
  general: { en: 'Gathering', my: 'ပွဲ' },
};

const KNOWN_GREETINGS = new Set(Object.values(GREETINGS).flatMap((item) => [item.en, item.my]));
const KNOWN_STORIES = new Set(Object.values(STORIES).flatMap((item) => [item.en, item.my, 'Our story', 'The Story']));
const KNOWN_SCHEDULES = new Set(Object.values(SCHEDULES).flatMap((item) => [item.en, item.my]));

const SLUG_FALLBACK: Record<EventType, string> = {
  wedding: 'our-wedding',
  birthday: 'birthday',
  party: 'the-party',
  corporate: 'the-event',
  general: 'invitation',
};

function emptyCopy(language: 'en' | 'my'): LocalizedContent {
  const my = language === 'my';
  return {
    heroGreeting: my ? GREETINGS.wedding.my : GREETINGS.wedding.en,
    brideName: '',
    brideTitle: '',
    brideBio: '',
    brideParents: '',
    groomName: '',
    groomTitle: '',
    groomBio: '',
    groomParents: '',
    monogramLetters: '',
    weddingDateLabel: '',
    lunarDateLabel: '',
    storyTitle: my ? STORIES.wedding.my : STORIES.wedding.en,
    storyText: '',
    dressCodeTitle: my ? 'ဝတ်စားဆင်ယင်မှု' : 'Dress',
    dressCodeText: '',
    travelText: '',
    faqItems: [],
    liveStreamLabel: '',
    liveStreamUrl: '',
    giftNote: my
      ? 'လူကြီးမင်းတို့ ကြွရောက်ခြင်းသည်ပင် အမွန်မြတ်ဆုံး လက်ဆောင်ဖြစ်ပါသည်။'
      : 'Your presence is the gift that matters most.',
    thankYouMessage: '',
  };
}

export function createBlankDraft(): InvitationDoc {
  const now = Date.now();
  const eventDay = yangonDateKey(now + 90 * 24 * 60 * 60 * 1000);
  const initialEvents = [
    {
      id: 'ev-1',
      titleEn: SCHEDULES.wedding.en,
      titleMy: SCHEDULES.wedding.my,
      dateTimeIso: `${eventDay}T09:00:00${YANGON_OFFSET}`,
      timeLabelEn: '9:00 AM',
      timeLabelMy: 'နံနက် ၉:၀၀',
      venueEn: '',
      venueMy: '',
      addressEn: '',
      addressMy: '',
      googleMapsUrl: '',
      targetGroups: ['all' as const],
    },
  ];
  return {
    id: 'local-draft',
    slug: '',
    ownerUid: '',
    status: 'draft',
    plan: 'basic',
    billingState: 'paywall_gap',
    verifiedBadge: false,
    needsReview: false,
    expiresAt: computePostEventExpiryIso(initialEvents, Date.now(), { ensureMinDaysFromNow: true }),
    designId: 'shwe-maroon',
    paletteId: 'silk-pearl-champagne',
    customAccentColor: '',
    autoApproveWishes: false,
    thankYouMode: false,
    visibleSections: { ...defaultSectionsFor('wedding'), gallery: false },
    content: { en: emptyCopy('en'), my: emptyCopy('my') },
    events: initialEvents,
    giftAccounts: [],
    musicConfig: { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
    videoConfig: { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
    rsvpConfig: {
      deadlineIso: yangonDateKey(now + 83 * 24 * 60 * 60 * 1000),
      askMeal: false,
      askNotes: true,
      maxPartySize: 4,
    },
    eventType: 'wedding',
    customDomain: '',
    guestAlbum: false,
  };
}

/** Switch the gathering without erasing names the person already typed. */
export function applyOccasion(invitation: InvitationDoc, eventType: EventType): InvitationDoc {
  const greet = GREETINGS[eventType];
  const story = STORIES[eventType];
  const schedule = SCHEDULES[eventType];
  const en = invitation.content.en;
  const my = invitation.content.my;
  return {
    ...invitation,
    eventType,
    visibleSections: { ...defaultSectionsFor(eventType), gallery: false },
    content: {
      en: {
        ...en,
        heroGreeting: KNOWN_GREETINGS.has(en.heroGreeting) ? greet.en : en.heroGreeting,
        storyTitle: KNOWN_STORIES.has(en.storyTitle) ? story.en : en.storyTitle,
      },
      my: {
        ...my,
        heroGreeting: KNOWN_GREETINGS.has(my.heroGreeting) ? greet.my : my.heroGreeting,
        storyTitle: KNOWN_STORIES.has(my.storyTitle) ? story.my : my.storyTitle,
      },
    },
    events: invitation.events.map((event, index) =>
      index === 0 && (KNOWN_SCHEDULES.has(event.titleEn) || !event.titleEn.trim())
        ? { ...event, titleEn: schedule.en, titleMy: schedule.my }
        : event
    ),
  };
}

export function formatDateLines(isoDate: string): { en: string; my: string } {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return { en: '', my: '' };
  const date = new Date(`${isoDate}T12:00:00${YANGON_OFFSET}`);
  if (Number.isNaN(date.getTime())) return { en: '', my: '' };
  const en = date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Yangon',
  });
  const yangonDay = new Date(date.getTime() + 390 * 60 * 1000).getUTCDay();
  const my = `${year} ခုနှစ်၊ ${MONTHS_MY[month - 1]}လ ${day} ရက် (${WEEKDAYS_MY[yangonDay]}နေ့)`;
  return { en, my };
}

export function applyWhen(
  invitation: InvitationDoc,
  isoDate: string,
  venue: string,
  details?: { address?: string; googleMapsUrl?: string }
): InvitationDoc {
  const lines = isoDate ? formatDateLines(isoDate) : { en: '', my: '' };
  const previousEn = invitation.content.en.weddingDateLabel;
  const previousMy = invitation.content.my.weddingDateLabel;
  const myUntouched = !previousMy.trim() || previousMy === previousEn;
  const nextEvents = invitation.events.map((event, index) => {
    if (index !== 0) return event;
    const venueMy = !event.venueMy.trim() || event.venueMy === event.venueEn ? venue : event.venueMy;
    const dateTimeIso = isoDate ? `${isoDate}T09:00:00${YANGON_OFFSET}` : event.dateTimeIso;
    const addressEn = details?.address !== undefined ? details.address : event.addressEn;
    const addressMy =
      details?.address !== undefined
        ? !event.addressMy.trim() || event.addressMy === event.addressEn
          ? details.address
          : event.addressMy
        : event.addressMy;
    const googleMapsUrl =
      details?.googleMapsUrl !== undefined ? details.googleMapsUrl : event.googleMapsUrl;
    return { ...event, venueEn: venue, venueMy, addressEn, addressMy, googleMapsUrl, dateTimeIso };
  });
  return {
    ...invitation,
    expiresAt: computePostEventExpiryIso(nextEvents, Date.now(), { ensureMinDaysFromNow: true }),
    content: {
      en: { ...invitation.content.en, weddingDateLabel: lines.en },
      my: {
        ...invitation.content.my,
        weddingDateLabel: myUntouched ? lines.my : previousMy,
      },
    },
    events: nextEvents,
  };
}

export function dateInputValue(invitation: InvitationDoc): string {
  if (!invitation.content.en.weddingDateLabel.trim()) return '';
  const iso = invitation.events[0]?.dateTimeIso || '';
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function slugPlaceholder(eventType: EventType): string {
  return SLUG_FALLBACK[eventType];
}

export function suggestSlug(invitation: InvitationDoc): string {
  const type = eventTypeOf(invitation);
  const en = invitation.content.en;
  const raw =
    type === 'wedding'
      ? [en.primaryNames || en.groomName, en.secondaryNames || en.brideName].filter(Boolean).join(' ')
      : type === 'birthday'
        ? en.primaryNames || en.groomName
        : en.eventTitle || en.hostNames || en.primaryNames || en.groomName || '';
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  if (slug.length >= 2) {
    return isReservedSlug(slug) ? `${slug}-event` : slug;
  }
  return SLUG_FALLBACK[type];
}

/** Keep typed names. Never invent a couple, a city, or a date. */
export function withPreviewFallbacks(invitation: InvitationDoc): InvitationDoc {
  const en = invitation.content.en;
  const my = invitation.content.my;
  return {
    ...invitation,
    eventType: eventTypeOf(invitation),
    content: {
      en: {
        ...en,
        primaryNames: en.primaryNames || en.groomName,
        secondaryNames: en.secondaryNames || en.brideName,
      },
      my: {
        ...my,
        primaryNames: my.primaryNames || my.groomName,
        secondaryNames: my.secondaryNames || my.brideName,
        weddingDateLabel: my.weddingDateLabel || en.weddingDateLabel,
      },
    },
  };
}

export function previewHeadline(invitation: InvitationDoc): string {
  return invitationLabel(withPreviewFallbacks(invitation));
}
