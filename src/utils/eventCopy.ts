import {
  DesignSectionTitles,
  EventType,
  InvitationDoc,
  Language,
  LocalizedContent,
  MonogramMode,
  VisibleSections,
} from '../types/invitation';
import { displayMonogram } from './designPresentation';
import { DEFAULT_VISIBLE_SECTIONS } from './plans';

export const EVENT_TYPES: EventType[] = ['wedding', 'birthday', 'party', 'corporate', 'general'];

export interface ResolvedEventCopy {
  eventType: EventType;
  mode: 'pair' | 'single' | 'title';
  portraitMode: 'pair' | 'single' | 'none';
  useWeddingStock: boolean;
  primaryName: string;
  secondaryName: string;
  headline: string;
  subheadline: string;
  eventTitle: string;
  rolePrimary: string;
  roleSecondary: string;
  hostPrimary: string;
  hostSecondary: string;
  monogram: string;
  dateLabel: string;
  countdownHeading: string;
  scheduleHeading: string;
  scheduleEyebrow: string;
  ritualEyebrow: string;
  utilityLabel: string;
  storyHeading: string;
  shareText: string;
  notesLabel: string;
}

export function eventTypeOf(invitation: Pick<InvitationDoc, 'eventType'>): EventType {
  return invitation.eventType && EVENT_TYPES.includes(invitation.eventType) ? invitation.eventType : 'wedding';
}

export function defaultSectionsFor(eventType: EventType): VisibleSections {
  if (eventType === 'wedding') return { ...DEFAULT_VISIBLE_SECTIONS };
  if (eventType === 'birthday') {
    return {
      ...DEFAULT_VISIBLE_SECTIONS,
      lunarDate: false,
      dressCode: true,
      tableLookup: false,
      liveStream: false,
      video: false,
    };
  }
  if (eventType === 'party') {
    return {
      ...DEFAULT_VISIBLE_SECTIONS,
      lunarDate: false,
      ourStory: true,
      tableLookup: false,
      gifts: true,
    };
  }
  if (eventType === 'corporate') {
    return {
      ...DEFAULT_VISIBLE_SECTIONS,
      lunarDate: false,
      gifts: false,
      wishingWell: false,
      tableLookup: false,
      liveStream: true,
      dressCode: true,
    };
  }
  return {
    ...DEFAULT_VISIBLE_SECTIONS,
    lunarDate: false,
    tableLookup: false,
  };
}

interface EventProfile {
  mode: ResolvedEventCopy['mode'];
  portraitMode: ResolvedEventCopy['portraitMode'];
  countdown: { en: string; my: string };
  schedule: { en: string; my: string };
  scheduleEyebrow: { en: string; my: string };
  ritual: { en: string; my: string };
  notes: { en: string; my: string };
}

const PROFILES: Record<EventType, EventProfile> = {
  wedding: {
    mode: 'pair',
    portraitMode: 'pair',
    countdown: { en: 'Counting Down To Our Day', my: 'မင်္ဂလာရက်မြတ်သို့' },
    schedule: { en: 'Ceremony & Schedule', my: 'မင်္ဂလာအခမ်းအနား အစီအစဉ်' },
    scheduleEyebrow: { en: 'Ceremony timeline', my: 'ပွဲအစီအစဉ်' },
    ritual: { en: 'Wedding Invitation', my: 'မင်္ဂလာဖိတ်စာ' },
    notes: { en: 'Notes for the Couple (optional)', my: 'မှတ်ချက် (ရှိပါက)' },
  },
  birthday: {
    mode: 'single',
    portraitMode: 'single',
    countdown: { en: 'Counting Down To The Celebration', my: 'နေ့ထူးနေ့မြတ်သို့' },
    schedule: { en: 'Celebration Schedule', my: 'ပွဲအစီအစဉ်' },
    scheduleEyebrow: { en: 'Celebration timeline', my: 'ပွဲအစီအစဉ်' },
    ritual: { en: 'Birthday Invitation', my: 'မွေးနေ့ဖိတ်စာ' },
    notes: { en: 'Note for the host (optional)', my: 'မှတ်ချက် (ရှိပါက)' },
  },
  party: {
    mode: 'title',
    portraitMode: 'none',
    countdown: { en: 'Counting Down To The Party', my: 'ပါတီနေ့သို့' },
    schedule: { en: 'Evening Schedule', my: 'ညပိုင်းအစီအစဉ်' },
    scheduleEyebrow: { en: 'Evening timeline', my: 'ညပိုင်းအစီအစဉ်' },
    ritual: { en: 'You Are Invited', my: 'ဖိတ်ကြားလွှာ' },
    notes: { en: 'Note for the hosts (optional)', my: 'မှတ်ချက် (ရှိပါက)' },
  },
  corporate: {
    mode: 'title',
    portraitMode: 'none',
    countdown: { en: 'Counting Down To The Event', my: 'ပွဲနေ့သို့' },
    schedule: { en: 'Programme', my: 'အစီအစဉ်' },
    scheduleEyebrow: { en: 'Programme', my: 'အစီအစဉ်' },
    ritual: { en: 'Corporate Invitation', my: 'ကော်ပိုရိတ်ဖိတ်စာ' },
    notes: { en: 'Note for the organiser (optional)', my: 'မှတ်ချက် (ရှိပါက)' },
  },
  general: {
    mode: 'title',
    portraitMode: 'single',
    countdown: { en: 'Counting Down', my: 'နေ့ရက်သို့' },
    schedule: { en: 'Schedule', my: 'အစီအစဉ်' },
    scheduleEyebrow: { en: 'Timeline', my: 'အစီအစဉ်' },
    ritual: { en: 'Invitation', my: 'ဖိတ်စာ' },
    notes: { en: 'Notes (optional)', my: 'မှတ်ချက် (ရှိပါက)' },
  },
};

