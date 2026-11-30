import React from 'react';
import { motion } from 'motion/react';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { AmbientPetalLayer, CelestialStarfield, MonogramCrest } from '../Ornaments';

export default function MidnightSilverTheme(props: ThemeRenderProps) {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const heroPhoto = media.find((m) => m.kind === 'hero');

  return (
    <div
      className="min-h-screen relative overflow-x-hidden font-midnight-body"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <CelestialStarfield accent={palette.accent} secondary={palette.accentSecondary} />
      <AmbientPetalLayer accent={palette.accentSecondary || palette.accent} count={7} />
      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 pt-10 pb-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75 }}
          className="rounded-[2rem] border-2 p-7 sm:p-12 space-y-6 shadow-sm"
          style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}44` }}
        >
          {/* Live Lunar Phase + Celestial Monogram */}
          <div className="flex items-center justify-center gap-5">
            <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
              <circle cx="20" cy="20" r="14" fill="none" stroke={palette.accent} strokeWidth="1.2" strokeOpacity="0.5" />
              <path d="M22 6 A14 14 0 1 0 22 34 A10 14 0 1 1 22 6 Z" fill={palette.accent} fillOpacity="0.85" />
            </svg>
            <MonogramCrest
              letters={c.monogramLetters}
              designId="midnight-silver"
              palette={palette}
              size={104}
            />
            <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
              <polygon points="20,4 23,16 35,20 23,24 20,36 17,24 5,20 17,16" fill={palette.accentSecondary || palette.accent} fillOpacity="0.85" />
            </svg>
          </div>

          <p className={`text-sm tracking-wide ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
            {c.heroGreeting}
          </p>

          <h1 className="text-3xl sm:text-5xl font-semibold font-midnight-display tracking-wide my-heading text-balance" style={{ color: palette.accent }}>
            {c.groomName} <span style={{ color: palette.accentSecondary || palette.accent }}>&amp;</span> {c.brideName}
          </h1>

          {heroPhoto && (
            <div className="mx-auto w-60 h-60 rounded-full overflow-hidden border-2 p-1 shadow-sm" style={{ borderColor: palette.accent }}>
              <img
                src={heroPhoto.dataUrl}
                alt={`${c.groomName} & ${c.brideName}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          )}

          <div className="space-y-1">
            <p className="text-base sm:text-lg font-medium">{c.weddingDateLabel}</p>
            {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
              <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                {c.lunarDateLabel}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 text-left">
            <div className="rounded-2xl border p-5" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}>
              <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                {c.groomParents}
              </p>
              <h2 className="mt-1 text-xl font-semibold font-midnight-display" style={{ color: palette.accent }}>
                {c.groomName}
              </h2>
              {c.groomTitle && <p className="mt-1 text-xs sm:text-sm font-semibold">{c.groomTitle}</p>}
              {c.groomBio && (
                <p className={`mt-1.5 text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomBio}
                </p>
              )}
            </div>

            <div className="rounded-2xl border p-5" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}>
              <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                {c.brideParents}
              </p>
              <h2 className="mt-1 text-xl font-semibold font-midnight-display" style={{ color: palette.accent }}>
                {c.brideName}
              </h2>
              {c.brideTitle && <p className="mt-1 text-xs sm:text-sm font-semibold">{c.brideTitle}</p>}
              {c.brideBio && (
                <p className={`mt-1.5 text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideBio}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      </header>

      <main className="relative z-10">
        <InvitationSections
          {...props}
          displayClass="font-midnight-display"
          bodyClass="font-midnight-body"
        />
      </main>
    </div>
  );
}
