import { DesignTemplate, EventType, InvitationDoc } from '../types/invitation';
import { defaultSectionsFor, emptyLocalized } from '../utils/eventCopy';

const futureIso = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const sharedRsvp = {
  deadlineIso: futureIso(60),
  askMeal: true,
  askNotes: true,
  maxPartySize: 4,
};

export const BIRTHDAY_SAMPLE: InvitationDoc = {
  id: 'sample-birthday-thiri',
  slug: 'birthday-thiri',
  ownerUid: '',
  status: 'active',
  plan: 'standard',
  expiresAt: futureIso(120),
  designId: 'ivory-rosegold',
  paletteId: 'dusk-rose-silk',
  customAccentColor: '',
  autoApproveWishes: true,
  thankYouMode: false,
  eventType: 'birthday',
  visibleSections: defaultSectionsFor('birthday'),
  content: {
    en: emptyLocalized({
      heroGreeting: 'Join us for an evening of music, cake, and old friends',
      primaryNames: 'Thiri Lin',
      groomName: 'Thiri Lin',
      rolePrimary: 'Turning thirty',
      groomTitle: 'Turning thirty',
      hostNames: 'Hosted by the Lin family',
      groomParents: 'Hosted by the Lin family',
      eventTitle: "Thiri's 30th Birthday",
      monogramLetters: '30',
      weddingDateLabel: 'Saturday, 14 March 2026',
      lunarDateLabel: '',
      storyTitle: 'Thirty Years, One Favourite Song',
      storyText:
        'From piano lessons in Kamayut to late suppers with the same five friends, Thiri still measures a good year by who is in the room. This birthday is a thank-you to that room.',
      dressCodeTitle: 'Garden Cocktail',
      dressCodeText: 'Soft colour, comfortable shoes, and something that survives a dance floor.',
      travelText: 'Street parking is limited after 6 PM. The Kandawgyi gatehouse can call a taxi back to downtown.',
      faqItems: [
        {
          id: 'bday-faq-1',
          question: 'Is this a surprise?',
          answer: 'No. Thiri knows, and she has already claimed the first slice of cake.',
        },
      ],
      liveStreamLabel: '',
      liveStreamUrl: '',
      giftNote: 'Your company is the gift. If you would like to contribute to the string quartet fund, details are below.',
      thankYouMessage: 'Thank you for making the room feel full.',
    }),
    my: emptyLocalized({
      heroGreeting: 'ဂီတ၊ ကိတ်မုန့်နှင့် မိတ်ဆွေဟောင်းများနှင့်အတူ ကျင်းပပါ',
      primaryNames: 'သီရိလင်း',
      groomName: 'သီရိလင်း',
      rolePrimary: 'အသက် ၃၀ ပြည့်',
      groomTitle: 'အသက် ၃၀ ပြည့်',
      hostNames: 'လင်းမိသားစုမှ ဖိတ်ကြားပါသည်',
      groomParents: 'လင်းမိသားစုမှ ဖိတ်ကြားပါသည်',
      eventTitle: 'သီရိ၏ အသက် ၃၀ ပြည့် မွေးနေ့',
      monogramLetters: '30',
      weddingDateLabel: '၂၀၂၆ ခုနှစ်၊ မတ်လ ၁၄ ရက် (စနေနေ့)',
      storyTitle: 'နှစ်သုံးဆယ်၊ သီချင်းတစ်ပုဒ်',
      storyText:
        'ကမာရွတ်က စန္ဒရားသင်ခန်းစာများမှ မိတ်ဆွေငါးယောက်နှင့် ညစာဝိုင်းများအထိ၊ သီရိက တစ်နှစ်တာကို အခန်းထဲက လူများဖြင့် တိုင်းတာလေ့ရှိပါသည်။',
      dressCodeTitle: 'ညနေပိုင်း ဝတ်စုံ',
      dressCodeText: 'နူးညံ့သော အရောင်နှင့် ကကြိုးအဆင်ပြေသော ဖိနပ်။',
      travelText: 'ည ၆ နာရီနောက်ပိုင်း ကားရပ်ရန် နေရာနည်းပါသည်။ ကန်တော်ကြီးဂိတ်မှ တက္ကစီခေါ်နိုင်ပါသည်။',
      faqItems: [
        {
          id: 'bday-faq-1',
          question: 'အံ့အားသင့်ပွဲလား။',
          answer: 'မဟုတ်ပါ။ သီရိသိပြီး ကိတ်မုန့်ပထမပိုင်းကို ကြိုတင်ရွေးထားပြီးပါပြီ။',
        },
      ],
      giftNote: 'လူကြီးမင်း လာရောက်ခြင်းသည်ပင် လက်ဆောင်ဖြစ်ပါသည်။',
      thankYouMessage: 'အခန်းကို ပြည့်စုံအောင် လာရောက်ပေးသည့်အတွက် ကျေးဇူးတင်ပါသည်။',
    }),
  },
  events: [
    {
      id: 'bday-ev-1',
      titleEn: 'Garden cocktails and cake',
      titleMy: 'ဥယျာဉ်ကော့တေးနှင့် ကိတ်မုန့်',
      dateTimeIso: '2026-03-14T18:00:00+06:30',
      timeLabelEn: '6:00 PM – 10:00 PM',
      timeLabelMy: 'ညနေ ၆:၀၀ မှ ၁၀:၀၀',
      venueEn: 'Kandawgyi Palace Garden',
      venueMy: 'ကန်တော်ကြီး နန်းတော်ဥယျာဉ်',
      addressEn: 'Kan Yeik Tha Road, Yangon',
      addressMy: 'ကန်ရိပ်သာလမ်း၊ ရန်ကုန်',
      googleMapsUrl: 'https://maps.google.com/?q=Kandawgyi+Palace+Hotel+Yangon',
      targetGroups: ['all'],
    },
  ],
  giftAccounts: [],
  musicConfig: { mode: 'chime', title: 'Soft piano', audioUrl: '' },
  rsvpConfig: sharedRsvp,
};

