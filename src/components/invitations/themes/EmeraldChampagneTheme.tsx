import React from 'react';
import { motion } from 'motion/react';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { AmbientPetalLayer, BotanicalOrchidCorners, MonogramCrest } from '../Ornaments';

export default function EmeraldChampagneTheme(props: ThemeRenderProps) {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const heroPhoto = media.find((m) => m.kind === 'hero');

  return (
    <div
      className="min-h-screen relative overflow-x-hidden font-emerald-body"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <AmbientPetalLayer accent={palette.accent} secondary={palette.accentSecondary} count={9} />
      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 pt-10 pb-8">
        <div
          className="relative rounded-[2rem] border-2 p-8 sm:p-14 overflow-hidden shadow-sm"
          style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}44` }}
        >
          <BotanicalOrchidCorners palette={palette} />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
          >
            <div className={`${heroPhoto ? 'md:col-span-7' : 'md:col-span-12 text-center'} space-y-5`}>
              <div className={heroPhoto ? '' : 'flex justify-center'}>
                <MonogramCrest
                  letters={c.monogramLetters}
                  designId="emerald-champagne"
                  palette={palette}
                  size={104}
                />
              </div>
              <p className={`text-sm tracking-wide ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                {c.heroGreeting}
              </p>

              <h1 className="text-3xl sm:text-5xl font-semibold font-emerald-display my-heading text-balance" style={{ color: palette.accent }}>
                {c.groomName} <span style={{ color: palette.accentSecondary || palette.accent }}>&amp;</span> {c.brideName}
              </h1>

              <div className="space-y-1">
                <p className="text-base sm:text-lg font-medium">{c.weddingDateLabel}</p>
                {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accentSecondary || palette.accent }}>
                    {c.lunarDateLabel}
                  </p>
                )}
              </div>
            </div>

            {heroPhoto && (
              <div className="md:col-span-5">
                <div
                  className="rounded-3xl overflow-hidden border-2 p-1.5 shadow-sm"
                  style={{ borderColor: palette.accentSecondary || palette.accent }}
                >
                  <img
                    src={heroPhoto.dataUrl}
                    alt={`${c.groomName} & ${c.brideName}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-80 object-cover rounded-2xl"
                  />
                </div>
              </div>
            )}
          </motion.div>

          {/* Groom & Bride Parents + Titles + Bios */}
          <div className="relative z-10 mt-10 pt-8 border-t grid grid-cols-1 sm:grid-cols-2 gap-6" style={{ borderColor: `${palette.accent}33` }}>
            <div className="rounded-2xl border p-5 space-y-1.5" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}2A` }}>
              <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                {c.groomParents}
              </p>
              <h2 className="text-xl font-semibold font-emerald-display" style={{ color: palette.accent }}>
                {c.groomName}
              </h2>
              {c.groomTitle && <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accentSecondary || palette.accent }}>{c.groomTitle}</p>}
              {c.groomBio && (
                <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomBio}
                </p>
              )}
            </div>

            <div className="rounded-2xl border p-5 space-y-1.5" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}2A` }}>
              <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                {c.brideParents}
              </p>
              <h2 className="text-xl font-semibold font-emerald-display" style={{ color: palette.accent }}>
                {c.brideName}
              </h2>
              {c.brideTitle && <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accentSecondary || palette.accent }}>{c.brideTitle}</p>}
              {c.brideBio && (
                <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideBio}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <InvitationSections
          {...props}
          displayClass="font-emerald-display"
          bodyClass="font-emerald-body"
        />
      </main>
    </div>
  );
}
