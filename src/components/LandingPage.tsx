import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, ChevronDown, Moon, Sun } from 'lucide-react';
import { User } from 'firebase/auth';
import { BuiltinDesignId, DesignId, DesignTemplate, EventType } from '../types/invitation';
import {
  DESIGN_CATALOG,
  PLAN_DEFINITIONS,
  formatMmk,
  getAmbientBackdropStyle,
  getDisplayFontClass,
  getGlassTileStyle,
  getRadiusClass,
  getShadowClass,
  mergeDesignCatalog,
} from '../utils/plans';
import { DEMO_INVITATIONS } from '../data/demoInvitations';
import { SAMPLE_EVENT_INVITATIONS } from '../data/sampleEvents';
import { resolveEventCopy } from '../utils/eventCopy';
import { CELEBRATION_SHOWCASE_PHOTOS, getEditionShowcasePhoto } from '../data/weddingStockImages';
import { fetchPublishedDesigns } from '../services/firestoreService';
import { EditorialPhoto } from './invitations/EditorialPhoto';
import { ShowcaseCardDecorations } from './invitations/Ornaments';
import { openCookiePreferencesDialog } from './legal/CookieConsentBanner';
import { ensureThemeFonts } from '../utils/themeFonts';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

type LandingTheme = 'light' | 'dark';

const THEME_KEY = 'arbitra-invitations-landing-theme';

const HERO_SLIDES: Array<{
  type: EventType;
  editionLabel: string;
  titleEn: string;
  titleMy: string;
  rsvpSample: string;
  demoPath: string;
  image: string;
}> = [
  {
    type: 'wedding',
    editionLabel: 'Shwe Maroon Edition',
    titleEn: 'Kyaw Zin & Su Myat',
    titleMy: 'ကျော်ဇင် နှင့် စုမြတ် · ရန်ကုန်မြို့',
    rsvpSample: 'U Kyaw Zin & Family · Attending · 3 seats',
    demoPath: '/shwe-aung-may',
    image: CELEBRATION_SHOWCASE_PHOTOS.stationeryHero,
  },
  {
    type: 'birthday',
    editionLabel: 'Ivory Rose Gold Edition',
    titleEn: 'Thiri’s 25th Dinner',
    titleMy: 'သီရိ ၂၅ နှစ်ပြည့် မွေးနေ့ညစာစားပွဲ',
    rsvpSample: 'Hnin Wai & Ko Min · Attending · 2 seats',
    demoPath: '/birthday-thiri',
    image: CELEBRATION_SHOWCASE_PHOTOS.birthday,
  },
  {
    type: 'party',
    editionLabel: 'Noir Deco Edition',
    titleEn: 'Inya Rooftop Evening',
    titleMy: 'အင်းယားကန်စောင်း ညနေခင်း တွေ့ဆုံပွဲ',
    rsvpSample: 'Nay Lin · Attending · Dress: Black & Gold',
    demoPath: '/party-inya',
    image: CELEBRATION_SHOWCASE_PHOTOS.party,
  },
  {
    type: 'corporate',
    editionLabel: 'Midnight Silver Edition',
    titleEn: 'Horizon Launch Gala',
    titleMy: 'Horizon မိတ်ဆက်ညစာစားပွဲ အခမ်းအနား',
    rsvpSample: 'Dr. Aye Chan · VIP Table 2 · Confirmed',
    demoPath: '/corporate-horizon',
    image: CELEBRATION_SHOWCASE_PHOTOS.corporate,
  },
];

