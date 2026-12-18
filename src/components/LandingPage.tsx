import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CalendarDays, Check, ChevronDown, Clock3, Heart, MapPin, Music2, QrCode, Camera, MessageCircleHeart, ShieldCheck, Sparkles, Users, WalletCards } from 'lucide-react';
import { User } from 'firebase/auth';
import { DESIGN_CATALOG, PLAN_DEFINITIONS, formatMmk } from '../utils/plans';
import { CELEBRATION_SHOWCASE_PHOTOS, getEditionShowcasePhoto } from '../data/weddingStockImages';
import { ensureThemeFonts } from '../utils/themeFonts';
import { openCookiePreferencesDialog } from './legal/CookieConsentBanner';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

type Locale = 'en' | 'my';

const copy = {
  en: {
    nav: ['How it works', 'Designs', 'Features', 'Pricing', 'FAQ'],
    eyebrow: 'A little more meaning in every invitation',
    title: 'Your day, beautifully',
    titleAccent: 'invited.',
    intro: 'Thoughtful digital invitations for Myanmar celebrations. Made personal in Burmese and English, with every important detail in one lovely place.',
    cta: 'Create your invitation',
    trust: 'Free to design · Preview with family · Pay when you publish',
    howEyebrow: 'A simple, thoughtful process',
    howTitle: 'From your story to their inbox.',
    how: [
      ['Choose your design', 'Find a style that feels like you, then make it yours with your names, colours, photos and words.'],
      ['Make it personal', 'Add your schedule, guest list, RSVP, gift details and everything your guests need to know.'],
      ['Share the joy', 'Preview with family, publish when ready, then share one beautiful link with your guests.'],
    ],
    galleryEyebrow: 'The design collection',
    galleryTitle: 'A first impression worth keeping.',
    galleryIntro: 'Explore a few signature looks. Every invitation opens as a real, interactive guest experience.',
    openDemo: 'Explore live invitation',
    featureEyebrow: 'Made for real celebrations in Myanmar',
    featureTitle: 'All the thoughtful details, together.',
    featureIntro: 'A beautiful invitation should do more than announce a date. It should make hosting feel easier.',
    pricingEyebrow: 'Simple, one-time pricing',
    pricingTitle: 'Choose the experience that feels right.',
    pricingIntro: 'Design and preview for free. Choose a package only when you are ready to publish.',
    standard: 'Standard',
    premium: 'Premium',
    choose: 'Start your free draft',
    popular: 'A lovely place to begin',
    compare: 'At a glance',
    testimonialsEyebrow: 'Kind words, coming soon',
    testimonialsTitle: 'Your celebration could be our next favourite story.',
    testimonialsBody: 'We are collecting feedback from our first couples. We will share genuine experiences here—with permission, never invented reviews.',
    faqEyebrow: 'A few helpful answers',
    faqTitle: 'Good to know before you begin.',
    finalTitle: 'Let’s make your invitation feel like you.',
    finalBody: 'Start with a free draft. Take your time, share a preview with family, and publish only when everything feels right.',
    contact: 'Talk to our team',
    footerNote: 'Made with care in Yangon, Myanmar.',
  },
  my: {
    nav: ['လုပ်ဆောင်ပုံ', 'ဒီဇိုင်းများ', 'လုပ်ဆောင်ချက်များ', 'ဈေးနှုန်း', 'မေးလေ့ရှိသောမေးခွန်းများ'],
    eyebrow: 'ဖိတ်စာတိုင်းမှာ အဓိပ္ပာယ်လေးတွေ ပိုပါစေ',
    title: 'သင့်ရဲ့နေ့ထူးနေ့မြတ်ကို',
    titleAccent: 'လှပစွာ ဖိတ်ခေါ်လိုက်ပါ။',
    intro: 'မြန်မာနိုင်ငံရှိ မင်္ဂလာပွဲနှင့် အခမ်းအနားများအတွက် ကိုယ်ပိုင်စတိုင်ဖြင့် ဖန်တီးနိုင်သော ဒစ်ဂျစ်တယ်ဖိတ်စာများ။ မြန်မာ၊ အင်္ဂလိပ် နှစ်ဘာသာဖြင့် အသုံးပြုနိုင်ပါသည်။',
    cta: 'ဖိတ်စာ စတင်ဖန်တီးရန်',
    trust: 'အခမဲ့ ဒီဇိုင်းဖန်တီးနိုင်သည် · မိသားစုနှင့် ကြိုတင်ကြည့်နိုင်သည် · ထုတ်ဝေချိန်မှသာ ငွေပေးချေရန်',
    howEyebrow: 'ရိုးရှင်းလွယ်ကူသော အဆင့်များ',
    howTitle: 'သင့်အကြောင်းအရာမှ ဧည့်သည်များထံသို့။',
    how: [
      ['ဒီဇိုင်းရွေးချယ်ပါ', 'သင့်စိတ်ကြိုက် ဒီဇိုင်းကိုရွေးပြီး အမည်၊ အရောင်၊ ဓာတ်ပုံနှင့် စာသားများကို ပြင်ဆင်ပါ။'],
      ['ကိုယ်ပိုင်ပုံစံ ဖန်တီးပါ', 'အစီအစဉ်၊ ဧည့်သည်စာရင်း၊ RSVP နှင့် လက်ဆောင်အချက်အလက်များ ထည့်သွင်းပါ။'],
      ['မျှဝေလိုက်ပါ', 'မိသားစုနှင့် ကြိုတင်ကြည့်ရှုပြီး အဆင်သင့်ဖြစ်သောအခါ ဖိတ်စာလင့်ခ်ကို မျှဝေပါ။'],
    ],
    galleryEyebrow: 'ဒီဇိုင်းစုစည်းမှု',
    galleryTitle: 'သိမ်းထားချင်စရာ ပထမဆုံးအမြင်။',
    galleryIntro: 'ဒီဇိုင်းတစ်ခုချင်းစီကို နှိပ်ပြီး အမှန်တကယ်အသုံးပြုနိုင်သော ဖိတ်စာကို ကြည့်ရှုနိုင်ပါသည်။',
    openDemo: 'ဖိတ်စာ နမူနာကြည့်ရန်',
    featureEyebrow: 'မြန်မာနိုင်ငံရှိ အခမ်းအနားများအတွက်',
    featureTitle: 'လိုအပ်သမျှ အသေးစိတ်များကို တစ်နေရာတည်းတွင်။',
    featureIntro: 'လှပသောဖိတ်စာတစ်ခုသည် နေ့ရက်ကြေညာရုံသာမက ပွဲစီစဉ်ရလွယ်ကူစေသင့်ပါသည်။',
    pricingEyebrow: 'တစ်ကြိမ်သာ ပေးချေရသော ဈေးနှုန်း',
    pricingTitle: 'သင့်အတွက် သင့်တော်သော ပက်ကေ့ချ်ကို ရွေးချယ်ပါ။',
    pricingIntro: 'အခမဲ့ ဖန်တီးပြီး ကြိုတင်ကြည့်ရှုနိုင်ပါသည်။ ထုတ်ဝေချိန်မှသာ ပက်ကေ့ချ်ရွေးချယ်ပါ။',
    standard: 'Standard',
    premium: 'Premium',
    choose: 'အခမဲ့ စတင်ဖန်တီးရန်',
    popular: 'စတင်ရန် အထူးသင့်တော်သည်',
    compare: 'နှိုင်းယှဉ်ကြည့်ရန်',
    testimonialsEyebrow: 'မကြာမီ မျှဝေပေးပါမည်',
    testimonialsTitle: 'သင့်အခမ်းအနားအကြောင်းလည်း ကျွန်ုပ်တို့ မျှဝေချင်ပါသည်။',
    testimonialsBody: 'ပထမဆုံးစုံတွဲများထံမှ အကြံပြုချက်များကို စုဆောင်းနေပါသည်။ ခွင့်ပြုချက်ရရှိသော အတွေ့အကြုံအစစ်များကိုသာ ဤနေရာတွင် ဖော်ပြပါမည်။',
    faqEyebrow: 'သိထားသင့်သော အချက်များ',
    faqTitle: 'မစတင်မီ သိထားစရာများ။',
    finalTitle: 'သင့်အကြောင်းကို ပြောပြနိုင်မယ့် ဖိတ်စာလေး ဖန်တီးကြရအောင်။',
    finalBody: 'အခမဲ့ စတင်ဖန်တီးပါ။ မိသားစုနှင့် ကြိုတင်မျှဝေကြည့်ရှုပြီး အဆင်သင့်ဖြစ်မှ ထုတ်ဝေပါ။',
    contact: 'ကျွန်ုပ်တို့ကို ဆက်သွယ်ရန်',
    footerNote: 'ရန်ကုန်မြို့တွင် ဂရုတစိုက် ဖန်တီးထားပါသည်။',
  },
} as const;

