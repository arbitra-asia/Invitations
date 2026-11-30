import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { User } from 'firebase/auth';
import { DesignId } from '../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, PLAN_DEFINITIONS, formatMmk } from '../utils/plans';
import { DEMO_INVITATIONS } from '../data/demoInvitations';
import { MonogramCrest, ShowcaseCardDecorations } from './invitations/Ornaments';

interface LandingPageProps {
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  user,
  isAdmin,
  onOpenAuth,
  onNavigate,
  onSignOut,
}) => {
  const [featuredDesign, setFeaturedDesign] = useState<DesignId>('shwe-maroon');
  const featuredMeta = DESIGN_CATALOG[featuredDesign];
  const featuredPalette = featuredMeta.palettes[0];
  const featuredDemo = DEMO_INVITATIONS[featuredDesign];

  const primaryAction = () => {
    if (!user) {
      onOpenAuth();
    } else if (isAdmin) {
      onNavigate('/admin');
    } else {
      onNavigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-arbitra-body">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0F2B5B] font-arbitra-display whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/arbitra_9869167d.png"
              alt="Arbitra"
              className="w-7 h-7 object-contain"
            />
            <span>Invitations By Arbitra</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#designs" className="hover:text-[#0F2B5B] transition-colors whitespace-nowrap shrink-0">
              Designs
            </a>
            <a href="#studio" className="hover:text-[#0F2B5B] transition-colors whitespace-nowrap shrink-0">
              Couple Studio
            </a>
            <a href="#pricing" className="hover:text-[#0F2B5B] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            {user && (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="hover:text-[#0F2B5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dashboard
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={primaryAction}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F2B5B] rounded-lg hover:bg-[#173A78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {!user ? 'Sign In' : isAdmin ? 'Admin Console' : 'Couple Studio'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-[#0F2B5B]">
              invitations.arbitra.asia · Bilingual Burmese &amp; English
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0F2B5B] font-arbitra-display leading-[1.12] text-balance">
              Ceremonial Myanmar wedding invitations crafted for mobile guests
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Replace static PDFs with theatrical opening rituals, bespoke Kanote filigree, parents&apos; honorifics, KBZPay/Wave blessings, personalized guest links, and instant RSVPs.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(`/${featuredMeta.demoSlug}`)}
                className="min-h-[46px] px-6 py-3 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#173A78] transition-colors cursor-pointer"
              >
                <span>Open Live Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#designs"
                className="min-h-[46px] px-5 py-3 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:border-[#0F2B5B] hover:text-[#0F2B5B] transition-colors inline-flex items-center"
              >
                Explore 5 Designs
              </a>
            </div>

            {user && (
              <div className="pt-2 flex items-center gap-4 text-xs text-slate-500">
                <span>Signed in as {user.email}</span>
                <button type="button" onClick={onSignOut} className="underline hover:text-slate-900 cursor-pointer">
                  Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Interactive Design Preview Stage */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F7F8FB] p-6">
            <div className="flex flex-wrap gap-1.5 pb-4">
              {DESIGN_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFeaturedDesign(id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    featuredDesign === id
                      ? 'bg-[#0F2B5B] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {DESIGN_CATALOG[id].nameEn.split('&')[0].trim()}
                </button>
              ))}
            </div>

            <div
              className="relative flex-1 rounded-2xl p-8 flex flex-col items-center justify-center text-center border-2 overflow-hidden transition-colors"
              style={{
                backgroundColor: featuredPalette.bg,
                color: featuredPalette.text,
                borderColor: `${featuredPalette.accent}55`,
              }}
            >
              <ShowcaseCardDecorations designId={featuredDesign} palette={featuredPalette} />
              <div className="relative z-10 flex flex-col items-center">
                <MonogramCrest
                  letters={featuredDemo.content.en.monogramLetters}
                  designId={featuredDesign}
                  palette={featuredPalette}
                  size={104}
                />
                <p className="mt-4 text-xs uppercase tracking-[0.2em]" style={{ color: featuredPalette.muted }}>
                  {featuredMeta.ritualLabel}
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-semibold" style={{ color: featuredPalette.accent }}>
                  {featuredDemo.content.en.groomName} &amp; {featuredDemo.content.en.brideName}
                </h2>
                <p className="mt-1 text-sm my-prose" style={{ color: featuredPalette.text }}>
                  {featuredDemo.content.my.groomName} နှင့် {featuredDemo.content.my.brideName}
                </p>
                <p className="mt-3 text-xs" style={{ color: featuredPalette.muted }}>
                  {featuredDemo.content.en.weddingDateLabel}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(`/${featuredMeta.demoSlug}`)}
                  className="mt-6 px-5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer shadow-xs"
                  style={{ backgroundColor: featuredPalette.accent, color: featuredPalette.accentText }}
                >
                  Experience Opening Ritual
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Animated Designs Catalogue */}
      <section id="designs" className="bg-[#F7F8FB] border-y border-slate-200 py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2B5B] font-arbitra-display">
              01. Five Signature Myanmar Wedding Editions
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              Each edition loads only its own bespoke vector architecture and opening ritual so guests on mobile 4G open cards instantly.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DESIGN_IDS.map((id, idx) => {
              const meta = DESIGN_CATALOG[id];
              const p = meta.palettes[0];
              const demo = DEMO_INVITATIONS[id];
              return (
                <article
                  key={id}
                  className={`rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between ${
                    idx === 0 ? 'md:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div
                    className="relative p-7 text-center flex flex-col items-center justify-center min-h-[220px] overflow-hidden"
                    style={{ backgroundColor: p.bg, color: p.text }}
                  >
                    <ShowcaseCardDecorations designId={id} palette={p} />
                    <div className="relative z-10 flex flex-col items-center">
                      <MonogramCrest
                        letters={demo.content.en.monogramLetters}
                        designId={id}
                        palette={p}
                        size={86}
                      />
                      <h3 className="mt-4 text-lg font-semibold" style={{ color: p.accent }}>
                        {meta.nameEn}
                      </h3>
                      <p className="mt-1 text-sm my-prose" style={{ color: p.muted }}>
                        {meta.nameMy}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-slate-900">{meta.ritualLabel}</p>
                      <p className="text-xs text-slate-500">{meta.motifLabel}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/${meta.demoSlug}`)}
                      className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#0F2B5B]/25 text-[#0F2B5B] text-xs font-semibold hover:bg-[#0F2B5B] hover:text-white transition-colors cursor-pointer"
                    >
                      Launch Live Demo
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Capabilities / Couple Studio */}
      <section id="studio" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2B5B] font-arbitra-display">
            02. Built for Busy Couples &amp; Traditional Elders
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base">
            Every cultural detail from parents&apos; honorifics and Myanmar lunar dates to Viber invite messages works out of the box.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-base font-semibold text-[#0F2B5B]">Section Toggles &amp; Bilingual Studio</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Turn optional card modules ON or OFF anytime, edit Burmese and English side-by-side, and preview mobile or desktop live before saving.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-base font-semibold text-[#0F2B5B]">Personalized Guest Links &amp; Table Lookup</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Paste your guest list once to generate individual ?g= links, filter ceremony schedules by guest group, and let guests look up their table seat.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-base font-semibold text-[#0F2B5B]">KBZPay / Wave QR &amp; Keepsake Book</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Guests tap once to copy blessing account numbers, submit RSVPs with seat counts, and sign your moderated Wishing Well ready for PDF keepsake printing.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Matrix */}
      <section id="pricing" className="bg-[#F7F8FB] border-t border-slate-200 py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2B5B] font-arbitra-display">
              03. Transparent MMK Packages
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              One-time setup provisioned by Arbitra within 30 seconds. No monthly guest fees.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {(['basic', 'standard', 'premium'] as const).map((tier) => {
              const p = PLAN_DEFINITIONS[tier];
              const highlight = tier === 'standard';
              return (
                <div
                  key={tier}
                  className={`rounded-2xl bg-white p-7 flex flex-col justify-between border ${
                    highlight ? 'border-[#0F2B5B]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0F2B5B]">{p.audience}</p>
                    <h3 className="mt-2 text-xl font-bold text-slate-900 font-arbitra-display">{p.name}</h3>
                    <p className="mt-3 text-3xl font-bold text-[#0F2B5B] tabular-nums">
                      {formatMmk(p.priceMmk)}
                    </p>

                    <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0F2B5B] shrink-0" />
                        <span>{p.allowedDesigns.length} {p.allowedDesigns.length === 1 ? 'Design (Shwe Maroon)' : 'Animated Designs + Custom Colors'}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0F2B5B] shrink-0" />
                        <span className="tabular-nums">Up to {p.photoCap} compressed WebP photos</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0F2B5B] shrink-0" />
                        <span className="tabular-nums">Up to {p.maxEvents} ceremony venue{p.maxEvents > 1 ? 's' : ''}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0F2B5B] shrink-0" />
                        <span>{p.wishingWell ? 'Wishing Well + Music & Video' : 'Bilingual RSVP & KBZPay/Wave QR'}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0F2B5B] shrink-0" />
                        <span>{p.pdfKeepsake ? 'CSV Export + PDF Keepsake Book' : p.csvExport ? 'Personalized Links + CSV Export' : 'Shared Couple Invitation URL'}</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={primaryAction}
                    className={`mt-8 w-full min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      highlight
                        ? 'bg-[#0F2B5B] text-white hover:bg-[#173A78]'
                        : 'border border-slate-300 text-slate-800 hover:border-[#0F2B5B]'
                    }`}
                  >
                    {user ? 'Open Workspace' : 'Sign In to Get Started'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Invitations By Arbitra · Yangon, Myanmar</span>
          <span>invitations.arbitra.asia</span>
        </div>
      </footer>
    </div>
  );
};