function pick(language: Language, pair: { en: string; my: string }): string {
  return language === 'my' ? pair.my : pair.en;
}

function designTitle(
  language: Language,
  titles: DesignSectionTitles | undefined,
  kind: 'countdown' | 'schedule'
): string {
  if (!titles) return '';
  if (kind === 'countdown') return (language === 'my' ? titles.countdownMy : titles.countdownEn) || '';
  return (language === 'my' ? titles.scheduleMy : titles.scheduleEn) || '';
}

export function resolveEventCopy(
  invitation: InvitationDoc,
  language: Language,
  options?: { titles?: DesignSectionTitles; monogramMode?: MonogramMode }
): ResolvedEventCopy {
  const eventType = eventTypeOf(invitation);
  const profile = PROFILES[eventType];
  const c = invitation.content[language];
  const other = invitation.content[language === 'en' ? 'my' : 'en'];
  const primary = (c.primaryNames || c.groomName || '').trim();
  const secondary = (c.secondaryNames || c.brideName || '').trim();
  const eventTitle = (c.eventTitle || '').trim();
  const host = (c.hostNames || '').trim();

  const ritual = pick(language, profile.ritual);
  let headline = '';
  let subheadline = '';
  if (profile.mode === 'pair') {
    headline = secondary ? `${primary} & ${secondary}` : primary || ritual;
    subheadline = '';
  } else if (profile.mode === 'single') {
    headline = eventTitle || primary || ritual;
    subheadline = eventTitle ? primary : host;
  } else {
    headline = eventTitle || primary || ritual;
    subheadline = host || (eventTitle ? primary : '');
  }

  const countdownHeading =
    (c.countdownTitle || '').trim() ||
    designTitle(language, options?.titles, 'countdown') ||
    pick(language, profile.countdown);
  const scheduleHeading =
    (c.scheduleTitle || '').trim() ||
    designTitle(language, options?.titles, 'schedule') ||
    pick(language, profile.schedule);

  const myPrimary = (other.primaryNames || other.groomName || '').trim();
  const mySecondary = (other.secondaryNames || other.brideName || '').trim();
  const shareNames =
    profile.mode === 'pair' && mySecondary ? `${myPrimary} နှင့် ${mySecondary}` : (other.eventTitle || myPrimary || headline);

  const shareText = `မင်္ဂလာပါရှင့်/ခင်ဗျာ။ ${shareNames} ၏ ဖိတ်ကြားလွှာကို ကြည့်ရှုနိုင်ပါသည်။`;

  return {
    eventType,
    mode: profile.mode,
    portraitMode: profile.portraitMode,
    useWeddingStock: eventType === 'wedding',
    primaryName: primary,
    secondaryName: secondary,
    headline,
    subheadline,
    eventTitle: eventTitle || headline,
    rolePrimary: (c.rolePrimary || c.groomTitle || '').trim(),
    roleSecondary: (c.roleSecondary || c.brideTitle || '').trim(),
    hostPrimary: host || c.groomParents,
    hostSecondary: c.brideParents,
    monogram: displayMonogram(c.monogramLetters, options?.monogramMode, eventTitle || primary),
    dateLabel: c.weddingDateLabel,
    countdownHeading,
    scheduleHeading,
    scheduleEyebrow: pick(language, profile.scheduleEyebrow),
    ritualEyebrow: pick(language, profile.ritual),
    utilityLabel: c.monogramLetters,
    storyHeading: c.storyTitle,
    shareText,
    notesLabel: pick(language, profile.notes),
  };
}