const EVENT_SHOWCASES: Array<{
  type: EventType;
  num: string;
  label: string;
  meta: string;
  blurb: string;
  demoPath: string;
  image: string;
  spanClass: string;
}> = [
  {
    type: 'wedding',
    num: '01',
    label: 'Weddings',
    meta: 'Bilingual · Wax Seal · Wishing Well',
    blurb: 'Traditional Myanmar & English ceremony suites with parents’ names, lunar dates, seating lookup, and KBZPay / Wave gifting.',
    demoPath: '/shwe-aung-may',
    image: CELEBRATION_SHOWCASE_PHOTOS.wedding,
    spanClass: 'lg:col-span-7',
  },
  {
    type: 'birthday',
    num: '02',
    label: 'Birthdays',
    meta: 'Stories · Photo Gallery · Wishes',
    blurb: 'Milestone dinners and family celebrations with a warm gallery, dress note, and heartfelt guest messages.',
    demoPath: '/birthday-thiri',
    image: CELEBRATION_SHOWCASE_PHOTOS.birthday,
    spanClass: 'lg:col-span-5',
  },
  {
    type: 'party',
    num: '03',
    label: 'Private Parties',
    meta: 'Live Countdown · Map · Quick RSVP',
    blurb: 'Rooftop evenings, housewarmings, and private dinners shared as one crisp link across Viber and Messenger.',
    demoPath: '/party-inya',
    image: CELEBRATION_SHOWCASE_PHOTOS.party,
    spanClass: 'lg:col-span-5',
  },
  {
    type: 'corporate',
    num: '04',
    label: 'Corporate Galas',
    meta: 'Schedule · Guest Groups · Seat Labels',
    blurb: 'Product launches, executive dinners, and openings with tailored attendee links and CSV attendance exports.',
    demoPath: '/corporate-horizon',
    image: CELEBRATION_SHOWCASE_PHOTOS.corporate,
    spanClass: 'lg:col-span-7',
  },
];

const DESIGN_EVENT_FILTERS: Array<{ type: EventType; label: string }> = [
  { type: 'wedding', label: 'Wedding' },
  { type: 'birthday', label: 'Birthday' },
  { type: 'party', label: 'Party' },
  { type: 'corporate', label: 'Corporate' },
];

const CRAFT_PILLARS = [
  {
    num: '01',
    title: 'Silk & wax-seal opening rituals',
    body: 'Guests arrive to an animated silk veil or wax-sealed envelope with an optional traditional Myanmar Saung chime before revealing your story.',
  },
  {
    num: '02',
    title: 'Native Burmese & English typography',
    body: 'Readers toggle languages with one tap. Every ceremony schedule, lunar date line, and host note renders cleanly in Noto Serif Myanmar.',
  },
  {
    num: '03',
    title: 'Personalized guest links & Studio control',
    body: 'Send unique links per family with seat caps, collect live RSVPs, moderate wishes, and export attendance sheets or printable keepsake books.',
  },
];

const LANDING_FAQS: Array<{ id: string; q: string; a: string }> = [
  {
    id: 'post-event-removal',
    q: 'How long does my invitation link stay active after the event?',
    a: 'Your invitation stays online throughout your event preparations and remains accessible for 18 days after your final event date (within our 15–20 day post-event retention window). Once that window closes, public access ends and the link is automatically removed.',
  },
  {
    id: 'keepsake-export',
    q: 'Can we export guest RSVPs and wishes before the link is removed?',
    a: 'Yes. Inside Invitation Studio you can export your full RSVP list and Wishing Well messages to CSV (Standard & Premium plans) or generate a formatted PDF Keepsake Book (Premium) at any time before the 15–20 day post-event window ends.',
  },
  {
    id: 'reschedule-dates',
    q: 'What happens if our celebration date changes?',
    a: 'Update your event date inside Invitation Studio and save your changes. Your 18-day post-event removal schedule automatically shifts to follow your new final event date.',
  },
  {
    id: 'gifting-payments',
    q: 'How do KBZPay, WavePay, and digital blessing transfers work?',
    a: 'You upload your own wallet QR code or account number directly to your card. Guests send gifts straight to your wallet provider — Arbitra never handles, holds, or takes commission from guest gifts.',
  },
  {
    id: 'free-draft-preview',
    q: 'Can we design our invitation and share a preview with family before paying?',
    a: 'Yes. Drafting, customizing colors and bilingual English/Burmese copy, and creating a temporary 7-day family preview link are completely free (0 MMK). You only choose a package when you are ready to publish.',
  },
  {
    id: 'guest-privacy',
    q: 'How is guest privacy protected on RSVP and guest links?',
    a: 'Public guest lists and table directories are never exposed openly. Individual ?g= links only greet that invited household, phone numbers are optional for guests who cannot attend, and RSVP responses are private to your verified host account.',
  },
  {
    id: 'early-deletion',
    q: 'Can we delete our invitation and data before the 15–20 day window ends?',
    a: 'Yes. You can permanently delete your invitation, custom link, guest list, RSVPs, wishes, and photos directly from Invitation Studio at any moment, or contact arbitra.co@gmail.com for assistance.',
  },
];

