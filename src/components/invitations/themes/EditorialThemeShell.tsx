import React from 'react';
import { motion } from 'motion/react';
import { BaseLayoutId } from '../../../types/invitation';
import {
  getAmbientBackdropStyle,
  getBodyFontClass,
  getCardSurfaceStyle,
  getDisplayFontClass,
  getRadiusClass,
  getShadowClass,
} from '../../../utils/plans';
import { WEDDING_STOCK_PHOTOS, getEditionShowcasePhoto } from '../../../data/weddingStockImages';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { EditorialPhoto } from '../EditorialPhoto';
import { AmbientPetalLayer, ArtDecoSunburst, CelestialStarfield, MonogramCrest } from '../Ornaments';

interface EditorialThemeShellProps extends ThemeRenderProps {
  layout: BaseLayoutId;
}

export const EditorialThemeShell: React.FC<EditorialThemeShellProps> = ({
  layout,
  ...props
}) => {
  const { invitation, palette, language, onLanguageChange, media } = props;
  const c = invitation.content[language];
  const uploadedHero = media.find((m) => m.kind === 'hero')?.dataUrl;
  const uploadedGroom = media.find((m) => m.kind === 'groom')?.dataUrl;
  const uploadedBride = media.find((m) => m.kind === 'bride')?.dataUrl;

  const editionLeadPhoto = getEditionShowcasePhoto(invitation.designId).src;
  const heroPhotoSrc = uploadedHero || (layout === 'editorial' ? WEDDING_STOCK_PHOTOS.coupleHero : editionLeadPhoto);
  const groomPhotoSrc = uploadedGroom || WEDDING_STOCK_PHOTOS.groomPortrait;
  const bridePhotoSrc = uploadedBride || WEDDING_STOCK_PHOTOS.bridePortrait;

  const displayClass = getDisplayFontClass(palette.displayFont);
  const bodyClass = getBodyFontClass(palette.bodyFont);
  const radiusClass = getRadiusClass(palette.borderRadius);
  const shadowClass = getShadowClass(palette.shadowPreset);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const heroGlassStyle = getCardSurfaceStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;
  const isSplitHero = layout === 'botanical' || layout === 'evening';

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden ${bodyClass}`}
      style={backdropStyle}
    >
      {/* Subtle atmospheric layers */}
      <AmbientPetalLayer accent={palette.accent} secondary={secondary} count={6} />
      {layout === 'silk-card' && (
        <CelestialStarfield accent={palette.accent} secondary={secondary} />
      )}
      {layout === 'evening' && (
        <ArtDecoSunburst accent={palette.accent} secondary={secondary} />
      )}

      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-4xl px-5 pt-10 sm:pt-14 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className={`relative border px-6 sm:px-12 py-10 sm:py-14 overflow-hidden ${radiusClass} ${shadowClass}`}
          style={heroGlassStyle}
        >
          {/* Glowing inner metallic double hairline */}
          <div
            className={`pointer-events-none absolute inset-2.5 border ${radiusClass}`}
            style={{ borderColor: `${secondary}40` }}
          />

          {/* Soft diagonal frosted silk light sheen */}
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-45 blur-2xl"
            style={{
              background: `radial-gradient(circle, ${palette.accent}36 0%, transparent 70%)`,
            }}
            aria-hidden="true"
          />

          <div
            className={`relative z-10 ${
              isSplitHero
                ? 'grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-left'
                : 'text-center space-y-6'
            }`}
          >
            <div className={isSplitHero ? 'md:col-span-7 space-y-5' : 'space-y-5'}>
              <div className={isSplitHero ? 'flex items-center gap-4' : 'flex justify-center'}>
                <MonogramCrest
                  letters={c.monogramLetters}
                  designId={invitation.designId}
                  palette={palette}
                  size={isSplitHero ? 74 : 88}
                />
                {isSplitHero && (
                  <p
                    className={`text-xs sm:text-sm ${
                      language === 'my' ? 'my-prose' : 'font-editorial-italic text-base'
                    }`}
                    style={{ color: palette.muted }}
                  >
                    {c.heroGreeting}
                  </p>
                )}
              </div>

              {!isSplitHero && (
                <p
                  className={`text-sm sm:text-base ${
                    language === 'my' ? 'my-prose' : 'font-editorial-italic text-lg'
                  }`}
                  style={{ color: palette.muted }}
                >
                  {c.heroGreeting}
                </p>
              )}

              {/* Crisp, unmistakable couple names */}
              <div className="space-y-2">
                <h1
                  className={`text-3xl sm:text-5xl font-bold tracking-tight text-balance my-heading ${displayClass}`}
                  style={{ color: palette.text }}
                >
                  {c.groomName}{' '}
                  <span
                    className="font-editorial-italic font-normal px-1"
                    style={{ color: palette.accent }}
                  >
                    &amp;
                  </span>{' '}
                  {c.brideName}
                </h1>
              </div>

              {!isSplitHero && (
                <div className="pt-2">
                  <div
                    className={`mx-auto max-w-md overflow-hidden border p-1.5 ${radiusClass} card-3d-soft`}
                    style={{
                      borderColor: `${palette.accent}52`,
                      background: `${palette.surface}55`,
                      boxShadow: `0 16px 36px -12px ${palette.accent}35`,
                    }}
                  >
                    <EditorialPhoto
                      src={heroPhotoSrc}
                      alt={`${c.groomName} & ${c.brideName}`}
                      accent={palette.accent}
                      fallbackTitle={`${c.groomName} & ${c.brideName}`}
                      className={`w-full h-64 sm:h-72 ${radiusClass}`}
                      imgClassName="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                    />
                  </div>
                </div>
              )}

              {/* Wedding Date & Myanmar Lunar Date */}
              <div
                className={`pt-3 space-y-1 ${
                  isSplitHero ? '' : 'border-t max-w-md mx-auto pt-4'
                }`}
                style={{ borderColor: `${palette.accent}2B` }}
              >
                <p
                  className={`text-base sm:text-lg font-semibold ${displayClass}`}
                  style={{ color: palette.accent }}
                >
                  {c.weddingDateLabel}
                </p>
                {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                  <p
                    className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`}
                    style={{ color: palette.muted }}
                  >
                    {c.lunarDateLabel}
                  </p>
                )}
              </div>
            </div>

            {isSplitHero && (
              <div className="md:col-span-5">
                <div
                  className={`overflow-hidden border p-1.5 ${radiusClass} card-3d-soft`}
                  style={{
                    borderColor: `${palette.accent}52`,
                    background: `${palette.surface}55`,
                    boxShadow: `0 16px 36px -12px ${palette.accent}35`,
                  }}
                >
                  <EditorialPhoto
                    src={heroPhotoSrc}
                    alt={`${c.groomName} & ${c.brideName}`}
                    accent={palette.accent}
                    fallbackTitle={`${c.groomName} & ${c.brideName}`}
                    className={`w-full h-72 sm:h-80 ${radiusClass}`}
                    imgClassName="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Groom & Bride Editorial Portraits + Parents + Roles + Bios */}
          <div
            className="relative z-10 mt-10 pt-8 border-t grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10 text-left"
            style={{ borderColor: `${palette.accent}24` }}
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14 }}
              className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-4 items-start"
            >
              <div
                className={`w-28 sm:w-32 shrink-0 overflow-hidden border p-1 ${radiusClass} card-3d-soft`}
                style={{
                  borderColor: `${palette.accent}4D`,
                  background: `${palette.surface}66`,
                }}
              >
                <EditorialPhoto
                  src={groomPhotoSrc}
                  alt={c.groomName}
                  accent={palette.accent}
                  fallbackTitle={c.groomName}
                  className={`w-full aspect-[3/4] ${radiusClass}`}
                  imgClassName="w-full h-full object-cover object-top"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.groomParents}
                </p>
                <h2 className={`text-xl font-bold my-heading ${displayClass}`} style={{ color: palette.text }}>
                  {c.groomName}
                </h2>
                {c.groomTitle && (
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accent }}>
                    {c.groomTitle}
                  </p>
                )}
                {c.groomBio && (
                  <p
                    className={`text-xs sm:text-sm leading-relaxed pt-1 ${language === 'my' ? 'my-prose' : ''}`}
                    style={{ color: palette.muted }}
                  >
                    {c.groomBio}
                  </p>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-4 items-start"
            >
              <div
                className={`w-28 sm:w-32 shrink-0 overflow-hidden border p-1 ${radiusClass} card-3d-soft`}
                style={{
                  borderColor: `${palette.accent}4D`,
                  background: `${palette.surface}66`,
                }}
              >
                <EditorialPhoto
                  src={bridePhotoSrc}
                  alt={c.brideName}
                  accent={palette.accent}
                  fallbackTitle={c.brideName}
                  className={`w-full aspect-[3/4] ${radiusClass}`}
                  imgClassName="w-full h-full object-cover object-top"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                  {c.brideParents}
                </p>
                <h2 className={`text-xl font-bold my-heading ${displayClass}`} style={{ color: palette.text }}>
                  {c.brideName}
                </h2>
                {c.brideTitle && (
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accent }}>
                    {c.brideTitle}
                  </p>
                )}
                {c.brideBio && (
                  <p
                    className={`text-xs sm:text-sm leading-relaxed pt-1 ${language === 'my' ? 'my-prose' : ''}`}
                    style={{ color: palette.muted }}
                  >
                    {c.brideBio}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </header>

      <main className="relative z-10">
        <InvitationSections
          {...props}
          displayClass={displayClass}
          bodyClass={bodyClass}
        />
      </main>
    </div>
  );
};
