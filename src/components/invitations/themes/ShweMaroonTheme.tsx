import React from 'react';
import { motion } from 'motion/react';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { AmbientPetalLayer, KanoteRoyalFrame, MonogramCrest } from '../Ornaments';

export default function ShweMaroonTheme(props: ThemeRenderProps) {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const heroPhoto = media.find((m) => m.kind === 'hero');

  return (
    <div
      className="min-h-screen relative overflow-x-hidden font-shwe-body"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <AmbientPetalLayer accent={palette.accent} secondary={palette.accentSecondary} count={10} />
      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 pt-8 sm:pt-12 pb-8 px-4 sm:px-6 text-center">
        <KanoteRoyalFrame palette={palette}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="flex justify-center pt-4">
              <MonogramCrest
                letters={c.monogramLetters}
                designId="shwe-maroon"
                palette={palette}
                size={112}
              />
            </div>

            <p className={`text-sm sm:text-base tracking-wide ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
              {c.heroGreeting}
            </p>

            {heroPhoto && (
              <div
                className="mx-auto w-56 h-72 rounded-t-full overflow-hidden border-2 p-1 shadow-md"
                style={{ borderColor: palette.accent, backgroundColor: palette.bg }}
              >
                <img
                  src={heroPhoto.dataUrl}
                  alt={`${c.groomName} & ${c.brideName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-t-full"
                />
              </div>
            )}

            {/* Groom & Bride with Parents Honorifics & Job-Title Bios */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-center">
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="rounded-2xl border p-5 space-y-2"
                style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}
              >
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomParents}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold font-shwe-display my-heading" style={{ color: palette.accentSecondary || palette.accent }}>
                  {c.groomName}
                </h1>
                {c.groomTitle && (
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accent }}>
                    {c.groomTitle}
                  </p>
                )}
                {c.groomBio && (
                  <p className={`text-xs sm:text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.groomBio}
                  </p>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.2 }}
                className="rounded-2xl border p-5 space-y-2"
                style={{ backgroundColor: palette.bg, borderColor: `${palette.accent}33` }}
              >
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideParents}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold font-shwe-display my-heading" style={{ color: palette.accentSecondary || palette.accent }}>
                  {c.brideName}
                </h1>
                {c.brideTitle && (
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accent }}>
                    {c.brideTitle}
                  </p>
                )}
                {c.brideBio && (
                  <p className={`text-xs sm:text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.brideBio}
                  </p>
                )}
              </motion.div>
            </div>

            <div className="pt-4 border-t max-w-md mx-auto space-y-1.5" style={{ borderColor: `${palette.accent}44` }}>
              <p className="text-base sm:text-lg font-semibold font-shwe-display" style={{ color: palette.text }}>
                {c.weddingDateLabel}
              </p>
              {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                <p className={`text-xs sm:text-sm font-medium ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                  {c.lunarDateLabel}
                </p>
              )}
            </div>
          </motion.div>
        </KanoteRoyalFrame>
      </header>

      <main className="relative z-10">
        <InvitationSections
          {...props}
          displayClass="font-shwe-display"
          bodyClass="font-shwe-body"
        />
      </main>
    </div>
  );
}
