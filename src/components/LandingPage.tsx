import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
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
import { resolveEventCopy } from '../utils/eventCopy';
import { getEditionShowcasePhoto } from '../data/weddingStockImages';
import { fetchPublishedDesigns } from '../services/firestoreService';
import { EditorialPhoto } from './invitations/EditorialPhoto';
import { MonogramCrest, ShowcaseCardDecorations } from './invitations/Ornaments';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

const EVENT_SHOWCASES: Array<{
  type: EventType;
  label: string;
  labelMy: string;
  blurb: string;
  demoPath: string;
  accent: 'purple' | 'cyan';
}> = [
  {
    type: 'wedding',
    label: 'Weddings',
    labelMy: 'မင်္ဂလာပွဲ',
    blurb: 'Bilingual ceremonies, lunar dates, and keepsake RSVPs.',
    demoPath: '/shwe-aung-may',
    accent: 'purple',
  },
  {
    type: 'birthday',
    label: 'Birthdays',
    labelMy: 'မွေးနေ့',
    blurb: 'Warm single-host stories with photo grids and wishes.',
    demoPath: '/birthday-thiri',
    accent: 'cyan',
  },
  {
    type: 'party',
    label: 'Parties',
    labelMy: 'ပါတီ',
    blurb: 'Night-out energy, playlists, and table lookup for guests.',
    demoPath: '/party-inya',
    accent: 'purple',
  },
  {
    type: 'corporate',
    label: 'Corporate',
    labelMy: 'ကော်ပိုရိတ်',
    blurb: 'Launch nights, town halls, and polished guest flows.',
    demoPath: '/shwe-aung-may',
    accent: 'cyan',
  },
];