function eventDemoPath(type: EventType, designId: string, isCustom: boolean): string {
  if (type === 'birthday') return `/birthday-thiri?design=${designId}`;
  if (type === 'party') return `/party-inya?design=${designId}`;
  if (type === 'corporate') return `/corporate-horizon?design=${designId}`;
  return isCustom ? `/shwe-aung-may?design=${designId}` : `/${DESIGN_CATALOG[designId as BuiltinDesignId]?.demoSlug || 'shwe-aung-may'}`;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  user,
  isAdmin,
  onOpenAuth,
  onNavigate,
  onSignOut,
}) => {
  const [featuredDesign, setFeaturedDesign] = useState<DesignId>('shwe-maroon');
  const [featuredEventType, setFeaturedEventType] = useState<EventType>('wedding');
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(LANDING_FAQS[0].id);
  const [theme, setTheme] = useState<LandingTheme>('light');
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    ensureThemeFonts(['cormorant', 'dm-sans']);
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') setTheme(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://arbitra.co';
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Invitations By Arbitra',
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      inLanguage: ['en', 'my'],
      description:
        'Digital invitations for weddings, birthdays, parties, and corporate events in Myanmar — bilingual Burmese and English with live RSVPs.',
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'MMK',
        lowPrice: '45000',
        highPrice: '165000',
      },
      image: `${origin}/assets/aistudio/og-cover.svg`,
      url: origin,
      publisher: {
        '@type': 'Organization',
        name: 'Arbitra',
        url: origin,
      },
    };
    let script = document.getElementById('arbitra-landing-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'arbitra-landing-jsonld';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(payload);
    return () => {
      script?.remove();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    fetchPublishedDesigns().then((list) => {
      if (!cancelled) setCustomDesigns(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (shouldReduceMotion || heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, heroPaused]);

  const catalogMap = useMemo(() => mergeDesignCatalog(customDesigns), [customDesigns]);
  const allDesignIds = useMemo(() => Object.keys(catalogMap), [catalogMap]);

  const featuredMeta = catalogMap[featuredDesign] || DESIGN_CATALOG['shwe-maroon'];
  const featuredPalette = featuredMeta.palettes[0];
  const featuredWeddingDemo =
    DEMO_INVITATIONS[featuredDesign as BuiltinDesignId] || DEMO_INVITATIONS['shwe-maroon'];
  const featuredDemo =
    featuredEventType === 'wedding'
      ? featuredWeddingDemo
      : {
          ...SAMPLE_EVENT_INVITATIONS[
            featuredEventType === 'birthday' || featuredEventType === 'party' || featuredEventType === 'corporate'
              ? featuredEventType
              : 'birthday'
          ],
          designId: featuredDesign,
          paletteId: featuredPalette.id,
          customAccentColor: '',
        };
  const featuredCopyEn = resolveEventCopy(featuredDemo, 'en');
  const featuredCopyMy = resolveEventCopy(featuredDemo, 'my');

  const stagePhoto =
    featuredEventType === 'wedding'
      ? getEditionShowcasePhoto(featuredDesign)
      : {
          src: CELEBRATION_SHOWCASE_PHOTOS[featuredEventType === 'birthday' || featuredEventType === 'party' || featuredEventType === 'corporate' ? featuredEventType : 'wedding'],
          alt: `${featuredEventType} invitation showcase`,
        };

  const getDemoPath = (id: string, eventType: EventType = featuredEventType) => {
    const meta = catalogMap[id] || DESIGN_CATALOG['shwe-maroon'];
    if (eventType === 'wedding') {
      return meta.isCustom ? `/${meta.demoSlug}?design=${meta.id}` : `/${meta.demoSlug}`;
    }
    return eventDemoPath(eventType, id, Boolean(meta.isCustom));
  };

  const verifiedUser = Boolean(user && (user.emailVerified || isAdmin));

  const primaryAction = () => {
    if (!user) {
      onNavigate('/create');
      return;
    }
    if (isAdmin) {
      onNavigate('/admin');
      return;
    }
    if (verifiedUser) {
      onNavigate('/dashboard');
      return;
    }
    onNavigate('/create');
  };

  const primaryLabel = isAdmin && user ? 'Admin Console' : verifiedUser ? 'Open Studio' : 'Create invitation';
  const stageRadius = getRadiusClass(featuredPalette.borderRadius);
  const stageShadow = getShadowClass(featuredPalette.shadowPreset);
  const stageDisplayFont = getDisplayFontClass(featuredPalette.displayFont);
  const stageBackdrop = getAmbientBackdropStyle(featuredPalette);
  const glassTray = getGlassTileStyle(featuredPalette);
  const activeHero = HERO_SLIDES[heroIndex];

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const fadeUp = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body overflow-x-hidden" data-theme={theme}>
      {/* Strict 3-Zone Top Navigation */}
      <header
        className="fixed top-0 left-0 right-0 z-40 border-b"
        style={{
          background: `rgb(var(--header-bg))`,
          borderColor: `rgb(var(--line) / var(--line-a))`,
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="mx-auto max-w-[1200px] h-16 flex items-center justify-between gap-6 px-5 md:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="font-arbitra-display text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            Invitations By Arbitra
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[rgb(var(--muted))]">
            <a href="#occasions" className="hover:text-[rgb(var(--fg))] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Occasions
            </a>
            <a href="#editions" className="hover:text-[rgb(var(--fg))] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Editions
            </a>
            <a href="#features" className="hover:text-[rgb(var(--fg))] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#pricing" className="hover:text-[rgb(var(--fg))] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[rgb(var(--fg))] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Q&amp;A
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!verifiedUser && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center px-3 py-2 text-sm font-semibold text-[rgb(var(--fg))] hover:text-[rgb(var(--purple))] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {user ? 'Verify / Sign in' : 'Sign in'}
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="hidden sm:inline-flex items-center px-3 py-2 text-sm font-semibold text-[rgb(var(--fg))] hover:text-[rgb(var(--purple))] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={primaryAction}
              className="landing-btn-primary hidden md:inline-flex whitespace-nowrap shrink-0 cursor-pointer"
            >
              {primaryLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="md:hidden px-3 py-2 text-xs font-semibold text-[rgb(var(--fg))] cursor-pointer whitespace-nowrap"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle menu"
            >
              {mobileOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="md:hidden border-t px-5 py-5 space-y-3"
            style={{
              background: 'rgb(var(--card))',
              borderColor: 'rgb(var(--line) / var(--line-a))',
            }}
          >
            {[
              ['#occasions', 'Occasions'],
              ['#editions', 'Editions'],
              ['#features', 'Features'],
              ['#pricing', 'Pricing'],
              ['#faq', 'Q&A'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 text-base font-medium text-[rgb(var(--fg))]"
              >
                {label}
              </a>
            ))}
            {!verifiedUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="block py-1.5 text-base font-medium text-[rgb(var(--fg))] cursor-pointer"
              >
                {user ? 'Verify / Sign in' : 'Sign in'}
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="block py-1.5 text-base font-medium text-[rgb(var(--fg))] cursor-pointer"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                primaryAction();
              }}
              className="landing-btn-primary inline-flex w-full justify-center mt-2"
            >
              {primaryLabel}
            </button>
          </div>
        )}
      </header>

      {/* 1. Animated Editorial Split Hero */}
      <section className="relative pt-24 pb-16 md:pt-28 md:pb-24 px-5 md:px-8 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="landing-blob w-[420px] h-[420px] -top-24 -left-16 text-[rgb(var(--purple))]" />
          <div className="landing-blob w-[340px] h-[340px] bottom-0 right-0 text-[rgb(var(--cyan))]" style={{ animationDelay: '2s' }} />
        </div>

        <div className="relative z-10 mx-auto max-w-[1200px]">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
              <div className="space-y-6">
                <motion.p {...fadeUp(0)} className="text-xs font-medium tracking-wide text-[rgb(var(--muted))]">
                  Yangon, Myanmar <span aria-hidden="true">·</span> Bilingual English &amp; မြန်မာ Studio
                </motion.p>
                <motion.h1
                  {...fadeUp(0.06)}
                  className="font-arbitra-display font-semibold tracking-tight text-balance"
                  style={{ fontSize: 'clamp(2.65rem, 4.5vw, 4.15rem)', lineHeight: 1.05 }}
                >
                  Bespoke digital invitations for{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))]">
                    every celebration.
                  </span>
                </motion.h1>
                <motion.p {...fadeUp(0.12)} className="text-base sm:text-lg leading-relaxed text-[rgb(var(--muted))] max-w-lg">
                  Crafted with silk opening rituals, bilingual Burmese and English typography, live guest RSVPs, and KBZPay or Wave gifting. Ready to send in minutes.
                </motion.p>

                <motion.div {...fadeUp(0.18)} className="flex flex-wrap items-center gap-3 pt-1">
                  <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex cursor-pointer whitespace-nowrap shrink-0">
                    {primaryLabel}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('/create?new=1')}
                      className="landing-btn-secondary inline-flex cursor-pointer whitespace-nowrap shrink-0"
                    >
                      New invitation
                    </button>
                  ) : (
                    <a
                      href="#editions"
                      className="landing-btn-secondary inline-flex whitespace-nowrap shrink-0"
                    >
                      Explore editions
                    </a>
                  )}
                </motion.div>

                {user && (
                  <motion.p {...fadeUp(0.22)} className="text-xs text-[rgb(var(--muted))]">
                    Signed in as <span className="font-medium text-[rgb(var(--fg))]">{user.email}</span>{' '}
                    <span aria-hidden="true">·</span>{' '}
                    <button type="button" onClick={onSignOut} className="underline underline-offset-4 hover:text-[rgb(var(--fg))] cursor-pointer">
                      Sign out
                    </button>
                  </motion.p>
                )}
              </div>

              <motion.div
                {...fadeUp(0.24)}
                className="grid grid-cols-3 gap-6 pt-6 border-t"
                style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
              >
                <div>
                  <p className="font-arbitra-display text-2xl sm:text-3xl font-semibold tabular-nums">4</p>
                  <p className="mt-1 text-xs text-[rgb(var(--muted))]">Celebration formats</p>
                </div>
                <div>
                  <p className="font-arbitra-display text-2xl sm:text-3xl font-semibold tabular-nums">{allDesignIds.length}</p>
                  <p className="mt-1 text-xs text-[rgb(var(--muted))]">Signature editions</p>
                </div>
                <div>
                  <p className="font-arbitra-display text-2xl sm:text-3xl font-semibold tabular-nums">0 MMK</p>
                  <p className="mt-1 text-xs text-[rgb(var(--muted))]">To draft &amp; preview</p>
                </div>
              </motion.div>
            </div>

            <motion.div
              className="lg:col-span-6"
              initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.97 }}
              animate={shouldReduceMotion ? undefined : { opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
            >
              <div
                className="relative h-full min-h-[400px] sm:min-h-[470px] lg:min-h-[540px] rounded-2xl overflow-hidden border"
                style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeHero.type}
                    initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 1.04 }}
                    animate={shouldReduceMotion ? undefined : { opacity: 1, scale: 1 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0"
                  >
                    <EditorialPhoto
                      src={activeHero.image}
                      alt={`${activeHero.titleEn} — ${activeHero.editionLabel}`}
                      accent="#8C54A3"
                      fallbackTitle={activeHero.titleEn}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1826]/85 via-[#1C1826]/25 to-transparent pointer-events-none" />

                {/* Floating live RSVP micro-card */}
                <div className="hero-float absolute top-5 right-5 max-w-[260px] hidden sm:block">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeHero.rsvpSample}
                      initial={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                      animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, y: 6 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="landing-glass rounded-xl px-4 py-2.5 text-xs"
                    >
                      <p className="font-medium text-[rgb(var(--purple))]">Live RSVP received</p>
                      <p className="mt-0.5 font-medium text-[rgb(var(--fg))] truncate">{activeHero.rsvpSample}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Animated Interactive Invitation Callout */}
                <div className="absolute inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-7 space-y-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeHero.titleEn}
                      initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
                      animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white"
                    >
                      <div>
                        <p className="text-xs font-medium text-white/80">
                          Live preview <span aria-hidden="true">·</span> {activeHero.editionLabel}
                        </p>
                        <p className="mt-1 font-arbitra-display text-2xl sm:text-3xl font-semibold tracking-tight">
                          {activeHero.titleEn}
                        </p>
                        <p className="mt-0.5 text-xs text-white/80 my-prose">
                          {activeHero.titleMy}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(activeHero.demoPath)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1826] hover:bg-[#FAF8FC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Open live demo
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  </AnimatePresence>

                  {/* Cycle indicators */}
                  <div className="flex items-center gap-2" role="tablist" aria-label="Choose featured celebration">
                    {HERO_SLIDES.map((slide, idx) => {
                      const active = idx === heroIndex;
                      return (
                        <button
                          key={slide.type}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Preview ${slide.titleEn}`}
                          onClick={() => setHeroIndex(idx)}
                          className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                          style={{
                            width: active ? 28 : 10,
                            background: active ? '#ffffff' : 'rgba(255,255,255,0.38)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Celebration Formats — Asymmetric Editorial Grid */}
      <section
        id="occasions"
        className="py-20 md:py-24 px-5 md:px-8 border-t"
        style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[rgb(var(--muted))] mb-2">Occasions</p>
              <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight text-balance">
                One studio tailored for every kind of gathering.
              </h2>
            </div>
            <p className="text-sm text-[rgb(var(--muted))] max-w-sm">
              Open any live guest invitation below to experience the opening animation, bilingual switcher, and RSVP flow.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {EVENT_SHOWCASES.map((event) => (
              <button
                key={event.type}
                type="button"
                onClick={() => onNavigate(event.demoPath)}
                className={`${event.spanClass} group rounded-2xl border overflow-hidden text-left flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-0.5`}
                style={{
                  background: 'rgb(var(--card))',
                  borderColor: `rgb(var(--line) / var(--line-a))`,
                }}
              >
                <div className="relative w-full aspect-[16/10] overflow-hidden">
                  <EditorialPhoto
                    src={event.image}
                    alt={`${event.label} celebration photography`}
                    accent="#8C54A3"
                    fallbackTitle={event.label}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[rgb(var(--muted))]">
                      <span>{event.meta}</span>
                      <span className="tabular-nums font-medium">{event.num}</span>
                    </div>
                    <h3 className="mt-2 font-arbitra-display text-2xl sm:text-3xl font-semibold tracking-tight">
                      {event.label}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[rgb(var(--muted))] max-w-lg">
                      {event.blurb}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[rgb(var(--purple))] group-hover:gap-3 transition-all">
                    Open live demo <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Signature Editions Atelier */}
      <section
        id="editions"
        className="py-20 md:py-24 px-5 md:px-8 border-t"
        style={{
          background: 'rgb(var(--soft))',
          borderColor: `rgb(var(--line) / var(--line-a))`,
        }}
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[rgb(var(--muted))] mb-2">Signature Editions</p>
              <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight text-balance">
                Select a stationery edition and preview any occasion.
              </h2>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border self-start md:self-auto"
              style={{
                background: 'rgb(var(--card))',
                borderColor: `rgb(var(--line) / var(--line-a))`,
              }}
              role="tablist"
              aria-label="Preview celebration type"
            >
              {DESIGN_EVENT_FILTERS.map((filter) => {
                const active = featuredEventType === filter.type;
                return (
                  <button
                    key={filter.type}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeaturedEventType(filter.type)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[rgb(var(--purple))] text-white'
                        : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]'
                    }`}
                    style={active && theme === 'dark' ? { color: '#0b0f17' } : undefined}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div
              className="lg:col-span-5 rounded-2xl border divide-y overflow-hidden flex flex-col"
              style={{
                background: 'rgb(var(--card))',
                borderColor: `rgb(var(--line) / var(--line-a))`,
              }}
            >
              {allDesignIds.map((id, idx) => {
                const meta = catalogMap[id];
                const pal = meta.palettes[0];
                const active = featuredDesign === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFeaturedDesign(id)}
                    className={`w-full px-5 py-4 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      active ? 'bg-[rgb(var(--soft))]' : 'hover:bg-[rgb(var(--soft))/0.45]'
                    }`}
                    style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-medium tabular-nums text-[rgb(var(--muted))]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-arbitra-display text-xl font-semibold tracking-tight truncate">
                          {meta.nameEn}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[rgb(var(--muted))] truncate">
                        {meta.tagline || meta.nameMy}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: pal.bg }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: pal.accent }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`lg:col-span-7 relative p-6 sm:p-10 overflow-hidden border flex items-center justify-center min-h-[400px] ${stageRadius}`}
              style={{
                ...stageBackdrop,
                borderColor: `${featuredPalette.accent}44`,
              }}
            >
              <ShowcaseCardDecorations designId={featuredDesign} palette={featuredPalette} />
              <div
                className={`relative z-10 w-full border p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8 ${stageRadius} ${stageShadow}`}
                style={glassTray}
              >
                <EditorialPhoto
                  src={stagePhoto.src}
                  alt={stagePhoto.alt}
                  accent={featuredPalette.accent}
                  fallbackTitle={featuredCopyEn.headline}
                  className={`w-full sm:w-52 h-52 sm:h-64 shrink-0 ${stageRadius}`}
                />
                <div className="text-center sm:text-left flex-1 min-w-0">
                  <p className="text-xs font-medium tracking-wide" style={{ color: featuredPalette.muted }}>
                    {featuredCopyEn.ritualEyebrow} <span aria-hidden="true">·</span> {featuredMeta.nameEn.split('&')[0].trim()}
                  </p>
                  <h3
                    className={`mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-balance ${stageDisplayFont}`}
                    style={{ color: featuredPalette.text }}
                  >
                    {featuredCopyEn.mode === 'pair'
                      ? `${featuredCopyEn.primaryName} & ${featuredCopyEn.secondaryName}`
                      : featuredCopyEn.headline}
                  </h3>
                  <p className="mt-1.5 text-sm my-prose truncate" style={{ color: featuredPalette.muted }}>
                    {featuredCopyMy.mode === 'pair'
                      ? `${featuredCopyMy.primaryName} နှင့် ${featuredCopyMy.secondaryName}`
                      : featuredCopyMy.headline}
                  </p>
                  <p className="mt-3 text-xs font-medium" style={{ color: featuredPalette.muted }}>
                    {featuredCopyEn.dateLabel || featuredMeta.tagline}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(getDemoPath(featuredDesign))}
                      className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: featuredPalette.accent,
                        color: featuredPalette.accentText,
                      }}
                    >
                      Open full interactive card
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Crafted Capabilities */}
      <section
        id="features"
        className="py-20 md:py-24 px-5 md:px-8 border-t"
        style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-xl mb-12">
            <p className="text-xs font-medium text-[rgb(var(--muted))] mb-2">Studio Craft</p>
            <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight text-balance">
              Every detail designed for hosts and guests in Myanmar.
            </h2>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t"
            style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
          >
            {CRAFT_PILLARS.map((item) => (
              <div key={item.num} className="space-y-3">
                <p className="text-xs font-medium tabular-nums text-[rgb(var(--purple))]">
                  {item.num}.
                </p>
                <h3 className="font-arbitra-display text-2xl font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[rgb(var(--muted))]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Pricing */}
      <section
        id="pricing"
        className="py-20 md:py-24 px-5 md:px-8 border-t"
        style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[rgb(var(--muted))] mb-2">Pricing</p>
              <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight">
                Transparent MMK packages.
              </h2>
            </div>
            <p className="text-sm text-[rgb(var(--muted))]">
              Draft and preview free. Pay once only when you choose a live package.
            </p>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-3 border rounded-2xl overflow-hidden"
            style={{
              background: 'rgb(var(--card))',
              borderColor: `rgb(var(--line) / var(--line-a))`,
            }}
          >
            {(['basic', 'standard', 'premium'] as const).map((tier, index) => {
              const p = PLAN_DEFINITIONS[tier];
              const highlight = tier === 'standard';
              return (
                <div
                  key={tier}
                  className={`p-7 md:p-8 flex flex-col justify-between min-h-[340px] ${
                    index > 0 ? 'border-t md:border-t-0 md:border-l' : ''
                  } ${highlight ? 'bg-[rgb(var(--soft))]' : ''}`}
                  style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[rgb(var(--muted))]">
                      <span>{p.audience}</span>
                      {highlight && (
                        <span className="font-semibold text-[rgb(var(--purple))]">Most chosen</span>
                      )}
                    </div>
                    <h3 className="mt-3 font-arbitra-display text-2xl font-semibold tracking-tight">
                      {p.name}
                    </h3>
                    <p className="mt-4 text-3xl md:text-4xl font-bold tabular-nums tracking-tight">
                      {formatMmk(p.priceMmk)}
                    </p>
                    <ul className="mt-7 space-y-3 text-sm text-[rgb(var(--muted))]">
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span>
                          {tier === 'basic' ? 'Shwe & Maroon edition' : `All ${allDesignIds.length} signature editions`}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span className="tabular-nums">Up to {p.photoCap} custom photos</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span>{p.wishingWell ? 'Wishing Well + background music' : 'Live RSVP + KBZPay / Wave QR'}</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span>
                          {p.pdfKeepsake ? 'CSV export + PDF Keepsake Book' : p.csvExport ? 'CSV guest & RSVP export' : 'Personalized ?g= guest links'}
                        </span>
                      </li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={primaryAction}
                    className={`mt-8 inline-flex w-full justify-center cursor-pointer whitespace-nowrap ${
                      highlight ? 'landing-btn-primary' : 'landing-btn-secondary'
                    }`}
                  >
                    {user ? primaryLabel : 'Start free draft'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Questions & Answers */}
      <section
        id="faq"
        className="py-20 md:py-24 px-5 md:px-8 border-t"
        style={{
          background: 'rgb(var(--soft))',
          borderColor: `rgb(var(--line) / var(--line-a))`,
        }}
      >
        <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-24">
            <p className="text-xs font-medium text-[rgb(var(--muted))]">Questions &amp; Answers</p>
            <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight text-balance">
              Clear answers before you publish.
            </h2>
            <p className="text-sm text-[rgb(var(--muted))] leading-relaxed">
              Learn how link retention, keepsake exports, direct gifting, and privacy work across every Arbitra invitation.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-[rgb(var(--purple))]">
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="hover:underline underline-offset-4 cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="hover:underline underline-offset-4 cursor-pointer"
              >
                Privacy Policy
              </button>
            </div>
          </div>

          <div
            className="lg:col-span-8 rounded-2xl border divide-y overflow-hidden"
            style={{
              background: 'rgb(var(--card))',
              borderColor: `rgb(var(--line) / var(--line-a))`,
            }}
          >
            {LANDING_FAQS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[rgb(var(--soft))/0.45] transition-colors"
                  >
                    <span className="font-arbitra-display text-xl sm:text-2xl font-medium tracking-tight">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[rgb(var(--purple))] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 sm:px-6 pb-5 text-sm leading-relaxed text-[rgb(var(--muted))]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Quiet Closing Callout */}
      <section className="px-5 md:px-8 pt-20 pb-20 md:pb-24 border-t" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
        <div
          className="mx-auto max-w-[1200px] rounded-2xl border px-6 py-12 md:px-12 md:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8 relative overflow-hidden"
          style={{
            background: 'rgb(var(--soft))',
            borderColor: `rgb(var(--line) / var(--line-a))`,
          }}
        >
          <div className="max-w-xl relative z-10">
            <h2 className="font-arbitra-display text-3xl md:text-4xl font-semibold tracking-tight text-balance">
              Ready to craft yours?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[rgb(var(--muted))]">
              Choose your celebration format, customize the colors and Burmese copy, and share a preview link with family before going live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
            <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex cursor-pointer whitespace-nowrap shrink-0">
              {primaryLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <a href="#occasions" className="landing-btn-secondary inline-flex whitespace-nowrap shrink-0">
              View live demos
            </a>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer
        className="border-t py-10 px-5 md:px-8"
        style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
      >
        <div className="mx-auto max-w-[1200px] space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="font-arbitra-display text-xl font-semibold tracking-tight">
                Invitations By Arbitra
              </p>
              <p className="text-xs text-[rgb(var(--muted))] mt-1">
                Yangon, Myanmar <span aria-hidden="true">·</span> Digital Stationery Studio
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-sm text-[rgb(var(--muted))]">
              <a href="https://arbitra.asia" className="hover:text-[rgb(var(--purple))] transition-colors">
                arbitra.asia
              </a>
              <a href="mailto:arbitra.co@gmail.com" className="hover:text-[rgb(var(--cyan))] transition-colors">
                arbitra.co@gmail.com
              </a>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium text-[rgb(var(--fg))] hover:bg-[rgb(var(--soft))] transition-colors cursor-pointer"
                style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>{theme === 'light' ? 'Dark theme' : 'Light theme'}</span>
              </button>
            </div>
          </div>

          <div
            className="pt-5 border-t flex flex-wrap items-center justify-between gap-4 text-xs text-[rgb(var(--muted))]"
            style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <a href="#faq" className="hover:text-[rgb(var(--fg))] transition-colors">
                Q&amp;A
              </a>
              <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer">
                Cookies
              </button>
              <button type="button" onClick={() => onNavigate('/legal')} className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer">
                Acceptable Use
              </button>
              <button type="button" onClick={openCookiePreferencesDialog} className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer">
                Cookie Preferences
              </button>
            </div>
            <p>Links remain live for 18 days (15–20 days) after each event finishes.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