export const PARTY_SAMPLE: InvitationDoc = {
  id: 'sample-party-inya',
  slug: 'party-inya',
  ownerUid: '',
  status: 'active',
  plan: 'premium',
  expiresAt: futureIso(90),
  designId: 'noir-deco',
  paletteId: 'obsidian-velvet-gold',
  customAccentColor: '',
  autoApproveWishes: true,
  thankYouMode: false,
  eventType: 'party',
  visibleSections: defaultSectionsFor('party'),
  content: {
    en: emptyLocalized({
      heroGreeting: 'A long table, a short speech, and the lake after dark',
      primaryNames: 'Min Khant',
      groomName: 'Min Khant',
      secondaryNames: 'Su Htet',
      brideName: 'Su Htet',
      hostNames: 'Min Khant & Su Htet',
      groomParents: 'Min Khant & Su Htet',
      eventTitle: 'Inya Rooftop Gathering',
      monogramLetters: 'M',
      weddingDateLabel: 'Friday, 8 May 2026',
      storyTitle: 'Why the roof',
      storyText:
        'We promised one party that was not a wedding and not a product launch. Just people we like, a playlist that is too long, and the lake when the heat finally drops.',
      dressCodeTitle: 'Rooftop after dark',
      dressCodeText: 'Linen, black, or whatever still looks decent in a breeze. Jackets optional.',
      travelText: 'The lift to the roof closes at midnight. Rideshares can wait on University Avenue.',
      faqItems: [
        {
          id: 'party-faq-1',
          question: 'Can I bring someone?',
          answer: 'Yes — one guest. Add their name in the RSVP note so the table is long enough.',
        },
      ],
      giftNote: 'No gifts. If you insist, bring a song request.',
      thankYouMessage: 'Thank you for coming up to the roof.',
    }),
    my: emptyLocalized({
      heroGreeting: 'စားပွဲရှည်၊ စကားတိုနှင့် ညဖက်ကန်ရေပြင်',
      primaryNames: 'မင်းခန့်',
      groomName: 'မင်းခန့်',
      secondaryNames: 'စုထက်',
      brideName: 'စုထက်',
      hostNames: 'မင်းခန့် နှင့် စုထက်',
      groomParents: 'မင်းခန့် နှင့် စုထက်',
      eventTitle: 'အင်းလျားခေါင်မိုး တွေ့ဆုံပွဲ',
      monogramLetters: 'M',
      weddingDateLabel: '၂၀၂၆ ခုနှစ်၊ မေလ ၈ ရက် (သောကြာနေ့)',
      storyTitle: 'ခေါင်မိုးကို ရွေးရသည့်အကြောင်း',
      storyText:
        'မင်္ဂလာပွဲလည်းမဟုတ်၊ ထုတ်ကုန်မိတ်ဆက်ပွဲလည်းမဟုတ်သော ပါတီတစ်ခု ကတိပြုခဲ့ကြသည်။ နှစ်သက်သူများ၊ ရှည်လျားသော သီချင်းစာရင်းနှင့် အပူပြေသော ကန်ရေပြင်သာ။',
      dressCodeTitle: 'ညခေါင်မိုးဝတ်စုံ',
      dressCodeText: 'လင်နင်၊ အနက်၊ သို့မဟုတ် လေပြေထဲတွင် သင့်တော်သော ဝတ်စုံ။',
      travelText: 'ခေါင်မိုးဓာတ်လှေကားသည် ညသန်းခေါင်တွင် ပိတ်ပါသည်။ University Avenue တွင် ကားစောင့်နိုင်ပါသည်။',
      faqItems: [
        {
          id: 'party-faq-1',
          question: 'တစ်ယောက်ခေါ်လာနိုင်ပါသလား။',
          answer: 'နိုင်ပါသည်။ RSVP မှတ်ချက်တွင် အမည်ထည့်ပေးပါ။',
        },
      ],
      giftNote: 'လက်ဆောင်မလိုပါ။ သီချင်းတောင်းဆိုချက် ယူလာလျှင် ဝမ်းသာပါသည်။',
      thankYouMessage: 'ခေါင်မိုးပေါ် တက်လာသည့်အတွက် ကျေးဇူးတင်ပါသည်။',
    }),
  },
  events: [
    {
      id: 'party-ev-1',
      titleEn: 'Rooftop supper',
      titleMy: 'ခေါင်မိုးညစာ',
      dateTimeIso: '2026-05-08T19:00:00+06:30',
      timeLabelEn: '7:00 PM onwards',
      timeLabelMy: 'ညနေ ၇:၀၀ မှ',
      venueEn: 'Inya Lake rooftop',
      venueMy: 'အင်းလျားကန် ခေါင်မိုး',
      addressEn: '37 Kaba Aye Pagoda Road, Yangon',
      addressMy: 'ကမ္ဘာအေးဘုရားလမ်း၊ ရန်ကုန်',
      googleMapsUrl: 'https://maps.google.com/?q=Inya+Lake+Yangon',
      targetGroups: ['all', 'friends'],
    },
  ],
  giftAccounts: [],
  musicConfig: { mode: 'chime', title: 'Night playlist', audioUrl: '' },
  rsvpConfig: { ...sharedRsvp, maxPartySize: 2 },
};