const MARQUEE_ITEMS = [
  'Weddings',
  'Birthdays',
  'Parties',
  'Corporate',
  'General Events',
  'မြန်မာ + English',
  'Live RSVPs',
  'KBZPay / Wave',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  user,
  isAdmin,
  onOpenAuth,
  onNavigate,
  onSignOut,
}) => {
  const [featuredDesign, setFeaturedDesign] = useState<DesignId>('shwe-maroon');
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPublishedDesigns().then((list) => {
      if (!cancelled) setCustomDesigns(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const catalogMap = useMemo(() => mergeDesignCatalog(customDesigns), [customDesigns]);
  const allDesignIds = useMemo(() => Object.keys(catalogMap), [catalogMap]);

  const featuredMeta = catalogMap[featuredDesign] || DESIGN_CATALOG['shwe-maroon'];
  const featuredPalette = featuredMeta.palettes[0];
  const featuredDemo =
    DEMO_INVITATIONS[featuredDesign as BuiltinDesignId] || DEMO_INVITATIONS['shwe-maroon'];
  const featuredCopy = resolveEventCopy(featuredDemo, 'en');
  const featuredCopyMy = resolveEventCopy(featuredDemo, 'my');

  const getDemoPath = (id: string) => {
    const meta = catalogMap[id] || DESIGN_CATALOG['shwe-maroon'];
    return meta.isCustom ? `/${meta.demoSlug}?design=${meta.id}` : `/${meta.demoSlug}`;
  };

  const primaryAction = () => {
    if (!user) {
      onOpenAuth();
    } else if (isAdmin) {
      onNavigate('/admin');
    } else {
      onNavigate('/dashboard');
    }
  };

  const primaryLabel = !user ? 'Start free' : isAdmin ? 'Admin Console' : 'Open Studio';
  const stageRadius = getRadiusClass(featuredPalette.borderRadius);
  const stageShadow = getShadowClass(featuredPalette.shadowPreset);
  const stageDisplayFont = getDisplayFontClass(featuredPalette.displayFont);
  const stageBackdrop = getAmbientBackdropStyle(featuredPalette);
  const glassTray = getGlassTileStyle(featuredPalette);

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body overflow-x-hidden">
      <div className="landing-noise" aria-hidden />

      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="mx-auto max-w-[1400px] flex items-center justify-between px-6 md:px-10 py-5">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-3 font-arbitra-display text-lg tracking-tight"
          >
            <span className="relative w-9 h-9 rounded-xl overflow-hidden p-[1.5px] bg-gradient-to-br from-[rgb(var(--purple))] to-[rgb(var(--cyan))] shadow-sm">
              <img
                src="/assets/aistudio/arbitra-mark.png"
                alt=""
                className="w-full h-full object-cover rounded-[10px] bg-[#0b0f18]"
              />
            </span>
            <span className="font-bold text-[rgb(var(--fg))]">
              Arbitra<span className="text-[rgb(var(--purple))]">.</span>
              <span className="hidden sm:inline font-normal text-[rgb(var(--fg)/55%)] text-sm ml-1.5 tracking-normal">
                Invitations
              </span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 font-arbitra-label text-[10px] text-[rgb(var(--fg)/70%)]">
            <a href="#events" className="hover:text-[rgb(var(--fg))] transition-colors">
              Events
            </a>
            <a href="#designs" className="hover:text-[rgb(var(--fg))] transition-colors">
              Designs
            </a>
            <a href="#studio" className="hover:text-[rgb(var(--fg))] transition-colors">
              Studio
            </a>
            <a href="#pricing" className="hover:text-[rgb(var(--fg))] transition-colors">
              Pricing
            </a>
            {user && (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="hover:text-[rgb(var(--fg))] transition-colors cursor-pointer"
              >
                Dashboard
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <button type="button" onClick={primaryAction} className="landing-btn-primary hidden md:inline-flex items-center">
              {primaryLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="md:hidden font-arbitra-label text-[10px] flex items-center gap-3 text-[rgb(var(--fg)/80%)]"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle menu"
            >
              <span>{mobileOpen ? 'Close' : 'Menu'}</span>
              <span className="w-8 h-px bg-[rgb(var(--fg)/70%)]" />
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden mx-6 mb-4 rounded-2xl landing-glass p-5 space-y-4">
            {[
              ['#events', 'Events'],
              ['#designs', 'Designs'],
              ['#studio', 'Studio'],
              ['#pricing', 'Pricing'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="block font-arbitra-display text-2xl tracking-tight"
              >
                {label}
              </a>
            ))}
            <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex w-full justify-center">
              {primaryLabel}
            </button>
          </div>
        )}
      </header>

      {/* Hero — one composition, brand-first, full-bleed product visual (Arbitra atmosphere) */}
      <section className="relative min-h-[100svh] flex items-end md:items-center overflow-hidden">
        <div className="absolute inset-0">
          <EditorialPhoto
            src={getEditionShowcasePhoto(featuredDesign).src}
            alt=""
            accent="#C59FD2"
            fallbackTitle="Invitations By Arbitra"
            className="absolute inset-0 h-full w-full"
            imgClassName="h-full w-full object-cover object-[center_30%] scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080b12] via-[#080b12]/82 to-[#080b12]/28" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-transparent to-[#080b12]/55" />
          <div className="landing-blob w-[420px] h-[420px] -top-24 -left-16 opacity-30" style={{ background: 'rgb(var(--purple))' }} />
          <div className="landing-blob w-[360px] h-[360px] bottom-0 -right-10 opacity-22" style={{ background: 'rgb(var(--cyan))', animationDelay: '2s' }} />
          <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <defs>
              <pattern id="landing-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#landing-grid)" />
          </svg>
          <img
            src="/assets/aistudio/arbitra-mark.png"
            alt=""
            className="pointer-events-none absolute right-[6%] top-1/2 hidden lg:block w-56 h-56 xl:w-72 xl:h-72 -translate-y-1/2 object-contain opacity-[0.18]"
          />
        </div>

        <div className="relative z-10 w-full max-w-[1400px] mx-auto px-6 md:px-10 pt-32 pb-20 md:pb-28">
          <div className="max-w-2xl space-y-7">
            <p className="font-arbitra-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
              Invitations By Arbitra<span className="text-[rgb(var(--purple))]">.</span>
            </p>
            <h1 className="font-arbitra-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.02] tracking-tight text-balance">
              Digital invitations for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))]">
                every celebration
              </span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl leading-relaxed text-[rgb(var(--fg)/72%)] max-w-xl">
              Weddings, birthdays, parties, and corporate nights — bilingual Burmese &amp; English, live RSVPs, crafted in Yangon.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex">
                {primaryLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a href="#events" className="landing-btn-secondary inline-flex">
                See event types
              </a>
            </div>
            {user && (
              <p className="text-xs text-[rgb(var(--fg)/45%)] pt-1">
                Signed in as {user.email} ·{' '}
                <button type="button" onClick={onSignOut} className="underline hover:text-white cursor-pointer">
                  Sign out
                </button>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="relative z-10 border-y border-[rgb(var(--line)/8%)] py-5 overflow-hidden bg-[rgb(var(--bg))]">
        <div className="landing-marquee-track font-arbitra-display text-2xl md:text-3xl text-[rgb(var(--fg)/22%)]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <React.Fragment key={`${item}-${i}`}>
              <span>{item}</span>
              <span className={i % 2 === 0 ? 'text-[rgb(var(--purple))]' : 'text-[rgb(var(--cyan))]'}>✺</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Event types */}
      <section id="events" className="relative z-10 py-24 md:py-32 px-6 md:px-10">
        <div className="max-w-[1400px] mx-auto">
          <div className="max-w-2xl mb-14">
            <p className="font-arbitra-label text-[11px] text-[rgb(var(--fg)/55%)] mb-3">01 — Events</p>
            <h2 className="font-arbitra-display text-3xl md:text-5xl tracking-tight leading-[1.05]">
              Not just weddings. <span className="text-[rgb(var(--cyan))]">Any gathering.</span>
            </h2>
            <p className="mt-4 text-[rgb(var(--fg)/60%)] text-base md:text-lg leading-relaxed">
              Pick an event type, dress it in a design edition, and share a guest link that feels personal on every phone.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {EVENT_SHOWCASES.map((event, index) => (
              <button
                key={event.type}
                type="button"
                onClick={() => onNavigate(event.demoPath)}
                className="group text-left landing-glass rounded-2xl p-7 min-h-[240px] flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <span className="font-arbitra-display text-5xl text-[rgb(var(--fg)/12%)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className={event.accent === 'purple' ? 'text-[rgb(var(--purple))]' : 'text-[rgb(var(--cyan))]'}>
                    ✺
                  </span>
                </div>
                <div>
                  <h3 className="font-arbitra-display text-2xl tracking-tight">{event.label}</h3>
                  <p className="mt-1 text-sm my-prose text-[rgb(var(--fg)/45%)]">{event.labelMy}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[rgb(var(--fg)/55%)]">{event.blurb}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[rgb(var(--purple))] group-hover:gap-3 transition-all">
                    Open demo <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Designs */}
      <section id="designs" className="relative z-10 py-24 md:py-32 px-6 md:px-10 border-t border-[rgb(var(--line)/8%)]">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start mb-12">
            <div className="lg:col-span-5">
              <p className="font-arbitra-label text-[11px] text-[rgb(var(--fg)/55%)] mb-3">02 — Designs</p>
              <h2 className="font-arbitra-display text-3xl md:text-5xl tracking-tight leading-[1.05]">
                Frosted glass editions, tuned live.
              </h2>
              <p className="mt-4 text-[rgb(var(--fg)/60%)] leading-relaxed">
                {allDesignIds.length} curated atmospheres — silk gradients, metallic rims, optional Kanote borders — ready for any event type.
              </p>
            </div>

            <div className="lg:col-span-7 landing-glass rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap gap-2 mb-5">
                {allDesignIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFeaturedDesign(id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      featuredDesign === id
                        ? 'bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))] text-white'
                        : 'bg-[rgb(var(--fg)/6%)] text-[rgb(var(--fg)/70%)] border border-[rgb(var(--fg)/10%)] hover:border-[rgb(var(--purple)/40%)]'
                    }`}
                  >
                    {catalogMap[id].nameEn.split('&')[0].trim()}
                  </button>
                ))}
              </div>

              <div
                className={`relative p-5 sm:p-7 overflow-hidden border ${stageRadius}`}
                style={{
                  ...stageBackdrop,
                  borderColor: `${featuredPalette.accent}55`,
                }}
              >
                <ShowcaseCardDecorations designId={featuredDesign} palette={featuredPalette} />
                <div
                  className={`relative z-10 border p-6 sm:p-8 flex flex-col items-center text-center overflow-hidden ${stageRadius} ${stageShadow}`}
                  style={glassTray}
                >
                  <EditorialPhoto
                    src={getEditionShowcasePhoto(featuredDesign).src}
                    alt={getEditionShowcasePhoto(featuredDesign).alt}
                    accent={featuredPalette.accent}
                    fallbackTitle={featuredCopy.headline}
                    className={`w-full h-44 sm:h-52 mb-5 ${stageRadius}`}
                  />
                  <MonogramCrest
                    letters={featuredCopy.monogram}
                    designId={featuredDesign}
                    palette={featuredPalette}
                    size={72}
                  />
                  <p className="mt-3 text-xs uppercase tracking-[0.2em]" style={{ color: featuredPalette.muted }}>
                    {featuredMeta.ritualLabel}
                  </p>
                  <h3
                    className={`mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight ${stageDisplayFont}`}
                    style={{ color: featuredPalette.text }}
                  >
                    {featuredCopy.mode === 'pair' ? (
                      <>
                        {featuredCopy.primaryName}{' '}
                        <span style={{ color: featuredPalette.accent }}>&amp;</span>{' '}
                        {featuredCopy.secondaryName}
                      </>
                    ) : (
                      featuredCopy.headline
                    )}
                  </h3>
                  <p className="mt-1 text-sm my-prose" style={{ color: featuredPalette.muted }}>
                    {featuredCopyMy.mode === 'pair'
                      ? `${featuredCopyMy.primaryName} နှင့် ${featuredCopyMy.secondaryName}`
                      : featuredCopyMy.headline}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(getDemoPath(featuredDesign))}
                    className={`mt-5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer ${stageRadius}`}
                    style={{
                      backgroundColor: featuredPalette.accent,
                      color: featuredPalette.accentText,
                      boxShadow: `0 6px 20px -4px ${featuredPalette.accent}66`,
                    }}
                  >
                    Launch live demo
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {allDesignIds.map((id) => {
              const meta = catalogMap[id];
              const p = meta.palettes[0];
              const cardRadius = getRadiusClass(p.borderRadius);
              const cardShadow = getShadowClass(p.shadowPreset);
              const cardDisplayFont = getDisplayFontClass(p.displayFont);
              const cardBackdrop = getAmbientBackdropStyle(p);
              const tray = getGlassTileStyle(p);

              return (
                <article
                  key={id}
                  className={`relative border p-4 overflow-hidden flex flex-col justify-between min-h-[360px] ${cardRadius} ${cardShadow}`}
                  style={{
                    ...cardBackdrop,
                    borderColor: `${p.accent}66`,
                  }}
                >
                  <ShowcaseCardDecorations designId={id} palette={p} />
                  <div className="relative z-10 space-y-4">
                    <EditorialPhoto
                      src={getEditionShowcasePhoto(id).src}
                      alt={meta.nameEn}
                      accent={p.accent}
                      fallbackTitle={meta.nameEn}
                      className={`w-full h-40 ${cardRadius}`}
                      imgClassName="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                    />
                    <div className="text-center px-2">
                      <h3 className={`text-xl font-bold tracking-tight ${cardDisplayFont}`} style={{ color: p.text }}>
                        {meta.nameEn}
                      </h3>
                      <p className="mt-1 text-xs my-prose" style={{ color: p.muted }}>
                        {meta.nameMy}
                      </p>
                    </div>
                  </div>
                  <div className={`relative z-10 border p-4 mt-4 space-y-3 ${cardRadius}`} style={tray}>
                    <p className="text-xs font-semibold" style={{ color: p.accent }}>
                      {meta.ritualLabel}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate(getDemoPath(id))}
                      className={`w-full min-h-[42px] px-4 py-2 text-xs font-semibold uppercase tracking-wider cursor-pointer ${cardRadius}`}
                      style={{
                        backgroundColor: p.accent,
                        color: p.accentText,
                        boxShadow: `0 6px 18px -4px ${p.accent}66`,
                      }}
                    >
                      Launch live demo
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Studio */}
      <section id="studio" className="relative z-10 py-24 md:py-32 px-6 md:px-10 border-t border-[rgb(var(--line)/8%)] overflow-hidden">
        <div className="landing-blob w-[420px] h-[420px] -top-20 right-0 opacity-25" style={{ background: 'rgb(var(--purple))' }} />
        <div className="max-w-[1400px] mx-auto relative">
          <div className="max-w-2xl mb-14">
            <p className="font-arbitra-label text-[11px] text-[rgb(var(--fg)/55%)] mb-3">03 — Studio</p>
            <h2 className="font-arbitra-display text-3xl md:text-5xl tracking-tight leading-[1.05]">
              Built for hosts who need <span className="text-[rgb(var(--purple))]">control</span>, not clutter.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Event-aware studio',
                body: 'Switch wedding, birthday, party, or corporate and the copy fields, sections, and guest experience adapt with you.',
              },
              {
                title: 'Guest links & RSVPs',
                body: 'Personalized ?g= links, ceremony filters, table lookup, and moderated wishing wells that export cleanly.',
              },
              {
                title: 'Myanmar payment ready',
                body: 'KBZPay and Wave QR, bilingual Burmese honorifics, lunar dates when you need them — skip when you do not.',
              },
            ].map((item, i) => (
              <div key={item.title} className="landing-glass rounded-2xl p-7 space-y-4">
                <span className="font-arbitra-display text-4xl text-[rgb(var(--fg)/15%)]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-arbitra-display text-xl tracking-tight">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[rgb(var(--fg)/55%)]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative z-10 py-24 md:py-32 px-6 md:px-10 border-t border-[rgb(var(--line)/8%)]">
        <div className="max-w-[1400px] mx-auto">
          <div className="max-w-2xl mb-14">
            <p className="font-arbitra-label text-[11px] text-[rgb(var(--fg)/55%)] mb-3">04 — Pricing</p>
            <h2 className="font-arbitra-display text-3xl md:text-5xl tracking-tight leading-[1.05]">
              Transparent MMK packages.
            </h2>
            <p className="mt-4 text-[rgb(var(--fg)/60%)] leading-relaxed">
              One-time setup. No monthly guest fees. Provisioned by Arbitra in under a minute.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(['basic', 'standard', 'premium'] as const).map((tier) => {
              const p = PLAN_DEFINITIONS[tier];
              const highlight = tier === 'standard';
              return (
                <div
                  key={tier}
                  className={`rounded-2xl p-7 flex flex-col justify-between landing-glass ${
                    highlight ? 'ring-1 ring-[rgb(var(--purple)/55%)]' : ''
                  }`}
                >
                  <div>
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">{p.audience}</p>
                    <h3 className="mt-3 font-arbitra-display text-2xl tracking-tight">{p.name}</h3>
                    <p className="mt-4 text-3xl font-bold tabular-nums bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))] text-transparent bg-clip-text">
                      {formatMmk(p.priceMmk)}
                    </p>
                    <ul className="mt-7 space-y-2.5 text-sm text-[rgb(var(--fg)/65%)]">
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[rgb(var(--cyan))] shrink-0" />
                        <span>
                          {tier === 'basic'
                            ? '1 flagship edition'
                            : `All ${allDesignIds.length} editions + custom palettes`}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[rgb(var(--cyan))] shrink-0" />
                        <span className="tabular-nums">Up to {p.photoCap} compressed WebP photos</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[rgb(var(--cyan))] shrink-0" />
                        <span className="tabular-nums">
                          Up to {p.maxEvents} venue{p.maxEvents > 1 ? 's' : ''}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[rgb(var(--cyan))] shrink-0" />
                        <span>
                          {p.wishingWell ? 'Wishing Well + music & video' : 'Bilingual RSVP & KBZPay/Wave QR'}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[rgb(var(--cyan))] shrink-0" />
                        <span>
                          {p.pdfKeepsake
                            ? 'CSV export + PDF keepsake book'
                            : p.csvExport
                              ? 'Personalized links + CSV export'
                              : 'Shared invitation URL'}
                        </span>
                      </li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={primaryAction}
                    className={`mt-8 inline-flex w-full justify-center ${
                      highlight ? 'landing-btn-primary' : 'landing-btn-secondary'
                    }`}
                  >
                    {user ? 'Open workspace' : 'Sign in to get started'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[rgb(var(--line)/8%)] py-10 px-6 md:px-10">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="w-8 h-8 rounded-lg object-cover" />
            <div>
              <p className="font-arbitra-display font-bold tracking-tight">
                Arbitra<span className="text-[rgb(var(--purple))]">.</span> Invitations
              </p>
              <p className="text-xs text-[rgb(var(--fg)/45%)] mt-0.5">Yangon, Myanmar</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[rgb(var(--fg)/50%)]">
            <a href="https://arbitra.asia" className="hover:text-[rgb(var(--purple))] transition-colors">
              arbitra.asia
            </a>
            <span>invitations.arbitra.asia</span>
            <a href="mailto:arbitra.co@gmail.com" className="hover:text-[rgb(var(--cyan))] transition-colors">
              arbitra.co@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
