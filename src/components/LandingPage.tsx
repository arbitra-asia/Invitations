import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Minus } from 'lucide-react';
import { User } from 'firebase/auth';
import { BuiltinDesignId, DesignTemplate, EventType } from '../types/invitation';
import type { ThemePalette } from '../types/theme';
import {
  DESIGN_CATALOG,
  PLAN_DEFINITIONS,
  hexToRgba,
  mergeDesignCatalog,
} from '../utils/plans';
import { fetchPublishedDesigns } from '../services/firestoreService';
import { openCookiePreferencesDialog } from './legal/CookieConsentBanner';
import { ensureThemeFonts } from '../utils/themeFonts';
import {
  LANDING_CONTACT,
  LANDING_FAQS,
  LANDING_FEATURES,
  LANDING_TESTIMONIALS,
  LANDING_TEXT as T,
  Localized,
  LandingLang,
} from '../data/landingCopy';
import { InlinePaperLoader } from './loading/PaperLoading';
import '../landing.css';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

const LANG_KEY = 'arbitra-invitations-landing-lang';
const HERO_DESIGNS = ['shwe-maroon', 'midnight-silver', 'ivory-rosegold'] as const;
const EVENT_TYPES: EventType[] = ['wedding', 'birthday', 'party', 'corporate'];

/** What the little card shows for each occasion. Purely illustrative sample copy. */
const MINI_COPY: Record<string, { glyph: string; kicker: Localized; name: string; amp?: string; name2?: string; meta: Localized }> = {
  wedding: {
    glyph: 'A & M',
    kicker: { en: 'With our parents’ blessings', my: 'မိဘများ၏ ကောင်းချီးဖြင့်' },
    name: 'May Thu',
    amp: '&',
    name2: 'Aung Kyaw',
    meta: { en: 'Sunday, 20 December 2026 · Yangon', my: '၂၀၂၆ ဒီဇင်ဘာ ၂၀ · ရန်ကုန်' },
  },
  birthday: {
    glyph: '25',
    kicker: { en: 'You are invited', my: 'ဖိတ်ကြားပါသည်' },
    name: 'Thiri’s',
    name2: 'Birthday Dinner',
    meta: { en: 'Saturday evening · Yangon', my: 'စနေနေ့ ညနေ · ရန်ကုန်' },
  },
  party: {
    glyph: 'In',
    kicker: { en: 'An evening together', my: 'ညနေခင်း တွေ့ဆုံပွဲ' },
    name: 'Inya Rooftop',
    name2: 'Evening',
    meta: { en: 'Dress: black & gold', my: 'ဝတ်စုံ: အနက်နှင့် ရွှေ' },
  },
  corporate: {
    glyph: 'H',
    kicker: { en: 'Launch gala', my: 'မိတ်ဆက်ညစာစားပွဲ' },
    name: 'Horizon',
    name2: 'Gala Dinner',
    meta: { en: 'Seating by invitation', my: 'ဖိတ်စာအလိုက် ထိုင်ခုံသတ်မှတ်' },
  },
};

function useReveal<T extends HTMLElement>(disabled: boolean) {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(disabled);
  useEffect(() => {
    if (disabled) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [disabled]);
  return { ref, shown };
}

const Reveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  noMotion: boolean;
}> = ({ children, className = '', delay = 0, noMotion }) => {
  const { ref, shown } = useReveal<HTMLDivElement>(noMotion);
  return (
    <div
      ref={ref}
      className={`lp-reveal ${className}`}
      data-in={shown ? 'true' : 'false'}
      style={{ ['--d' as string]: `${delay}ms` }}
    >
      {children}
    </div>
  );
};

interface MiniProps {
  palette: ThemePalette;
  event: EventType | string;
  lang: LandingLang;
  card?: boolean;
  showButton?: boolean;
}

