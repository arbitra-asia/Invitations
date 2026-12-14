import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Moon, Sun } from 'lucide-react';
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
import { getEditionShowcasePhoto } from '../data/weddingStockImages';
import { fetchPublishedDesigns } from '../services/firestoreService';
import { EditorialPhoto } from './invitations/EditorialPhoto';
import { ShowcaseCardDecorations } from './invitations/Ornaments';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

type LandingTheme = 'light' | 'dark';

const THEME_KEY = 'arbitra-invitations-landing-theme';

const EVENT_SHOWCASES: Array<{
  type: EventType;
  label: string;
  blurb: string;
  demoPath: string;
  photoDesign: DesignId;
}> = [
  {
    type: 'wedding',
    label: 'Weddings',
    blurb: 'Bilingual invites with RSVP and wishing well.',
    demoPath: '/shwe-aung-may',
    photoDesign: 'shwe-maroon',
  },
  {
    type: 'birthday',
    label: 'Birthdays',
    blurb: 'Warm stories, photos, and guest wishes.',
    demoPath: '/birthday-thiri',
    photoDesign: 'ivory-rosegold',
  },
  {
    type: 'party',
    label: 'Parties',
    blurb: 'Share the night with a clean guest link.',
    demoPath: '/party-inya',
    photoDesign: 'noir-deco',
  },
  {
    type: 'corporate',
    label: 'Corporate',
    blurb: 'Launch nights and polished guest flows.',
    demoPath: '/corporate-horizon',
    photoDesign: 'midnight-silver',
  },
];