const gallery = [
  { id: 'shwe-maroon', label: 'Shwe Maroon', subtitle: 'Myanmar heritage · Warm & timeless', path: '/shwe-aung-may' },
  { id: 'emerald-champagne', label: 'Emerald Champagne', subtitle: 'Garden romance · Soft botanical', path: '/shwe-aung-may?design=emerald-champagne' },
  { id: 'ivory-rosegold', label: 'Ivory Rose Gold', subtitle: 'Modern romance · Delicate detail', path: '/shwe-aung-may?design=ivory-rosegold' },
  { id: 'porcelain-toile-floral', label: 'Porcelain Floral', subtitle: 'Editorial garden · Blue & ivory', path: '/shwe-aung-may?design=porcelain-toile-floral' },
];

const features = [
  { icon: Users, title: 'Guest RSVP', desc: 'Collect attendance and guest details in one private place.' },
  { icon: MessageCircleHeart, title: 'Wishes & messages', desc: 'Let friends and family leave heartfelt notes.' },
  { icon: WalletCards, title: 'Wishing Well', desc: 'Share your KBZPay or WavePay QR for direct gifts.' },
  { icon: Camera, title: 'Photo gallery', desc: 'Tell your story with your favourite moments.' },
  { icon: Music2, title: 'Background music', desc: 'Set the mood with a song that means something to you.' },
  { icon: Clock3, title: 'Live countdown', desc: 'Build excitement as your special day approaches.' },
  { icon: MapPin, title: 'Venue maps', desc: 'Help guests find the ceremony and reception.' },
  { icon: CalendarDays, title: 'Add to calendar', desc: 'Make it easier for guests to save the date.' },
];

