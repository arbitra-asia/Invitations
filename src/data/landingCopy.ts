/**
 * All landing-page copy, contact links and testimonials live here so a
 * non-developer can edit them without touching components.
 *
 * Burmese (my) strings should be proof-read by a native speaker before launch.
 */

export type LandingLang = 'en' | 'my';

export interface Localized {
  en: string;
  my: string;
}

/** Fill these in. Empty strings are simply not rendered. Email is always shown. */
export const LANDING_CONTACT = {
  email: 'arbitra.co@gmail.com',
  website: 'https://arbitra.asia',
  telegram: '', // e.g. https://t.me/yourhandle
  viber: '', // e.g. viber://chat?number=%2B959xxxxxxxxx
  facebook: '', // e.g. https://m.me/yourpage
};

export interface LandingTestimonial {
  quote: Localized;
  names: Localized;
  detail?: Localized; // e.g. "Wedding · Yangon · Standard"
}

/**
 * Add REAL quotes only. While this array is empty the testimonials block is
 * not rendered at all (no placeholders, no invented praise).
 */
export const LANDING_TESTIMONIALS: LandingTestimonial[] = [];

export interface LandingFaq {
  id: string;
  q: Localized;
  a: Localized;
}

export const LANDING_FAQS: LandingFaq[] = [
  {
    id: 'free-draft-preview',
    q: {
      en: 'Can we design our invitation and show family before paying?',
      my: 'ပေးချေမည့်မတိုင်ခင် ဖိတ်စာကို ဒီဇိုင်းလုပ်ပြီး မိသားစုကို ပြနိုင်ပါသလား။',
    },
    a: {
      en: 'Yes. Drafting, choosing colours, writing your English and Burmese copy and sharing a temporary 7-day family preview link are all free. You only choose a package when you are ready to publish.',
      my: 'ရပါတယ်။ ဖိတ်စာရေးဆွဲခြင်း၊ အရောင်ရွေးခြင်း၊ မြန်မာ/အင်္ဂလိပ် စာသားရေးခြင်းနှင့် ၇ ရက်ကြာ မိသားစုကြည့်ရှုရန် ယာယီလင့်ခ် မျှဝေခြင်းတို့ အားလုံး အခမဲ့ဖြစ်ပါတယ်။ တင်ဆက်ရန်အဆင်သင့်ဖြစ်မှသာ ပက်ကေ့ချ်ရွေးရပါမယ်။',
    },
  },
  {
    id: 'gifting-payments',
    q: {
      en: 'How do KBZPay and Wave gifts work?',
      my: 'KBZPay နှင့် Wave ဖြင့် လက်ဖွဲ့ပေးခြင်းက ဘယ်လိုလဲ။',
    },
    a: {
      en: 'You upload your own wallet QR code or account number to your card. Guests send gifts straight to your wallet. Arbitra never holds your guests’ gifts and takes no commission on them.',
      my: 'သင့်ကိုယ်ပိုင် ပိုက်ဆံအိတ် QR ကုဒ် (သို့) အကောင့်နံပါတ်ကို ဖိတ်စာတွင် တင်ထားပါ။ ဧည့်သည်များက သင့်ပိုက်ဆံအိတ်ထဲသို့ တိုက်ရိုက်ပို့ပါမယ်။ Arbitra က လက်ဖွဲ့ငွေကို မကိုင်တွယ်ပါ၊ ကော်မရှင်လည်း မယူပါ။',
    },
  },
  {
    id: 'post-event-removal',
    q: {
      en: 'How long does the link stay online after the event?',
      my: 'ပွဲပြီးနောက် လင့်ခ်က ဘယ်လောက်ကြာ ဆက်ရှိနေမလဲ။',
    },
    a: {
      en: 'Your invitation stays online for 18 days after your final event date (a 15–20 day retention window). After that, public access ends and the link is removed automatically.',
      my: 'သင့်ဖိတ်စာသည် နောက်ဆုံးပွဲရက်မှ ၁၈ ရက်အထိ အွန်လိုင်းပေါ်တွင် ဆက်ရှိနေပါမယ် (၁၅ ရက်မှ ၂၀ ရက်အတွင်း)။ ထို့နောက် အများပြည်သူ ကြည့်ရှုခွင့် ပိတ်သွားပြီး လင့်ခ်ကို အလိုအလျောက် ဖယ်ရှားပါမယ်။',
    },
  },
  {
    id: 'keepsake-export',
    q: {
      en: 'Can we keep our RSVPs and wishes?',
      my: 'RSVP များနှင့် ဆုမွန်ကောင်းစကားများကို သိမ်းထားနိုင်ပါသလား။',
    },
    a: {
      en: 'Yes. Standard and Premium let you export RSVPs and wishes to CSV, and Premium adds a formatted PDF Keepsake Book. Export anytime before the retention window ends.',
      my: 'ရပါတယ်။ Standard နှင့် Premium တွင် RSVP များနှင့် ဆုမွန်ကောင်းစကားများကို CSV အဖြစ် ထုတ်ယူနိုင်ပြီး Premium တွင် PDF အမှတ်တရစာအုပ်ပါ ရပါတယ်။ သိမ်းဆည်းချိန် မကုန်ခင် အချိန်မရွေး ထုတ်ယူပါ။',
    },
  },
  {
    id: 'reschedule-dates',
    q: {
      en: 'What if our date changes?',
      my: 'ပွဲရက် ပြောင်းသွားရင် ဘာဖြစ်မလဲ။',
    },
    a: {
      en: 'Update the date in Invitation Studio and save. The 18-day removal schedule moves with your new final event date.',
      my: 'Invitation Studio တွင် ရက်စွဲကို ပြင်ပြီး သိမ်းလိုက်ပါ။ ဖယ်ရှားမည့်ရက် (၁၈ ရက်) သည် ပွဲရက်အသစ်နှင့်အတူ အလိုအလျောက် ရွှေ့သွားပါမယ်။',
    },
  },
  {
    id: 'guest-privacy',
    q: {
      en: 'Are our guests’ details private?',
      my: 'ဧည့်သည်များ၏ အချက်အလက်များ လုံခြုံပါသလား။',
    },
    a: {
      en: 'Guest lists and seating are never shown publicly. A personal guest link greets only that household, phone numbers are optional, and RSVP answers are visible only to you.',
      my: 'ဧည့်သည်စာရင်းနှင့် ထိုင်ခုံစာရင်းကို အများသိမြင်အောင် မပြပါ။ ကိုယ်ပိုင်လင့်ခ်က ထိုအိမ်ထောင်စုကိုသာ နှုတ်ဆက်ပြီး ဖုန်းနံပါတ်ပေးရန် မလိုအပ်ပါ။ RSVP အဖြေများကို သင်တစ်ဦးတည်းသာ မြင်ရပါမယ်။',
    },
  },
  {
    id: 'early-deletion',
    q: {
      en: 'Can we delete everything early?',
      my: 'ကြိုတင်ဖျက်ပစ်လို့ ရပါသလား။',
    },
    a: {
      en: 'Yes. Delete your invitation, guest list, RSVPs, wishes and photos permanently from Invitation Studio at any time, or email us for help.',
      my: 'ရပါတယ်။ Invitation Studio ထဲမှ ဖိတ်စာ၊ ဧည့်သည်စာရင်း၊ RSVP၊ ဆုမွန်ကောင်းစကားနှင့် ဓာတ်ပုံများကို အချိန်မရွေး အပြီးဖျက်နိုင်ပါတယ်။ အကူအညီလိုပါက အီးမေးလ်ပို့ပါ။',
    },
  },
];