const DESIGN_EVENT_FILTERS: Array<{ type: EventType; label: string }> = [
  { type: 'wedding', label: 'Wedding' },
  { type: 'birthday', label: 'Birthday' },
  { type: 'party', label: 'Party' },
  { type: 'corporate', label: 'Corporate' },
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
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<LandingTheme>('light');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') setTheme(saved);
    } catch {
      /* ignore */
    }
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
  const featuredCopy = resolveEventCopy(featuredDemo, 'en');

  const getDemoPath = (id: string, eventType: EventType = featuredEventType) => {
    const meta = catalogMap[id] || DESIGN_CATALOG['shwe-maroon'];
    if (eventType === 'wedding') {
      return meta.isCustom ? `/${meta.demoSlug}?design=${meta.id}` : `/${meta.demoSlug}`;
    }
    return eventDemoPath(eventType, id, Boolean(meta.isCustom));
  };

  const primaryAction = () => {
    if (isAdmin && user) {
      onNavigate('/admin');
      return;
    }
    onNavigate('/create');
  };

  const primaryLabel = isAdmin && user ? 'Admin Console' : 'Create invitation';
  const stageRadius = getRadiusClass(featuredPalette.borderRadius);
  const stageShadow = getShadowClass(featuredPalette.shadowPreset);
  const stageDisplayFont = getDisplayFontClass(featuredPalette.displayFont);
  const stageBackdrop = getAmbientBackdropStyle(featuredPalette);
  const glassTray = getGlassTileStyle(featuredPalette);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body overflow-x-hidden" data-theme={theme}>
      <header className="fixed top-0 left-0 right-0 z-50" style={{ background: `rgb(var(--header-bg))`, backdropFilter: 'blur(14px)' }}>
        <div className="mx-auto max-w-[1200px] flex items-center justify-between px-5 md:px-8 py-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-2.5 font-arbitra-display text-lg tracking-tight"
          >
            <span className="relative w-8 h-8 rounded-lg overflow-hidden p-[1.5px] bg-gradient-to-br from-[rgb(var(--purple))] to-[rgb(var(--cyan))]">
              <img
                src="/assets/aistudio/arbitra-mark.png"
                alt=""
                className="w-full h-full object-cover rounded-[7px] bg-white"
              />
            </span>
            <span className="font-bold">
              Arbitra<span className="text-[rgb(var(--purple))]">.</span>
              <span className="hidden sm:inline font-normal text-[rgb(var(--muted))] text-sm ml-1.5 tracking-normal">
                Invitations
              </span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 font-arbitra-label text-[10px] text-[rgb(var(--muted))]">
            <a href="#events" className="hover:text-[rgb(var(--fg))] transition-colors">
              Events
            </a>
            <a href="#designs" className="hover:text-[rgb(var(--fg))] transition-colors">
              Designs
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

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              className="landing-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            >
              <span className="knob">
                {theme === 'light' ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              </span>
            </button>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-sm font-semibold text-[rgb(var(--fg))] cursor-pointer"
              >
                Sign in
              </button>
            )}
            <button type="button" onClick={primaryAction} className="landing-btn-primary hidden md:inline-flex items-center">
              {primaryLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="md:hidden font-arbitra-label text-[10px] flex items-center gap-2 text-[rgb(var(--muted))]"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle menu"
            >
              <span>{mobileOpen ? 'Close' : 'Menu'}</span>
              <span className="w-7 h-px bg-[rgb(var(--fg)/50%)]" />
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="md:hidden mx-5 mb-4 rounded-2xl landing-glass p-5 space-y-4"
            style={{ background: 'rgb(var(--card))', backdropFilter: 'none' }}
          >
            {[
              ['#events', 'Events'],
              ['#designs', 'Designs'],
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
            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('/dashboard');
                }}
                className="block font-arbitra-display text-2xl tracking-tight cursor-pointer"
              >
                Studio
              </button>
            )}
            {!user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="block font-arbitra-display text-2xl tracking-tight cursor-pointer"
              >
                Sign in
              </button>
            )}
            <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex w-full justify-center">
              {primaryLabel}
            </button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative min-h-[100svh] flex items-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="landing-blob w-[420px] h-[420px] -top-24 -left-16" style={{ background: 'rgb(var(--purple))' }} />
          <div className="landing-blob w-[340px] h-[340px] bottom-0 right-0" style={{ background: 'rgb(var(--cyan))', animationDelay: '2s' }} />
          <svg className="absolute inset-0 w-full h-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <defs>
              <pattern id="landing-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#landing-grid)" />
          </svg>
        </div>

        <div className="relative z-10 w-full max-w-[1200px] mx-auto px-5 md:px-8 pt-28 pb-16 md:pt-32 md:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="font-arbitra-display text-2xl sm:text-3xl font-bold tracking-tight">
                Invitations By Arbitra<span className="text-[rgb(var(--purple))]">.</span>
              </p>
              <h1 className="font-arbitra-display text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-balance">
                Beautiful invites for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))]">
                  every gathering
                </span>
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-[rgb(var(--muted))] max-w-md">
                Share a guest link in Burmese &amp; English. Collect RSVPs. Done in minutes.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex">
                  {primaryLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!user && (
                  <button type="button" onClick={onOpenAuth} className="landing-btn-secondary inline-flex">
                    Sign in
                  </button>
                )}
                <a href="#designs" className="landing-btn-secondary inline-flex">
                  Browse demos
                </a>
              </div>
              {user && (
                <p className="text-xs text-[rgb(var(--muted))]">
                  Signed in as {user.email} ·{' '}
                  <button type="button" onClick={onSignOut} className="underline hover:text-[rgb(var(--fg))] cursor-pointer">
                    Sign out
                  </button>
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <EditorialPhoto
                  src={getEditionShowcasePhoto(featuredDesign).src}
                  alt="Invitation preview"
                  accent="#8C54A3"
                  fallbackTitle="Invitations By Arbitra"
                  className="w-full h-[340px] sm:h-[420px] lg:h-[480px] rounded-[1.5rem]"
                  imgClassName="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgb(var(--bg))] via-transparent to-transparent opacity-70" />
                <div className="absolute bottom-5 left-5 right-5 landing-glass rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Live demo</p>
                    <p className="font-arbitra-display text-lg tracking-tight mt-1">
                      {featuredCopy.mode === 'pair'
                        ? `${featuredCopy.primaryName} & ${featuredCopy.secondaryName}`
                        : featuredCopy.headline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(getDemoPath(featuredDesign))}
                    className="landing-btn-primary inline-flex shrink-0"
                  >
                    Open
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Events */}
      <section id="events" className="relative z-10 py-20 md:py-24 px-5 md:px-8 border-t" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
        <div className="max-w-[1200px] mx-auto">
          <div className="max-w-xl mb-12">
            <p className="font-arbitra-label text-[11px] text-[rgb(var(--muted))] mb-2">Events</p>
            <h2 className="font-arbitra-display text-3xl md:text-4xl tracking-tight">
              One studio. Four celebration types.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
            {EVENT_SHOWCASES.map((event, index) => {
              const photo = getEditionShowcasePhoto(event.photoDesign);
              return (
                <button
                  key={event.type}
                  type="button"
                  onClick={() => onNavigate(event.demoPath)}
                  className="group grid grid-cols-[112px_1fr] sm:grid-cols-[140px_1fr] gap-5 text-left items-stretch cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-xl min-h-[112px] sm:min-h-[132px]">
                    <EditorialPhoto
                      src={photo.src}
                      alt={event.label}
                      accent="#8C54A3"
                      fallbackTitle={event.label}
                      className="absolute inset-0 h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="flex flex-col justify-center border-b pb-5" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-arbitra-display text-2xl tracking-tight">{event.label}</h3>
                      <span className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[rgb(var(--muted))] max-w-sm">{event.blurb}</p>
                    <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[rgb(var(--purple))] group-hover:gap-3 transition-all">
                      Open demo <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Designs */}
      <section id="designs" className="relative z-10 py-20 md:py-24 px-5 md:px-8" style={{ background: 'rgb(var(--soft))' }}>
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <p className="font-arbitra-label text-[11px] text-[rgb(var(--muted))] mb-2">Designs</p>
              <h2 className="font-arbitra-display text-3xl md:text-4xl tracking-tight">
                Pick a look. Preview any celebration.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(getDemoPath(featuredDesign))}
              className="landing-btn-secondary inline-flex self-start md:self-auto"
            >
              Open selected demo
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            {DESIGN_EVENT_FILTERS.map((filter) => (
              <button
                key={filter.type}
                type="button"
                onClick={() => setFeaturedEventType(filter.type)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  featuredEventType === filter.type
                    ? 'bg-[rgb(var(--fg))] text-[rgb(var(--bg))]'
                    : 'landing-glass text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {allDesignIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFeaturedDesign(id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  featuredDesign === id
                    ? 'bg-gradient-to-r from-[rgb(var(--purple))] to-[rgb(var(--cyan))] text-white'
                    : 'landing-glass text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]'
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
              className={`relative z-10 border p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8 ${stageRadius} ${stageShadow}`}
              style={glassTray}
            >
              <EditorialPhoto
                src={getEditionShowcasePhoto(featuredDesign).src}
                alt={featuredMeta.nameEn}
                accent={featuredPalette.accent}
                fallbackTitle={featuredCopy.headline}
                className={`w-full sm:w-56 h-48 sm:h-56 shrink-0 ${stageRadius}`}
              />
              <div className="text-center sm:text-left flex-1">
                <p className="text-xs uppercase tracking-[0.18em]" style={{ color: featuredPalette.muted }}>
                  {featuredCopy.ritualEyebrow} · {featuredMeta.nameEn.split('&')[0].trim()}
                </p>
                <h3
                  className={`mt-2 text-2xl sm:text-3xl font-bold tracking-tight ${stageDisplayFont}`}
                  style={{ color: featuredPalette.text }}
                >
                  {featuredCopy.mode === 'pair'
                    ? `${featuredCopy.primaryName} & ${featuredCopy.secondaryName}`
                    : featuredCopy.headline}
                </h3>
                <p className="mt-2 text-sm" style={{ color: featuredPalette.muted }}>
                  {featuredCopy.dateLabel || featuredMeta.tagline}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(getDemoPath(featuredDesign))}
                  className={`mt-5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer ${stageRadius}`}
                  style={{
                    backgroundColor: featuredPalette.accent,
                    color: featuredPalette.accentText,
                  }}
                >
                  Launch demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative z-10 py-20 md:py-24 px-5 md:px-8 border-t" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
        <div className="max-w-[1200px] mx-auto">
          <div className="max-w-xl mb-10">
            <p className="font-arbitra-label text-[11px] text-[rgb(var(--muted))] mb-2">Pricing</p>
            <h2 className="font-arbitra-display text-3xl md:text-4xl tracking-tight">
              Simple MMK packages.
            </h2>
            <p className="mt-3 text-[rgb(var(--muted))]">One-time setup. No monthly guest fees.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 md:gap-0 border-y md:border md:rounded-2xl overflow-hidden" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
            {(['basic', 'standard', 'premium'] as const).map((tier, index) => {
              const p = PLAN_DEFINITIONS[tier];
              const highlight = tier === 'standard';
              return (
                <div
                  key={tier}
                  className={`relative p-7 md:p-8 flex flex-col justify-between min-h-[320px] ${
                    index > 0 ? 'border-t md:border-t-0 md:border-l' : ''
                  } ${highlight ? 'bg-[rgb(var(--soft))]' : 'bg-transparent'}`}
                  style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}
                >
                  {highlight && (
                    <span className="absolute top-5 right-5 font-arbitra-label text-[9px] text-[rgb(var(--purple))]">
                      Popular
                    </span>
                  )}
                  <div>
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">{p.audience}</p>
                    <h3 className="mt-3 font-arbitra-display text-2xl tracking-tight">{p.name}</h3>
                    <p className="mt-4 text-3xl md:text-4xl font-bold tabular-nums tracking-tight">
                      {formatMmk(p.priceMmk)}
                    </p>
                    <ul className="mt-7 space-y-3 text-sm text-[rgb(var(--muted))]">
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span>
                          {tier === 'basic' ? '1 design edition' : `All ${allDesignIds.length} editions`}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span className="tabular-nums">Up to {p.photoCap} photos</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 mt-0.5 text-[rgb(var(--purple))] shrink-0" />
                        <span>{p.wishingWell ? 'Wishing Well + media' : 'RSVP + KBZPay / Wave'}</span>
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
                    {user ? 'Open workspace' : 'Get started'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative z-10 px-5 md:px-8 pb-20 md:pb-24">
        <div className="max-w-[1200px] mx-auto landing-glass rounded-[1.75rem] px-6 py-12 md:px-12 md:py-14 text-center overflow-hidden relative">
          <div className="landing-blob w-64 h-64 -top-20 left-1/2 -translate-x-1/2 opacity-40" style={{ background: 'rgb(var(--purple))' }} />
          <div className="relative">
            <h2 className="font-arbitra-display text-3xl md:text-4xl tracking-tight">
              Ready when your guests are.
            </h2>
            <p className="mt-3 text-[rgb(var(--muted))] max-w-md mx-auto">
              Sign in, pick an event type, and send a link that looks like you.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={primaryAction} className="landing-btn-primary inline-flex">
                {primaryLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a href="#events" className="landing-btn-secondary inline-flex">
                Explore demos
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t py-10 px-5 md:px-8" style={{ borderColor: `rgb(var(--line) / var(--line-a))` }}>
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="w-8 h-8 rounded-lg object-cover" />
            <div>
              <p className="font-arbitra-display font-bold tracking-tight">
                Arbitra<span className="text-[rgb(var(--purple))]">.</span> Invitations
              </p>
              <p className="text-xs text-[rgb(var(--muted))] mt-0.5">Yangon, Myanmar</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[rgb(var(--muted))]">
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
