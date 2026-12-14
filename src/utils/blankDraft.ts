import type { InvitationDoc, LocalizedContent } from '../types/invitation';
import { DEFAULT_VISIBLE_SECTIONS } from './plans';

function emptyCopy(language: 'en' | 'my'): LocalizedContent {
  const my = language === 'my';
  return {
    heroGreeting: my ? 'နှစ်ဖက်မိဘများ၏ ဂုဏ်ကျေးဇူးနှင့်' : 'With the blessings of our families',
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
    storyTitle: my ? 'ကျွန်ုပ်တို့၏ ဇာတ်လမ်း' : 'Our story',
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
  const soon = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  soon.setHours(9, 0, 0, 0);
  return {
    id: 'local-draft',
    slug: '',
    ownerUid: '',
    status: 'draft',
    plan: 'basic',
    billingState: 'paywall_gap',
    verifiedBadge: false,
    needsReview: false,
    expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    designId: 'shwe-maroon',
    paletteId: 'silk-pearl-champagne',
    customAccentColor: '',
    autoApproveWishes: false,
    thankYouMode: false,
    visibleSections: { ...DEFAULT_VISIBLE_SECTIONS },
    content: { en: emptyCopy('en'), my: emptyCopy('my') },
    events: [
      {
        id: 'ev-1',
        titleEn: 'Ceremony',
        titleMy: 'အခမ်းအနား',
        dateTimeIso: soon.toISOString(),
        timeLabelEn: '9:00 AM',
        timeLabelMy: 'နံနက် ၉:၀၀',
        venueEn: '',
        venueMy: '',
        addressEn: '',
        addressMy: '',
        googleMapsUrl: '',
        targetGroups: ['all'],
      },
    ],
    giftAccounts: [],
    musicConfig: { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
    videoConfig: { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
    rsvpConfig: {
      deadlineIso: new Date(soon.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      askMeal: false,
      askNotes: true,
      maxPartySize: 4,
    },
    eventType: 'wedding',
    customDomain: '',
    guestAlbum: false,
  };
}

/** Keep the live card composed when the couple has not typed names yet. */
export function withPreviewFallbacks(invitation: InvitationDoc): InvitationDoc {
  const en = invitation.content.en;
  const my = invitation.content.my;
  return {
    ...invitation,
    content: {
      en: {
        ...en,
        groomName: en.groomName.trim() || 'Aung',
        brideName: en.brideName.trim() || 'May',
        weddingDateLabel: en.weddingDateLabel.trim() || 'Save the date',
      },
      my: {
        ...my,
        groomName: my.groomName.trim() || 'အောင်',
        brideName: my.brideName.trim() || 'မေ',
        weddingDateLabel: my.weddingDateLabel.trim() || en.weddingDateLabel.trim() || 'နေ့ရက်',
      },
    },
    events: invitation.events.map((event, index) =>
      index === 0
        ? {
            ...event,
            venueEn: event.venueEn.trim() || 'Yangon',
            venueMy: event.venueMy.trim() || 'ရန်ကုန်',
          }
        : event
    ),
  };
}