/** A light CSS rendition of an invitation, painted from a design's real palette. */
const MiniInvitation: React.FC<MiniProps> = ({ palette, event, lang, card, showButton }) => {
  const copy = MINI_COPY[event] || MINI_COPY.wedding;
  const frame = hexToRgba(palette.accent, 0.7);
  return (
    <span className={`lp-mini ${card ? 'lp-mini--card' : ''}`} style={{ background: palette.gradientCss }}>
      <span className="lp-mini__paper" style={{ background: palette.surface, color: palette.text }}>
        <span className="lp-mini__frame" style={{ borderColor: frame }} aria-hidden="true" />
        <span className="lp-mini__seal" style={{ background: palette.accent, color: palette.accentText }}>
          {copy.glyph}
        </span>
        <span className="lp-mini__kicker" style={{ color: palette.muted }}>
          {copy.kicker[lang]}
        </span>
        <span className="lp-mini__name">{copy.name}</span>
        {copy.amp && (
          <span className="lp-mini__amp" style={{ color: palette.accent }}>
            {copy.amp}
          </span>
        )}
        {copy.name2 && <span className="lp-mini__name">{copy.name2}</span>}
        <span className="lp-mini__rule" style={{ background: palette.accent }} aria-hidden="true" />
        <span className="lp-mini__meta" style={{ color: palette.muted }}>
          {copy.meta[lang]}
        </span>
        {showButton && (
          <span className="lp-mini__btn" style={{ background: palette.accent, color: palette.accentText }}>
            RSVP
          </span>
        )}
      </span>
    </span>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ user, isAdmin, onOpenAuth, onNavigate, onSignOut }) => {
  const [lang, setLang] = useState<LandingLang>('en');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<string | null>(LANDING_FAQS[0].id);
  const [heroDesign, setHeroDesign] = useState<string>(HERO_DESIGNS[0]);
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);
  const [designsReady, setDesignsReady] = useState(false);
  const reduce = Boolean(useReducedMotion());
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const t = useCallback((v: Localized) => v[lang], [lang]);

  useEffect(() => {
    ensureThemeFonts(['cormorant', 'dm-sans']);
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'my') setLang(saved);
      else if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('my')) setLang('my');
    } catch {
      /* ignore */
    }
  }, []);

  const chooseLang = (next: LandingLang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
        lowPrice: String(PLAN_DEFINITIONS.basic.priceMmk),
        highPrice: String(PLAN_DEFINITIONS.premium.priceMmk),
      },
      image: `${origin}/assets/aistudio/og-cover.svg`,
      url: origin,
      publisher: { '@type': 'Organization', name: 'Arbitra', url: origin },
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
    let cancelled = false;
    fetchPublishedDesigns()
      .then((list) => {
        if (!cancelled) setCustomDesigns(list);
      })
      .finally(() => {
        if (!cancelled) setDesignsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const catalog = useMemo(() => mergeDesignCatalog(customDesigns), [customDesigns]);
  const designIds = useMemo(() => Object.keys(catalog), [catalog]);
  const heroMeta = catalog[heroDesign] || DESIGN_CATALOG['shwe-maroon'];
  const heroPalette = heroMeta.palettes[0];

  const demoPath = (id: string, ev: EventType = eventType) => {
    const meta = catalog[id] || DESIGN_CATALOG['shwe-maroon'];
    const q = meta.isCustom ? `?design=${meta.id}` : '';
    if (ev === 'birthday') return `/birthday-thiri?design=${id}`;
    if (ev === 'party') return `/party-inya?design=${id}`;
    if (ev === 'corporate') return `/corporate-horizon?design=${id}`;
    return `/${meta.demoSlug || 'shwe-aung-may'}${q}`;
  };

  const tierOf = (id: string): 'basic' | 'standard' | 'premium' => {
    if (PLAN_DEFINITIONS.basic.allowedDesigns.includes(id as BuiltinDesignId)) return 'basic';
    if (PLAN_DEFINITIONS.standard.allowedDesigns.includes(id as BuiltinDesignId)) return 'standard';
    const access = catalog[id]?.tierAccess;
    return access === 'standard' ? 'standard' : access === 'all' ? 'basic' : 'premium';
  };

  const verifiedUser = Boolean(user && (user.emailVerified || isAdmin));
  const primaryAction = () => {
    if (!user) return onNavigate('/create');
    if (isAdmin) return onNavigate('/admin');
    if (verifiedUser) return onNavigate('/dashboard');
    return onNavigate('/create');
  };
  const primaryLabel = isAdmin && user ? t(T.cta.admin) : verifiedUser ? t(T.cta.studio) : t(T.cta.create);

  /* Pointer tilt for the hero phone (desktop hover, touch drag). */
  const onStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !tiltRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = tiltRef.current;
      if (!el) return;
      el.style.setProperty('--rx', `${(-py * 16).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(px * 26).toFixed(2)}deg`);
      el.style.setProperty('--sheen', `${(px * 60).toFixed(1)}%`);
    });
  };
  const onStageLeave = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '6deg');
    el.style.setProperty('--ry', '-14deg');
    el.style.setProperty('--sheen', '0%');
  };
  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const navLinks: Array<[string, Localized]> = [
    ['#editions', T.nav.designs],
    ['#how', T.nav.how],
    ['#features', T.nav.features],
    ['#pricing', T.nav.pricing],
    ['#faq', T.nav.faq],
  ];

  const contactLinks: Array<[string, string]> = [
    [`mailto:${LANDING_CONTACT.email}`, LANDING_CONTACT.email],
    ...(LANDING_CONTACT.telegram ? ([[LANDING_CONTACT.telegram, 'Telegram']] as Array<[string, string]>) : []),
    ...(LANDING_CONTACT.viber ? ([[LANDING_CONTACT.viber, 'Viber']] as Array<[string, string]>) : []),
    ...(LANDING_CONTACT.facebook ? ([[LANDING_CONTACT.facebook, 'Facebook']] as Array<[string, string]>) : []),
  ];

  return (
    <div className="lp" lang={lang} data-lang={lang}>
      {/* Navigation */}
      <header className="lp-nav" data-scrolled={scrolled || mobileOpen ? 'true' : 'false'}>
        <div className="lp-wrap lp-nav__bar">
          <a
            href="/"
            className="lp-brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
          >
            <span className="lp-brand__name">Arbitra</span>
            <span className="lp-brand__tag">Invitations</span>
          </a>

          <nav className="lp-nav__links" aria-label="Primary">
            {navLinks.map(([href, label]) => (
              <a key={href} href={href}>
                {t(label)}
              </a>
            ))}
          </nav>

          <div className="lp-nav__right">
            <div className="lp-lang" role="group" aria-label="Language">
              <button type="button" aria-pressed={lang === 'en'} onClick={() => chooseLang('en')} lang="en">
                EN
              </button>
              <button type="button" aria-pressed={lang === 'my'} onClick={() => chooseLang('my')} lang="my">
                မြန်မာ
              </button>
            </div>
            {!verifiedUser && (
              <button type="button" className="lp-nav__text" onClick={onOpenAuth}>
                {user ? t(T.nav.verify) : t(T.nav.signIn)}
              </button>
            )}
            {user && (
              <button type="button" className="lp-nav__text" onClick={onSignOut}>
                {t(T.nav.signOut)}
              </button>
            )}
            <button type="button" className="lp-btn lp-btn--primary lp-nav__cta" onClick={primaryAction}>
              {primaryLabel}
            </button>
            <button
              type="button"
              className="lp-nav__menu"
              aria-expanded={mobileOpen}
              aria-controls="lp-sheet"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? t(T.nav.close) : t(T.nav.menu)}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="lp-sheet" id="lp-sheet">
            {navLinks.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMobileOpen(false)}>
                {t(label)}
              </a>
            ))}
            {!verifiedUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
              >
                {user ? t(T.nav.verify) : t(T.nav.signIn)}
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
              >
                {t(T.nav.signOut)}
              </button>
            )}
            <button
              type="button"
              className="lp-btn lp-btn--primary"
              onClick={() => {
                setMobileOpen(false);
                primaryAction();
              }}
            >
              {primaryLabel}
            </button>
          </div>
        )}
      </header>

      <main>
        {/* 1. Hero */}
        <section className="lp-hero">
          <div className="lp-wrap lp-hero__grid">
            <div>
              <Reveal noMotion={reduce}>
                <span className="lp-eyebrow">{t(T.hero.eyebrow)}</span>
              </Reveal>
              <Reveal noMotion={reduce} delay={70}>
                <h1 className="lp-h1" style={{ marginTop: '1.5rem' }}>
                  {lang === 'en' ? (
                    <>
                      Seal it once.
                      <br />
                      <em>Send one link.</em>
                    </>
                  ) : (
                    t(T.hero.title)
                  )}
                </h1>
              </Reveal>
              <Reveal noMotion={reduce} delay={140}>
                <p className="lp-lede" style={{ marginTop: '1.5rem' }}>
                  {t(T.hero.sub)}
                </p>
              </Reveal>
              <Reveal noMotion={reduce} delay={210}>
                <div className="lp-hero__actions">
                  <button type="button" className="lp-btn lp-btn--primary" onClick={primaryAction}>
                    {primaryLabel}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                  <button type="button" className="lp-link" onClick={() => onNavigate(demoPath(heroDesign, 'wedding'))}>
                    {t(T.cta.demo)}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
                <ul className="lp-trust">
                  {T.hero.trust.map((item) => (
                    <li key={item.en}>{t(item)}</li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <div
              className="lp-stage"
              onPointerMove={onStageMove}
              onPointerLeave={onStageLeave}
              onPointerCancel={onStageLeave}
            >
              <div className="lp-stage__glow" aria-hidden="true" />
              <div className={reduce ? '' : 'lp-float'}>
                <div className="lp-tilt" ref={tiltRef} style={reduce ? { transform: 'none' } : undefined}>
                  <button
                    type="button"
                    className="lp-phone"
                    onClick={() => onNavigate(demoPath(heroDesign, 'wedding'))}
                    aria-label={`${t(T.cta.openDemo)}: ${lang === 'my' ? heroMeta.nameMy : heroMeta.nameEn}`}
                  >
                    <span className="lp-screen" style={{ display: 'block' }}>
                      <MiniInvitation palette={heroPalette} event="wedding" lang={lang} showButton />
                      <span className="lp-screen__sheen" aria-hidden="true" />
                    </span>
                  </button>
                  <div className="lp-chip lp-chip--a" aria-hidden="true">
                    <b>RSVP</b>
                    U Kyaw Zin &amp; Family · 3 seats
                  </div>
                  <div className="lp-chip lp-chip--b" aria-hidden="true">
                    <b>{lang === 'my' ? 'လက်ဖွဲ့' : 'Wishing well'}</b>
                    KBZPay · Wave
                  </div>
                </div>
              </div>
              <div className="lp-swatches" role="group" aria-label="Preview design">
                {HERO_DESIGNS.map((id) => {
                  const m = catalog[id] || DESIGN_CATALOG[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      className="lp-swatch"
                      aria-pressed={heroDesign === id}
                      aria-label={lang === 'my' ? m.nameMy : m.nameEn}
                      onClick={() => setHeroDesign(id)}
                    >
                      <i style={{ background: m.palettes[0].accent }} />
                    </button>
                  );
                })}
              </div>
              <p className="lp-stage__hint">
                {t(T.hero.sample)} · {t(T.hero.tapHint)}
              </p>
            </div>
          </div>
        </section>

        {/* 2. How it works */}
        <section className="lp-section" id="how">
          <div className="lp-wrap">
            <Reveal noMotion={reduce}>
              <span className="lp-eyebrow">{t(T.steps.eyebrow)}</span>
              <h2 className="lp-h2" style={{ marginTop: '1.25rem', maxWidth: '20ch' }}>
                {t(T.steps.title)}
              </h2>
            </Reveal>
            <div className="lp-steps">
              {T.steps.items.map((step, i) => (
                <Reveal key={step.title.en} noMotion={reduce} delay={i * 90} className="lp-step">
                  <div className="lp-step__num" aria-hidden="true">
                    0{i + 1}
                  </div>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Design gallery */}
        <section className="lp-section" id="editions" style={{ paddingTop: 0 }}>
          <div className="lp-wrap">
            <div className="lp-gallery-head">
              <Reveal noMotion={reduce}>
                <span className="lp-eyebrow">
                  {t(T.gallery.eyebrow)} · {designIds.length}
                </span>
                <h2 className="lp-h2" style={{ marginTop: '1.25rem', maxWidth: '16ch' }}>
                  {t(T.gallery.title)}
                </h2>
                <p className="lp-lede" style={{ marginTop: '1rem' }}>
                  {t(T.gallery.sub)}
                </p>
              </Reveal>
              <div className="lp-chips" role="group" aria-label="Occasion">
                {EVENT_TYPES.map((type) => (
                  <button key={type} type="button" aria-pressed={eventType === type} onClick={() => setEventType(type)}>
                    {t(T.gallery.events[type as 'wedding'])}
                  </button>
                ))}
              </div>
            </div>

            {!designsReady && (
              <div className="lp-gallery-load">
                <InlinePaperLoader label={lang === 'my' ? 'ဒီဇိုင်းများ ဖွင့်နေသည်…' : 'Loading editions…'} />
              </div>
            )}
            <div className="lp-cards">
              {designIds.map((id, i) => {
                const meta = catalog[id];
                const palette = meta.palettes[0];
                const tier = tierOf(id);
                return (
                  <Reveal key={id} noMotion={reduce} delay={(i % 5) * 60}>
                    <button
                      type="button"
                      className="lp-card"
                      style={{ width: '100%' }}
                      onClick={() => onNavigate(demoPath(id))}
                      aria-label={`${t(T.cta.openDemo)}: ${lang === 'my' ? meta.nameMy || meta.nameEn : meta.nameEn}`}
                    >
                      <span className="lp-card__art" style={{ display: 'block' }}>
                        <span className="lp-card__tier">{t(T.gallery.tier[tier])}</span>
                        <MiniInvitation palette={palette} event={eventType} lang={lang} card />
                      </span>
                      <span>
                        <h3>{lang === 'my' ? meta.nameMy || meta.nameEn : meta.nameEn}</h3>
                        <p className="lp-card__ritual">{meta.ritualLabel}</p>
                      </span>
                      <span className="lp-card__open">
                        {t(T.cta.openDemo)}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </span>
                    </button>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Features */}
        <section className="lp-section" id="features" style={{ paddingTop: 0 }}>
          <div className="lp-wrap lp-features">
            <Reveal noMotion={reduce} className="lp-features__head">
              <span className="lp-eyebrow">{t(T.features.eyebrow)}</span>
              <h2 className="lp-h2" style={{ marginTop: '1.25rem', maxWidth: '14ch' }}>
                {t(T.features.title)}
              </h2>
            </Reveal>
            <ul className="lp-flist">
              {LANDING_FEATURES.map((f, i) => (
                <li key={f.id}>
                  <Reveal noMotion={reduce} delay={(i % 3) * 50} className="lp-frow">
                    <h3>{t(f.title)}</h3>
                    <p>{t(f.body)}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. Pricing */}
        <section className="lp-section lp-dark" id="pricing">
          <div className="lp-wrap">
            <Reveal noMotion={reduce}>
              <span className="lp-eyebrow">{t(T.pricing.eyebrow)}</span>
              <h2 className="lp-h2" style={{ marginTop: '1.25rem', color: '#fff', maxWidth: '16ch' }}>
                {t(T.pricing.title)}
              </h2>
              <p className="lp-lede" style={{ marginTop: '1rem' }}>
                {t(T.pricing.sub)}
              </p>
            </Reveal>
            <div className="lp-tiers">
              {(['basic', 'standard', 'premium'] as const).map((tier, i) => {
                const p = PLAN_DEFINITIONS[tier];
                const rec = tier === 'standard';
                const rows: Array<[Localized, string, boolean]> = [
                  [T.pricing.rows.designs, `${p.allowedDesigns.length}`, true],
                  [T.pricing.rows.photos, `${p.photoCap}`, true],
                  [T.pricing.rows.events, `${p.maxEvents}`, true],
                  [T.pricing.rows.rsvp, '', true],
                  [T.pricing.rows.well, '', p.wishingWell && p.musicAndVideo],
                  [T.pricing.rows.links, '', p.personalizedLinks],
                  [T.pricing.rows.seating, '', p.tableLookup],
                  [T.pricing.rows.csv, '', p.csvExport],
                  [T.pricing.rows.pdf, '', p.pdfKeepsake],
                ];
                return (
                  <Reveal key={tier} noMotion={reduce} delay={i * 80} className={`lp-tier ${rec ? 'lp-tier--rec' : ''}`}>
                    {rec && <span className="lp-tier__flag">{t(T.pricing.recommended)}</span>}
                    <span className="lp-tier__aud">{p.audience}</span>
                    <h3>{p.name}</h3>
                    <div className="lp-tier__price">
                      <b>{p.priceMmk.toLocaleString('en-US')}</b>
                      <span>MMK</span>
                    </div>
                    <ul>
                      {rows.map(([label, value, on]) => (
                        <li key={label.en} data-off={on ? 'false' : 'true'}>
                          {on ? <Check size={16} aria-hidden="true" /> : <Minus size={16} aria-hidden="true" />}
                          <span>
                            {value ? `${t(label)}: ${value}` : t(label)}
                            <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                              {' '}
                              ({on ? t(T.pricing.yes) : t(T.pricing.no)})
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className={`lp-btn ${rec ? 'lp-btn--primary' : 'lp-btn--outline-light'}`}
                      onClick={primaryAction}
                    >
                      {user ? primaryLabel : t(T.pricing.start)}
                    </button>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Testimonials (only when real quotes exist) + FAQ */}
        {LANDING_TESTIMONIALS.length > 0 && (
          <section className="lp-section" id="kind-words">
            <div className="lp-wrap">
              <Reveal noMotion={reduce}>
                <span className="lp-eyebrow">{t(T.testimonials.eyebrow)}</span>
                <h2 className="lp-h2" style={{ marginTop: '1.25rem', maxWidth: '18ch' }}>
                  {t(T.testimonials.title)}
                </h2>
              </Reveal>
              <div className="lp-quotes">
                {LANDING_TESTIMONIALS.map((q, i) => (
                  <Reveal key={q.names.en + i} noMotion={reduce} delay={i * 80}>
                    <figure className="lp-quote">
                      <blockquote>{t(q.quote)}</blockquote>
                      <figcaption>
                        <b>{t(q.names)}</b>
                        {q.detail && t(q.detail)}
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="lp-section" id="faq">
          <div className="lp-wrap lp-faq">
            <Reveal noMotion={reduce}>
              <span className="lp-eyebrow">{t(T.faq.eyebrow)}</span>
              <h2 className="lp-h2" style={{ marginTop: '1.25rem', maxWidth: '12ch' }}>
                {t(T.faq.title)}
              </h2>
            </Reveal>
            <div className="lp-acc">
              {LANDING_FAQS.map((item) => {
                const open = openFaq === item.id;
                return (
                  <div className="lp-acc__item" key={item.id}>
                    <h3 style={{ margin: 0 }}>
                      <button
                        type="button"
                        className="lp-acc__q"
                        aria-expanded={open}
                        aria-controls={`faq-${item.id}`}
                        id={`faq-btn-${item.id}`}
                        onClick={() => setOpenFaq(open ? null : item.id)}
                      >
                        <span>{t(item.q)}</span>
                        <ChevronDown size={20} aria-hidden="true" />
                      </button>
                    </h3>
                    <div
                      className="lp-acc__a"
                      data-open={open ? 'true' : 'false'}
                      id={`faq-${item.id}`}
                      role="region"
                      aria-labelledby={`faq-btn-${item.id}`}
                    >
                      <div>
                        <p>{t(item.a)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Final CTA */}
        <section className="lp-section lp-dark lp-final">
          <div className="lp-wrap">
            <Reveal noMotion={reduce}>
              <span className="lp-eyebrow">Arbitra Invitations</span>
              <h2 className="lp-h2">{t(T.final.title)}</h2>
              <p className="lp-lede">{t(T.final.sub)}</p>
              <div className="lp-final__actions">
                <button type="button" className="lp-btn lp-btn--light" onClick={primaryAction}>
                  {primaryLabel}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="lp-btn lp-btn--outline-light"
                  onClick={() => onNavigate(demoPath('shwe-maroon', 'wedding'))}
                >
                  {t(T.cta.demo)}
                </button>
              </div>
              <p style={{ marginTop: '2.5rem', fontSize: '0.8125rem', opacity: 0.7 }}>{t(T.final.talk)}</p>
              <div className="lp-contact">
                {contactLinks.map(([href, label]) => (
                  <a key={href} href={href} rel="noopener noreferrer" target={href.startsWith('mailto:') ? undefined : '_blank'}>
                    {label}
                  </a>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer__top">
            <div>
              <p className="lp-footer__brand" style={{ margin: 0 }}>
                Invitations by Arbitra
              </p>
              <p style={{ margin: '0.35rem 0 0' }}>{t(T.footer.tagline)}</p>
            </div>
            <div className="lp-footer__links" style={{ marginTop: 0 }}>
              <a href={LANDING_CONTACT.website}>arbitra.asia</a>
              <a href={`mailto:${LANDING_CONTACT.email}`}>{LANDING_CONTACT.email}</a>
            </div>
          </div>
          <div className="lp-footer__links">
            <button type="button" onClick={() => onNavigate('/terms')}>
              {t(T.footer.terms)}
            </button>
            <button type="button" onClick={() => onNavigate('/privacy')}>
              {t(T.footer.privacy)}
            </button>
            <button type="button" onClick={() => onNavigate('/cookies')}>
              {t(T.footer.cookies)}
            </button>
            <button type="button" onClick={() => onNavigate('/legal')}>
              {t(T.footer.legal)}
            </button>
            <button type="button" onClick={openCookiePreferencesDialog}>
              {t(T.footer.cookiePrefs)}
            </button>
          </div>
          <p style={{ margin: '1rem 0 0', opacity: 0.8 }}>{t(T.footer.retention)}</p>
        </div>
      </footer>
    </div>
  );
};
