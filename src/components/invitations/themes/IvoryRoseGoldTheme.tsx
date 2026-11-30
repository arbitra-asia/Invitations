import React from 'react';
import { motion } from 'motion/react';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { AmbientPetalLayer, GardenRoseCorners, MonogramCrest } from '../Ornaments';

export default function IvoryRoseGoldTheme(props: ThemeRenderProps) {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const heroPhoto = media.find((m) => m.kind === 'hero');

  return (
    <div
      className="min-h-screen relative overflow-x-hidden font-ivory-body"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <AmbientPetalLayer accent={palette.accent} secondary={palette.accentSecondary} count={11} />
      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 pt-10 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75 }}
          className="relative rounded-[2rem] border-2 overflow-hidden shadow-sm"
          style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}44` }}
        >
          <GardenRoseCorners palette={palette} />

          {heroPhoto && (
            <div className="relative h-80 sm:h-96 w-full">
              <img
                src={heroPhoto.dataUrl}
                alt={`${c.groomName} & ${c.brideName}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end justify-center p-6 text-center">
                <div className="text-white space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] opacity-90">{c.heroGreeting}</p>
                  <h1 className="text-3xl sm:text-4xl font-semibold font-ivory-display">
                    {c.groomName} &amp; {c.brideName}
                  </h1>
                </div>
              </div>
            </div>
          )}

          <div className="relative z-10 p-8 sm:p-14 text-center space-y-6">
            {!heroPhoto && (
              <>
                <div className="flex justify-center">
                  <MonogramCrest
                    letters={c.monogramLetters}
                    designId="ivory-rosegold"
                    palette={palette}
                    size={108}
                  />
                </div>
                <p className={`text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.heroGreeting}
                </p>
                <h1 className="text-3xl sm:text-5xl font-semibold font-ivory-display my-heading text-balance" style={{ color: palette.accent }}>
                  {c.groomName} <span style={{ color: palette.accentSecondary || palette.accent }}>&amp;</span> {c.brideName}
                </h1>
              </>
            )}

            <div className="space-y-1">
              <p className="text-base sm:text-lg font-medium">{c.weddingDateLabel}</p>
              {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                  {c.lunarDateLabel}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t text-left" style={{ borderColor: `${palette.accent}33` }}>
              <div className="rounded-2xl border p-5 space-y-1" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}2A` }}>
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomParents}
                </p>
                <h2 className="text-xl font-semibold font-ivory-display" style={{ color: palette.accent }}>
                  {c.groomName}
                </h2>
                {c.groomTitle && <p className="text-xs sm:text-sm font-semibold">{c.groomTitle}</p>}
                {c.groomBio && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.groomBio}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border p-5 space-y-1" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}2A` }}>
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideParents}
                </p>
                <h2 className="text-xl font-semibold font-ivory-display" style={{ color: palette.accent }}>
                  {c.brideName}
                </h2>
                {c.brideTitle && <p className="text-xs sm:text-sm font-semibold">{c.brideTitle}</p>}
                {c.brideBio && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.brideBio}
                  </p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </header>

      <main className="relative z-10">
        <InvitationSections
          {...props}
          displayClass="font-ivory-display"
          bodyClass="font-ivory-body"
        />
      </main>
    </div>
  );
}