export const SAMPLE_EVENT_INVITATIONS: Record<'birthday' | 'party', InvitationDoc> = {
  birthday: BIRTHDAY_SAMPLE,
  party: PARTY_SAMPLE,
};

export function sampleInvitationFor(eventType: EventType): InvitationDoc {
  if (eventType === 'birthday') return structuredClone(BIRTHDAY_SAMPLE);
  if (eventType === 'party') return structuredClone(PARTY_SAMPLE);
  if (eventType === 'corporate') {
    const base = structuredClone(BIRTHDAY_SAMPLE);
    return {
      ...base,
      id: 'sample-corporate',
      slug: 'corporate-horizon',
      eventType: 'corporate',
      designId: 'midnight-silver',
      visibleSections: defaultSectionsFor('corporate'),
      content: {
        en: emptyLocalized({
          ...base.content.en,
          heroGreeting: 'A short programme and a long conversation',
          eventTitle: 'Horizon Studio Annual Evening',
          primaryNames: 'Horizon Studio',
          groomName: 'Horizon Studio',
          hostNames: 'Horizon Studio, Yangon',
          groomParents: 'Horizon Studio, Yangon',
          monogramLetters: 'H',
          storyTitle: 'The year in one room',
          storyText: 'Clients, collaborators, and the people who shipped the work. No slides after the first ten minutes.',
          weddingDateLabel: 'Thursday, 18 June 2026',
        }),
        my: emptyLocalized({
          ...base.content.my,
          heroGreeting: 'အစီအစဉ်တိုနှင့် စကားဝိုင်းရှည်',
          eventTitle: 'Horizon Studio နှစ်ပတ်လည်ည',
          primaryNames: 'Horizon Studio',
          groomName: 'Horizon Studio',
          hostNames: 'Horizon Studio၊ ရန်ကုန်',
          groomParents: 'Horizon Studio၊ ရန်ကုန်',
          monogramLetters: 'H',
          storyTitle: 'တစ်နှစ်တာကို အခန်းတစ်ခန်းထဲတွင်',
          storyText: 'ဖောက်သည်များ၊ ပူးပေါင်းသူများနှင့် အလုပ်ပြီးမြောက်အောင် လုပ်ခဲ့သူများ။ ပထမဆယ်မိနစ်နောက်ပိုင်း ဆလိုက်မရှိပါ။',
          weddingDateLabel: '၂၀၂၆ ခုနှစ်၊ ဇွန်လ ၁၈ ရက်',
        }),
      },
    };
  }
  if (eventType === 'general') {
    const base = structuredClone(PARTY_SAMPLE);
    return {
      ...base,
      id: 'sample-general',
      slug: 'general-gathering',
      eventType: 'general',
      designId: 'emerald-champagne',
      visibleSections: defaultSectionsFor('general'),
      content: {
        en: emptyLocalized({
          ...base.content.en,
          eventTitle: 'Sunday Gathering',
          heroGreeting: 'A simple invitation',
          storyTitle: 'Why we are meeting',
          weddingDateLabel: 'Sunday, 21 June 2026',
        }),
        my: emptyLocalized({
          ...base.content.my,
          eventTitle: 'တနင်္ဂနွေ တွေ့ဆုံပွဲ',
          heroGreeting: 'ရိုးရှင်းသော ဖိတ်ကြားလွှာ',
          storyTitle: 'တွေ့ဆုံရသည့်အကြောင်း',
          weddingDateLabel: '၂၀၂၆ ခုနှစ်၊ ဇွန်လ ၂၁ ရက်',
        }),
      },
    };
  }
  return structuredClone(BIRTHDAY_SAMPLE);
}