export interface LandingFeature {
  id: string;
  title: Localized;
  body: Localized;
}

/** Only things that exist on the guest card or in Studio today. */
export const LANDING_FEATURES: LandingFeature[] = [
  {
    id: 'rsvp',
    title: { en: 'Live RSVP', my: 'RSVP ကို တိုက်ရိုက်ရယူခြင်း' },
    body: {
      en: 'Guests answer in one tap. You see attendance and headcount update in your Studio, with no duplicate rows.',
      my: 'ဧည့်သည်များက တစ်ချက်နှိပ်ပြီး ဖြေနိုင်ပါတယ်။ တက်ရောက်မည့်သူနှင့် လူဦးရေကို Studio တွင် တိုက်ရိုက်မြင်ရပါမယ်။',
    },
  },
  {
    id: 'wishes',
    title: { en: 'Wishes you can moderate', my: 'ကြည့်ရှုစစ်ဆေးနိုင်သော ဆုမွန်ကောင်းစကား' },
    body: {
      en: 'Guests leave blessings on the card. Approve them before they appear, or auto-approve if you prefer.',
      my: 'ဧည့်သည်များ ဖိတ်စာပေါ်တွင် ဆုမွန်ကောင်းစကား ချန်ထားနိုင်ပါတယ်။ မပြခင် စစ်ဆေးအတည်ပြုနိုင်သလို အလိုအလျောက်လည်း ပြနိုင်ပါတယ်။',
    },
  },
  {
    id: 'wishing-well',
    title: { en: 'Wishing well: KBZPay & Wave QR', my: 'လက်ဖွဲ့ QR: KBZPay နှင့် Wave' },
    body: {
      en: 'Add your own wallet QR. Gifts go straight to you. Arbitra takes no commission.',
      my: 'သင့်ကိုယ်ပိုင် ပိုက်ဆံအိတ် QR ကို ထည့်ပါ။ လက်ဖွဲ့ငွေက သင့်ထံ တိုက်ရိုက်ရောက်ပြီး Arbitra က ကော်မရှင် မယူပါ။',
    },
  },
  {
    id: 'guest-links',
    title: { en: 'A personal link for every family', my: 'မိသားစုတိုင်းအတွက် ကိုယ်ပိုင်လင့်ခ်' },
    body: {
      en: 'Greet each household by name, set seat limits and let guests find their table. (Standard and Premium)',
      my: 'အိမ်ထောင်စုတစ်စုချင်းကို အမည်ဖြင့် နှုတ်ဆက်ပြီး ထိုင်ခုံအရေအတွက်ကန့်သတ်ကာ စားပွဲနံပါတ် ရှာနိုင်စေပါတယ်။ (Standard နှင့် Premium)',
    },
  },
  {
    id: 'story',
    title: { en: 'Photos, story and music', my: 'ဓာတ်ပုံ၊ ဇာတ်လမ်းနှင့် ဂီတ' },
    body: {
      en: 'Tell your story with a photo gallery and background music, with a countdown to the day.',
      my: 'ဓာတ်ပုံပြခန်းနှင့် နောက်ခံဂီတဖြင့် သင်တို့ဇာတ်လမ်းကို ပြောပြပြီး ပွဲနေ့အထိ အချိန်ရေတွက်ပါ။',
    },
  },
  {
    id: 'venue',
    title: { en: 'Map and calendar', my: 'မြေပုံနှင့် ပြက္ခဒိန်' },
    body: {
      en: 'An embedded venue map with directions, and an add-to-calendar button for every schedule item.',
      my: 'လမ်းညွှန်ပါသော ပွဲကျင်းပရာနေရာ မြေပုံနှင့် အစီအစဉ်တစ်ခုချင်းအတွက် ပြက္ခဒိန်ထဲထည့်ရန် ခလုတ်။',
    },
  },
  {
    id: 'bilingual',
    title: { en: 'Burmese and English, properly set', my: 'မြန်မာ/အင်္ဂလိပ် စာလုံး ကျစ်လစ်စွာ' },
    body: {
      en: 'Guests switch language with one tap. Myanmar Unicode is rendered with correct spacing, and we warn you if pasted text is Zawgyi.',
      my: 'ဧည့်သည်များ ဘာသာစကားကို တစ်ချက်နှိပ်ပြောင်းနိုင်ပါတယ်။ မြန်မာယူနီကုဒ်ကို မှန်ကန်စွာ ပြသပြီး Zawgyi စာသား ကူးထည့်ပါက သတိပေးပါတယ်။',
    },
  },
];

