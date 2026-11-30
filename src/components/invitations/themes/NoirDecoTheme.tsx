import React from 'react';
import { motion } from 'motion/react';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { AmbientPetalLayer, ArtDecoSunburst, MonogramCrest, ShowcaseCardDecorations } from '../Ornaments';

export default function NoirDecoTheme(props: ThemeRenderProps) {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const heroPhoto = media.find((m) => m.kind === 'hero');

  return (
    <div
      className="min-h-screen relative overflow-x-hidden font-deco-body"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <ArtDecoSunburst accent={palette.accent} secondary={palette.accentSecondary} />
      <AmbientPetalLayer accent={palette.accent} count={7} />
      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 pt-12 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75 }}
          className="rounded-2xl border-2 p-1.5 shadow-sm"
          style={{ borderColor: palette.accent }}
        >
          <div
            className="relative rounded-xl border p-8 sm:p-12 text-center space-y-6 overflow-hidden"
            style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}66` }}
          >
            <ShowcaseCardDecorations designId="noir-deco" palette={palette} />

            <div className="relative z-10 flex justify-center">
              <MonogramCrest
                letters={c.monogramLetters}
                designId="noir-deco"
                palette={palette}
                size={110}
              />
            </div>

            <p className={`relative z-10 text-xs sm:text-sm uppercase tracking-[0.2em] ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
              {c.heroGreeting}
            </p>

            <h1 className="relative z-10 text-3xl sm:text-5xl font-bold font-deco-display tracking-wider my-heading text-balance" style={{ color: palette.accent }}>
              {c.groomName} &amp; {c.brideName}
            </h1>

            {heroPhoto && (
              <div className="relative z-10 mx-auto w-60 h-72 border-2 p-1" style={{ borderColor: palette.accent }}>
                <img
                  src={heroPhoto.dataUrl}
                  alt={`${c.groomName} & ${c.brideName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="relative z-10 py-3 border-y max-w-md mx-auto space-y-1" style={{ borderColor: `${palette.accent}44` }}>
              <p className="text-base sm:text-lg font-semibold font-deco-display">{c.weddingDateLabel}</p>
              {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                  {c.lunarDateLabel}
                </p>
              )}
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-left">
              <div className="rounded-xl border p-5 space-y-1" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}>
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomParents}
                </p>
                <h2 className="text-lg font-semibold font-deco-display" style={{ color: palette.accent }}>
                  {c.groomName}
                </h2>
                {c.groomTitle && <p className="text-xs sm:text-sm font-semibold">{c.groomTitle}</p>}
                {c.groomBio && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.groomBio}
                  </p>
                )}
              </div>

              <div className="rounded-xl border p-5 space-y-1" style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}>
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideParents}
                </p>
                <h2 className="text-lg font-semibold font-deco-display" style={{ color: palette.accent }}>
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
          displayClass="font-deco-display"
          bodyClass="font-deco-body"
        />
      </main>
    </div>
  );
}