export function studioFieldLabels(eventType: EventType): {
  section: string;
  primaryEn: string;
  primaryMy: string;
  secondaryEn: string;
  secondaryMy: string;
  hostEn: string;
  titleEn: string;
  monogram: string;
  story: string;
  video: string;
} {
  if (eventType === 'wedding') {
    return {
      section: '01. Couple, Job Titles, Bios & Parents Honorifics',
      primaryEn: 'Groom Name (English)',
      primaryMy: 'သတို့သားအမည် (မြန်မာ)',
      secondaryEn: 'Bride Name (English)',
      secondaryMy: 'သတို့သမီးအမည် (မြန်မာ)',
      hostEn: 'Host line (optional, both languages use parent fields below)',
      titleEn: 'Event title (optional — weddings use the couple names)',
      monogram: 'Monogram Letters',
      story: 'Our Story',
      video: 'Wedding Video',
    };
  }
  if (eventType === 'birthday') {
    return {
      section: '01. Celebrant, Hosts & Greeting',
      primaryEn: 'Celebrant name (English)',
      primaryMy: 'မွေးနေ့ရှင်အမည် (မြန်မာ)',
      secondaryEn: 'Secondary name (optional)',
      secondaryMy: 'ဒုတိယအမည် (မြန်မာ)',
      hostEn: 'Hosted by',
      titleEn: 'Event title',
      monogram: 'Age or monogram',
      story: 'The Story',
      video: 'Celebration Video',
    };
  }
  if (eventType === 'party') {
    return {
      section: '01. Party Title & Hosts',
      primaryEn: 'Host name (English)',
      primaryMy: 'အိမ်ရှင်အမည် (မြန်မာ)',
      secondaryEn: 'Co-host (optional)',
      secondaryMy: 'တွဲဖက်အိမ်ရှင် (မြန်မာ)',
      hostEn: 'Host line shown under the title',
      titleEn: 'Party title',
      monogram: 'Mark or initial',
      story: 'About the Night',
      video: 'Party Video',
    };
  }
  if (eventType === 'corporate') {
    return {
      section: '01. Organisation & Programme Title',
      primaryEn: 'Organisation or speaker (English)',
      primaryMy: 'အဖွဲ့အစည်း (မြန်မာ)',
      secondaryEn: 'Partner name (optional)',
      secondaryMy: 'မိတ်ဖက်အမည် (မြန်မာ)',
      hostEn: 'Hosted by',
      titleEn: 'Event title',
      monogram: 'Mark',
      story: 'About the Programme',
      video: 'Event Video',
    };
  }
  return {
    section: '01. Hosts & Invitation Title',
    primaryEn: 'Primary name (English)',
    primaryMy: 'အမည် (မြန်မာ)',
    secondaryEn: 'Secondary name (optional)',
    secondaryMy: 'ဒုတိယအမည် (မြန်မာ)',
    hostEn: 'Host line',
    titleEn: 'Invitation title',
    monogram: 'Monogram',
    story: 'Story',
    video: 'Video',
  };
}

function blankFaq(): LocalizedContent['faqItems'] {
  return [];
}

export function emptyLocalized(partial: Partial<LocalizedContent>): LocalizedContent {
  return {
    heroGreeting: '',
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
    storyTitle: '',
    storyText: '',
    dressCodeTitle: '',
    dressCodeText: '',
    travelText: '',
    faqItems: blankFaq(),
    liveStreamLabel: '',
    liveStreamUrl: '',
    giftNote: '',
    thankYouMessage: '',
    ...partial,
  };
}

/** Initials for the crest. Empty stays empty so the card does not invent a couple mark. */
export function monogramFor(eventType: EventType, primary: string, secondary: string, title: string): string {
  const initial = (value: string) => {
    const match = value.trim().match(/[A-Za-z0-9]/);
    return match ? match[0].toUpperCase() : '';
  };
  if (eventType === 'wedding') {
    const first = initial(primary);
    const second = initial(secondary);
    if (first && second) return `${first} & ${second}`;
    return first || second;
  }
  if (eventType === 'birthday') return initial(primary);
  return initial(title) || initial(primary);
}

/** Headline used on orders and share text. Empty cards use the occasion line, never a sample couple. */
export function invitationLabel(invitation: InvitationDoc): string {
  return resolveEventCopy(invitation, 'en').headline.trim().slice(0, 140) || 'Invitation';
}

/** Mirror flexible fields onto groom/bride so older readers still show a name. */
export function withMirroredNames(content: LocalizedContent, patch: Partial<LocalizedContent>): LocalizedContent {
  const next = { ...content, ...patch };
  if (patch.primaryNames !== undefined) next.groomName = patch.primaryNames;
  if (patch.secondaryNames !== undefined) next.brideName = patch.secondaryNames;
  if (patch.rolePrimary !== undefined) next.groomTitle = patch.rolePrimary;
  if (patch.roleSecondary !== undefined) next.brideTitle = patch.roleSecondary;
  if (patch.hostNames !== undefined && !next.groomParents) next.groomParents = patch.hostNames;
  return next;
}