export const LANDING_TEXT = {
  nav: {
    designs: { en: 'Editions', my: 'ဒီဇိုင်းများ' },
    how: { en: 'How it works', my: 'အသုံးပြုပုံ' },
    features: { en: 'Features', my: 'အင်္ဂါရပ်များ' },
    pricing: { en: 'Pricing', my: 'ဈေးနှုန်း' },
    faq: { en: 'Questions', my: 'မေးခွန်းများ' },
    signIn: { en: 'Sign in', my: 'ဝင်ရန်' },
    verify: { en: 'Verify / Sign in', my: 'အတည်ပြု / ဝင်ရန်' },
    signOut: { en: 'Sign out', my: 'ထွက်ရန်' },
    menu: { en: 'Menu', my: 'မီနူး' },
    close: { en: 'Close', my: 'ပိတ်ရန်' },
  },
  cta: {
    create: { en: 'Start your free draft', my: 'အခမဲ့ ရေးဆွဲစတင်ရန်' },
    studio: { en: 'Open Studio', my: 'Studio ဖွင့်ရန်' },
    admin: { en: 'Admin Console', my: 'Admin Console' },
    demo: { en: 'See a live demo', my: 'တိုက်ရိုက် ဒီမိုကြည့်ရန်' },
    openDemo: { en: 'Open live demo', my: 'ဒီမိုဖွင့်ကြည့်ရန်' },
  },
  hero: {
    eyebrow: { en: 'Digital invitations · Made in Yangon', my: 'ဒစ်ဂျစ်တယ်ဖိတ်စာ · ရန်ကုန်တွင် ပြုလုပ်သည်' },
    title: { en: 'Seal it once. Send one link.', my: 'တစ်ကြိမ်ပြင်ပါ။ လင့်ခ်တစ်ခုတည်းနဲ့ ဖိတ်ပါ။' },
    sub: {
      en: 'Burmese and English wedding invitations with live RSVPs, a wishing well for your KBZPay and Wave QR, and a personal link for every family.',
      my: 'မြန်မာ/အင်္ဂလိပ် မင်္ဂလာဖိတ်စာ။ RSVP ကို တိုက်ရိုက်ရယူနိုင်ပြီး KBZPay၊ Wave QR ဖြင့် လက်ဖွဲ့လှူနိုင်ကာ မိသားစုတစ်စုချင်းအတွက် ကိုယ်ပိုင်လင့်ခ် ပေးပို့နိုင်ပါတယ်။',
    },
    trust: [
      { en: 'Free to draft and preview', my: 'ရေးဆွဲခြင်း၊ ကြိုကြည့်ခြင်း အခမဲ့' },
      { en: 'Pay only when you publish', my: 'တင်ဆက်မှသာ ပေးချေရန်' },
      { en: 'Gifts go straight to your wallet', my: 'လက်ဖွဲ့ငွေ သင့်ပိုက်ဆံအိတ်ထဲ တိုက်ရိုက်' },
    ],
    sample: { en: 'Sample invitation', my: 'နမူနာ ဖိတ်စာ' },
    tapHint: { en: 'Tap the phone to open the full demo', my: 'ဖုန်းကိုနှိပ်ပြီး ဒီမိုအပြည့်ကြည့်ပါ' },
  },
  steps: {
    eyebrow: { en: 'How it works', my: 'အသုံးပြုပုံ' },
    title: { en: 'From draft to guests’ phones in an evening.', my: 'ညနေတစ်ခုအတွင်း ဧည့်သည်များ၏ ဖုန်းထဲသို့။' },
    items: [
      {
        title: { en: 'Choose an edition', my: 'ဒီဇိုင်းတစ်ခု ရွေးပါ' },
        body: {
          en: 'Open any live demo, pick the one that feels like you, and start a free draft.',
          my: 'ဒီမိုများကို ဖွင့်ကြည့်ပြီး သင်နှင့်ကိုက်ညီသည့်ဒီဇိုင်းကို ရွေး၍ အခမဲ့ စတင်ပါ။',
        },
      },
      {
        title: { en: 'Make it yours', my: 'သင့်ဖိတ်စာအဖြစ် ပြင်ဆင်ပါ' },
        body: {
          en: 'Write in Burmese and English, add photos, the venue and your wallet QR. Show family a 7-day preview.',
          my: 'မြန်မာ/အင်္ဂလိပ်ဖြင့် ရေးပါ၊ ဓာတ်ပုံ၊ နေရာနှင့် ပိုက်ဆံအိတ် QR ထည့်ပါ။ ၇ ရက် ကြိုကြည့်လင့်ခ်ကို မိသားစုထံ ပြပါ။',
        },
      },
      {
        title: { en: 'Share one link', my: 'လင့်ခ်တစ်ခုတည်း ပေးပို့ပါ' },
        body: {
          en: 'Send it on Viber or Messenger. Guests open the seal, RSVP and send wishes. You watch it all in Studio.',
          my: 'Viber သို့မဟုတ် Messenger ဖြင့် ပို့ပါ။ ဧည့်သည်များ ဖွင့်ကြည့်၊ RSVP ပေး၊ ဆုမွန်ကောင်းစကား ချန်ခဲ့ကြပြီး Studio တွင် အားလုံးကြည့်နိုင်ပါတယ်။',
        },
      },
    ],
  },
  gallery: {
    eyebrow: { en: 'Editions', my: 'ဒီဇိုင်းများ' },
    title: { en: 'Each one opens differently.', my: 'တစ်ခုချင်းစီ ဖွင့်ပုံ မတူပါ။' },
    sub: {
      en: 'Wax seal, silk veil, gate fold. Tap any card to open its live demo, exactly as your guests will see it.',
      my: 'ဖယောင်းတံဆိပ်၊ ပိုးခန်းစီး၊ တံခါးဖွင့်။ ကတ်တစ်ခုကို နှိပ်ပြီး ဧည့်သည်မြင်ရမည့်အတိုင်း ဒီမိုကို ဖွင့်ကြည့်ပါ။',
    },
    events: {
      wedding: { en: 'Wedding', my: 'မင်္ဂလာ' },
      birthday: { en: 'Birthday', my: 'မွေးနေ့' },
      party: { en: 'Party', my: 'ပါတီ' },
      corporate: { en: 'Corporate', my: 'ကုမ္ပဏီ' },
    },
    tier: {
      basic: { en: 'All plans', my: 'ပက်ကေ့ချ်အားလုံး' },
      standard: { en: 'Standard +', my: 'Standard နှင့်အထက်' },
      premium: { en: 'Premium', my: 'Premium' },
    },
  },
  features: {
    eyebrow: { en: 'Features', my: 'အင်္ဂါရပ်များ' },
    title: { en: 'Built for how Myanmar celebrates.', my: 'မြန်မာ့ပွဲတော်ဓလေ့နှင့် ကိုက်ညီအောင် ပြုလုပ်ထားသည်။' },
  },
  pricing: {
    eyebrow: { en: 'Pricing', my: 'ဈေးနှုန်း' },
    title: { en: 'One price per celebration.', my: 'ပွဲတစ်ခုအတွက် ဈေးတစ်ခု။' },
    sub: {
      en: 'Draft and preview free. Pay only when you publish.',
      my: 'ရေးဆွဲခြင်းနှင့် ကြိုကြည့်ခြင်း အခမဲ့။ တင်ဆက်မှသာ ပေးချေပါ။',
    },
    recommended: { en: 'Recommended', my: 'အကြံပြု' },
    start: { en: 'Start free draft', my: 'အခမဲ့ စတင်ရန်' },
    rows: {
      designs: { en: 'Editions', my: 'ဒီဇိုင်းများ' },
      photos: { en: 'Photos', my: 'ဓာတ်ပုံ' },
      events: { en: 'Events per invitation', my: 'ပွဲအရေအတွက်' },
      rsvp: { en: 'Live RSVP + KBZPay / Wave QR', my: 'RSVP + KBZPay / Wave QR' },
      well: { en: 'Wishing well + music', my: 'ဆုမွန်ကောင်းစကား + ဂီတ' },
      links: { en: 'Personal guest links', my: 'ဧည့်သည်ကိုယ်ပိုင်လင့်ခ်' },
      seating: { en: 'Seating lookup', my: 'ထိုင်ခုံရှာဖွေရန်' },
      csv: { en: 'CSV export', my: 'CSV ထုတ်ယူရန်' },
      pdf: { en: 'PDF Keepsake Book', my: 'PDF အမှတ်တရစာအုပ်' },
    },
    yes: { en: 'Included', my: 'ပါဝင်သည်' },
    no: { en: 'Not included', my: 'မပါဝင်ပါ' },
  },
  testimonials: {
    eyebrow: { en: 'Kind words', my: 'ကျေးဇူးတင်စကားများ' },
    title: { en: 'From couples who sent theirs.', my: 'ဖိတ်စာပို့ခဲ့ကြသော စုံတွဲများထံမှ။' },
  },
  faq: {
    eyebrow: { en: 'Questions', my: 'မေးခွန်းများ' },
    title: { en: 'Before you begin.', my: 'မစတင်မီ သိထားသင့်သည်များ။' },
  },
  final: {
    title: { en: 'Start with a free draft.', my: 'အခမဲ့ ရေးဆွဲခြင်းဖြင့် စတင်ပါ။' },
    sub: {
      en: 'Choose an edition, write it in Burmese and English, and show your family before you pay.',
      my: 'ဒီဇိုင်းတစ်ခုရွေးပါ၊ မြန်မာ/အင်္ဂလိပ်ဖြင့် ရေးပါ၊ ပေးချေမည့်မတိုင်ခင် မိသားစုကို ပြပါ။',
    },
    talk: { en: 'Questions? Talk to us', my: 'မေးစရာရှိပါက ဆက်သွယ်ပါ' },
  },
  footer: {
    tagline: { en: 'Yangon, Myanmar · Digital stationery studio', my: 'ရန်ကုန်၊ မြန်မာ · ဒစ်ဂျစ်တယ် စာရွက်စာတမ်း စတူဒီယို' },
    terms: { en: 'Terms & Conditions', my: 'စည်းမျဉ်းစည်းကမ်းများ' },
    privacy: { en: 'Privacy Policy', my: 'ကိုယ်ရေးအချက်အလက်မူဝါဒ' },
    cookies: { en: 'Cookies', my: 'ကွတ်ကီး' },
    legal: { en: 'Acceptable Use', my: 'သင့်လျော်သောအသုံးပြုမှု' },
    cookiePrefs: { en: 'Cookie Preferences', my: 'ကွတ်ကီး ရွေးချယ်မှု' },
    retention: {
      en: 'Links stay live for 18 days (15–20) after each event ends.',
      my: 'ပွဲပြီးနောက် လင့်ခ်များသည် ၁၈ ရက် (၁၅–၂၀ ရက်) ဆက်လက်ရှိနေပါမယ်။',
    },
  },
} as const;

export function pick(value: Localized, lang: LandingLang): string {
  return value[lang];
}