const faqs = [
  ['Can we preview before paying?', 'Yes. You can create a draft and share a temporary preview with family before choosing a paid package.'],
  ['Can guests use Burmese and English?', 'Yes. Invitations support bilingual English and Burmese content, with a language switch for guests.'],
  ['How do KBZPay and WavePay gifts work?', 'You add your own wallet QR code or account details. Guests send gifts directly to you; Arbitra does not hold or take a commission from those gifts.'],
  ['Can we change event details later?', 'You can edit your invitation details in Invitation Studio. Date changes are reflected in the published invitation.'],
  ['Are guest responses public?', 'No. RSVP responses are private to your verified host account, and guest-specific links help keep household details private.'],
];

const money = (amount: number) => formatMmk(amount);

export const LandingPage: React.FC<LandingPageProps> = ({ user, isAdmin, onOpenAuth, onNavigate, onSignOut }) => {
  const [locale, setLocale] = useState<Locale>('en');
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const reducedMotion = useReducedMotion();
  const t = copy[locale];
  const verifiedUser = Boolean(user && (user.emailVerified || isAdmin));
  const primaryLabel = isAdmin && user ? 'Admin Console' : verifiedUser ? 'Open Studio' : t.cta;
  const primaryAction = () => onNavigate(!user ? '/create' : isAdmin ? '/admin' : verifiedUser ? '/dashboard' : '/create');
  const standard = PLAN_DEFINITIONS.standard;
  const premium = PLAN_DEFINITIONS.premium;
  const standardDesigns = Object.values(DESIGN_CATALOG).filter((d) => standard.allowedDesigns.includes(d.id as never)).length;

  useEffect(() => {
    ensureThemeFonts(['cormorant', 'dm-sans', 'noto-serif-myanmar']);
    document.documentElement.lang = locale;
  }, [locale]);

  const reveal = useMemo(() => ({
    initial: reducedMotion ? false : { opacity: 0, y: 22 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.12 },
    transition: { duration: 0.55, ease: [0.2, 0.75, 0.25, 1] as const },
  }), [reducedMotion]);

  return (
    <main className="boutique-page min-h-screen overflow-hidden">
      <header className="boutique-nav">
        <div className="boutique-container flex h-[76px] items-center justify-between gap-4">
          <button className="boutique-wordmark" onClick={() => onNavigate('/')} aria-label="Invitations by Arbitra home">
            <span className="boutique-monogram">a.</span><span>Invitations <i>by Arbitra</i></span>
          </button>
          <nav className="hidden lg:flex items-center gap-8">
            {t.nav.map((label, i) => <a key={label} href={['#how-it-works', '#designs', '#features', '#pricing', '#faq'][i]}>{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <div className="boutique-locale" aria-label="Choose language">
              <button onClick={() => setLocale('en')} aria-pressed={locale === 'en'}>EN</button>
              <button onClick={() => setLocale('my')} aria-pressed={locale === 'my'}>မြန်မာ</button>
            </div>
            <button className="boutique-nav-cta hidden sm:inline-flex" onClick={primaryAction}>{primaryLabel}</button>
            <button className="lg:hidden boutique-menu" onClick={() => setMobileMenu((v) => !v)} aria-expanded={mobileMenu} aria-label="Toggle navigation">☰</button>
          </div>
        </div>
        {mobileMenu && <nav className="boutique-mobile-nav">{t.nav.map((label, i) => <a key={label} href={['#how-it-works', '#designs', '#features', '#pricing', '#faq'][i]} onClick={() => setMobileMenu(false)}>{label}</a>)}<button onClick={primaryAction}>{primaryLabel}</button></nav>}
      </header>

      <section className="boutique-hero">
        <div className="boutique-hero-orb" aria-hidden="true" />
        <div className="boutique-container boutique-hero-grid">
          <motion.div {...reveal} className="boutique-hero-copy">
            <p className="boutique-kicker"><span /> {t.eyebrow}</p>
            <h1 className={locale === 'my' ? 'my-heading' : ''}>{t.title}<br /><em>{t.titleAccent}</em></h1>
            <p className={locale === 'my' ? 'boutique-lede my-prose' : 'boutique-lede'}>{t.intro}</p>
            <button className="boutique-primary" onClick={primaryAction}>{primaryLabel}<ArrowRight size={17} /></button>
            <p className="boutique-trust"><ShieldCheck size={15} /> {t.trust}</p>
          </motion.div>
          <div className="boutique-hero-stage" aria-label="Interactive invitation preview">
            <motion.div
              className="boutique-phone-wrap"
              initial={reducedMotion ? false : { opacity: 0, y: 30, rotate: 3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.8, delay: 0.12 }}
              whileHover={reducedMotion ? undefined : { rotateY: -9, rotateX: 5, y: -8 }}
              style={{ transformPerspective: 1100 }}
            >
              <div className="boutique-phone">
                <div className="boutique-phone-island" />
                <div className="boutique-phone-screen">
                  <img src={CELEBRATION_SHOWCASE_PHOTOS.stationeryHero} alt="Elegant wedding stationery and wax seal" />
                  <div className="boutique-phone-overlay">
                    <span className="boutique-phone-small">TOGETHER WITH OUR FAMILIES</span>
                    <span className="boutique-phone-names">Kyaw Zin<br /><i>&</i> Su Myat</span>
                    <span className="boutique-phone-rule" />
                    <span className="boutique-phone-date">SATURDAY · 14 FEBRUARY 2027</span>
                    <span className="boutique-phone-burmese my-prose">မင်္ဂလာဦးဆွမ်းကျွေးနှင့် မင်္ဂလာဧည့်ခံပွဲ</span>
                    <span className="boutique-phone-place">YANGON · MYANMAR</span>
                  </div>
                </div>
              </div>
            </motion.div>
            <div className="boutique-float-note note-top"><span className="note-dot" /> RSVP received <b>2 guests confirmed</b></div>
            <div className="boutique-float-note note-bottom"><Heart size={15} /> A day to remember</div>
            <div className="boutique-stage-caption">A little preview of your big day <span>✦</span></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="boutique-section boutique-how">
        <div className="boutique-container">
          <motion.div {...reveal} className="boutique-section-heading">
            <p className="boutique-kicker">{t.howEyebrow}</p><h2>{t.howTitle}</h2>
          </motion.div>
          <div className="boutique-steps">
            {t.how.map(([title, desc], i) => <motion.article {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }} key={title} className="boutique-step">
              <span className="boutique-step-number">0{i + 1}</span><div className="boutique-step-icon">{[<Sparkles />, <Heart />, <ArrowRight />][i]}</div>
              <h3>{title}</h3><p>{desc}</p>
            </motion.article>)}
          </div>
        </div>
      </section>

      <section id="designs" className="boutique-section boutique-gallery-section">
        <div className="boutique-container">
          <motion.div {...reveal} className="boutique-section-heading boutique-heading-row">
            <div><p className="boutique-kicker">{t.galleryEyebrow}</p><h2>{t.galleryTitle}</h2></div>
            <p>{t.galleryIntro}</p>
          </motion.div>
          <div className="boutique-gallery">
            {gallery.map((item, i) => {
              const meta = DESIGN_CATALOG[item.id as keyof typeof DESIGN_CATALOG];
              const photo = getEditionShowcasePhoto(item.id);
              return <motion.button {...reveal} transition={{ ...reveal.transition, delay: i * 0.06 }} key={item.id} className="boutique-design-card" onClick={() => onNavigate(item.path)}>
                <div className="boutique-design-image"><img src={photo.src} alt={photo.alt} loading="lazy" /><span className="boutique-design-number">0{i + 1}</span><span className="boutique-design-open"><ArrowRight size={18} /></span></div>
                <div className="boutique-design-info"><div><h3>{meta?.nameEn || item.label}</h3><p>{item.subtitle}</p></div><span>{t.openDemo} <ArrowRight size={14} /></span></div>
              </motion.button>;
            })}
          </div>
        </div>
      </section>

      <section id="features" className="boutique-section boutique-features-section">
        <div className="boutique-container">
          <motion.div {...reveal} className="boutique-section-heading"><p className="boutique-kicker">{t.featureEyebrow}</p><h2>{t.featureTitle}</h2><p>{t.featureIntro}</p></motion.div>
          <div className="boutique-feature-grid">
            {features.map(({ icon: Icon, title, desc }, i) => <motion.article {...reveal} transition={{ ...reveal.transition, delay: (i % 4) * 0.05 }} key={title} className="boutique-feature"><span><Icon size={21} /></span><h3>{title}</h3><p>{desc}</p></motion.article>)}
          </div>
        </div>
      </section>

      <section id="pricing" className="boutique-section boutique-pricing-section">
        <div className="boutique-container">
          <motion.div {...reveal} className="boutique-section-heading"><p className="boutique-kicker">{t.pricingEyebrow}</p><h2>{t.pricingTitle}</h2><p>{t.pricingIntro}</p></motion.div>
          <div className="boutique-price-grid">
            {[{ plan: standard, name: t.standard, premium: false }, { plan: premium, name: t.premium, premium: true }].map(({ plan, name, premium: isPremium }) => <motion.article {...reveal} key={plan.id} className={isPremium ? 'boutique-price-card featured' : 'boutique-price-card'}>
              {isPremium && <span className="boutique-price-ribbon">For the full celebration</span>}
              <p className="boutique-price-audience">{isPremium ? 'More room for every moment' : t.popular}</p><h3>{name}</h3>
              <p className="boutique-price-amount">{money(plan.priceMmk)} <small>one-time</small></p>
              <p className="boutique-price-desc">{plan.maxEvents} event{plan.maxEvents > 1 ? 's' : ''} · Up to {plan.photoCap} photos</p>
              <ul>
                <li><Check /> {plan.allowedDesigns.length} signature designs</li><li><Check /> Bilingual English & Burmese</li><li><Check /> RSVP, wishes & guest links</li><li><Check /> Wishing Well · KBZPay / Wave QR</li><li><Check /> Music, countdown, map & calendar</li>
                {plan.csvExport && <li><Check /> Guest and RSVP CSV export</li>}
                {plan.pdfKeepsake && <li><Check /> PDF keepsake book</li>}
              </ul>
              <button onClick={primaryAction} className={isPremium ? 'boutique-primary w-full' : 'boutique-secondary w-full'}>{t.choose}<ArrowRight size={16} /></button>
            </motion.article>)}
          </div>
          <div className="boutique-compare"><p>{t.compare}</p><div><span>Custom photos</span><b>{standard.photoCap}</b><b>{premium.photoCap}</b></div><div><span>Events</span><b>{standard.maxEvents}</b><b>{premium.maxEvents}</b></div><div><span>PDF keepsake book</span><b>No</b><b>Included</b></div></div>
        </div>
      </section>

      <section className="boutique-section boutique-testimonial">
        <div className="boutique-container"><motion.div {...reveal} className="boutique-testimonial-card">
          <span className="boutique-quote-mark">“</span><p className="boutique-kicker">{t.testimonialsEyebrow}</p><h2>{t.testimonialsTitle}</h2><p>{t.testimonialsBody}</p><span className="boutique-testimonial-line" />
        </motion.div></div>
      </section>

      <section id="faq" className="boutique-section boutique-faq-section">
        <div className="boutique-container boutique-faq-layout">
          <motion.div {...reveal} className="boutique-section-heading"><p className="boutique-kicker">{t.faqEyebrow}</p><h2>{t.faqTitle}</h2></motion.div>
          <div className="boutique-faq-list">{faqs.map(([q, a], i) => <div className="boutique-faq-item" key={q}><button onClick={() => setFaqOpen(faqOpen === i ? null : i)} aria-expanded={faqOpen === i}><span>{q}</span><ChevronDown className={faqOpen === i ? 'rotate-180' : ''} size={18} /></button>{faqOpen === i && <p>{a}</p>}</div>)}</div>
        </div>
      </section>

      <section className="boutique-final">
        <div className="boutique-container boutique-final-inner"><p className="boutique-kicker">A beautiful beginning</p><h2>{t.finalTitle}</h2><p>{t.finalBody}</p><button className="boutique-primary" onClick={primaryAction}>{primaryLabel}<ArrowRight size={17} /></button></div>
      </section>

      <footer className="boutique-footer"><div className="boutique-container">
        <div className="boutique-footer-main"><div><div className="boutique-wordmark"><span className="boutique-monogram">a.</span><span>Invitations <i>by Arbitra</i></span></div><p>{t.footerNote}</p></div><div className="boutique-contact"><b>{t.contact}</b><a href="mailto:arbitra.co@gmail.com">arbitra.co@gmail.com</a><a href="https://arbitra.asia" target="_blank" rel="noreferrer">arbitra.asia</a></div><div className="boutique-footer-links"><a href="#designs">Designs</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><button onClick={() => onNavigate('/terms')}>Terms</button><button onClick={() => onNavigate('/privacy')}>Privacy</button><button onClick={openCookiePreferencesDialog}>Cookie settings</button>{user && <button onClick={onSignOut}>Sign out</button>}</div></div>
        <div className="boutique-footer-bottom"><span>© {new Date().getFullYear()} Arbitra. All rights reserved.</span><span>Yangon, Myanmar · {locale === 'my' ? 'မြန်မာနိုင်ငံ' : 'Made with care'}</span></div>
      </div></footer>
    </main>
  );
};