/** Preview card that wears the design currently open in the builder. */
export function previewInvitationForDesign(eventType: EventType, design: DesignTemplate): InvitationDoc {
  const sample = eventType === 'wedding' ? null : sampleInvitationFor(eventType);
  if (!sample) {
    const birthday = sampleInvitationFor('birthday');
    return {
      ...birthday,
      eventType: 'wedding',
      designId: design.id,
      paletteId: `${design.id}-primary`,
      visibleSections: defaultSectionsFor('wedding'),
      content: {
        en: emptyLocalized({
          heroGreeting: 'With the blessings of our families',
          groomName: 'Aung Kyaw',
          brideName: 'May Thu',
          primaryNames: 'Aung Kyaw',
          secondaryNames: 'May Thu',
          groomTitle: 'Engineer',
          brideTitle: 'Physician',
          groomParents: 'Son of U Kyaw Min & Daw Aye',
          brideParents: 'Daughter of U Tin Maung & Daw Khin',
          monogramLetters: 'A & M',
          weddingDateLabel: 'Sunday, 20 December 2026',
          lunarDateLabel: '11th Waxing of Nadaw, 1388 ME',
          storyTitle: 'Our Journey Together',
          storyText: 'A quiet promise that grew into a room full of family.',
          dressCodeTitle: 'Formal attire',
          dressCodeText: 'Silk, ivory, and evening colour.',
          travelText: 'Valet at the ballroom entrance.',
          giftNote: 'Your presence is the gift.',
          thankYouMessage: 'Thank you for celebrating with us.',
        }),
        my: emptyLocalized({
          heroGreeting: 'မိသားစုများ၏ ကောင်းချီးဖြင့်',
          groomName: 'အောင်ကျော်',
          brideName: 'မေသူ',
          primaryNames: 'အောင်ကျော်',
          secondaryNames: 'မေသူ',
          monogramLetters: 'A & M',
          weddingDateLabel: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၂၀ ရက်',
          lunarDateLabel: 'နတ်တော်လဆန်း ၁၁ ရက်',
          storyTitle: 'ကျွန်ုပ်တို့၏ ခရီး',
          storyText: 'တိတ်ဆိတ်သော ကတိတစ်ခုမှ မိသားစုအခန်းသို့။',
          dressCodeTitle: 'ပွဲတက်ဝတ်စုံ',
          dressCodeText: 'ပိုးထည်နှင့် ညနေအရောင်။',
          travelText: 'ခန်းမဝင်ပေါက်တွင် ကားရပ်ရန် စီစဉ်ထားပါသည်။',
          giftNote: 'ကြွရောက်ခြင်းသည် လက်ဆောင်ဖြစ်ပါသည်။',
          thankYouMessage: 'ကျေးဇူးတင်ပါသည်။',
        }),
      },
    };
  }
  return {
    ...sample,
    designId: design.id,
    paletteId: `${design.id}-primary`,
    customAccentColor: design.accent,
  };
}
