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
import { resolveEventCopy } from '../../../utils/eventCopy';
import {
  cardOpacity,
  densityPadding,
  motionDuration,
} from '../../../utils/designPresentation';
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
  const tokens = palette.presentation;
  const copy = resolveEventCopy(invitation, language, {
    titles: tokens?.titles,
    monogramMode: tokens?.monogramMode,
  });
  const c = invitation.content[language];
  const uploadedHero = media.find((m) => m.kind === 'hero')?.dataUrl;
  const uploadedGroom = media.find((m) => m.kind === 'groom')?.dataUrl;
  const uploadedBride = media.find((m) => m.kind === 'bride')?.dataUrl;

  const editionLeadPhoto = getEditionShowcasePhoto(invitation.designId).src;
  const stockHero = layout === 'editorial' ? WEDDING_STOCK_PHOTOS.coupleHero : editionLeadPhoto;
  const heroPhotoSrc = uploadedHero || (copy.useWeddingStock ? stockHero : '');
  const groomPhotoSrc = uploadedGroom || (copy.useWeddingStock ? WEDDING_STOCK_PHOTOS.groomPortrait : '');
  const bridePhotoSrc = uploadedBride || (copy.useWeddingStock ? WEDDING_STOCK_PHOTOS.bridePortrait : '');

  const displayClass = getDisplayFontClass(palette.displayFont);
  const bodyClass = getBodyFontClass(palette.bodyFont);
  const radiusClass = getRadiusClass(palette.borderRadius);
  const shadowClass = getShadowClass(palette.shadowPreset);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const heroGlassStyle = getCardSurfaceStyle(palette, { opacity: cardOpacity(tokens?.cardStyle) });
  const secondary = palette.accentSecondary || palette.accent;
  const heroStyle = tokens?.heroStyle ?? (layout === 'botanical' || layout === 'evening' ? 'split' : 'centered');
  const isSplitHero = heroStyle === 'split';
  const isOverlay = heroStyle === 'overlay';
  const isStacked = heroStyle === 'stacked';
  const showCenterPhoto = !isSplitHero && !isOverlay && !isStacked;
  const duration = tokens ? motionDuration(tokens.motionLevel, 0.72) : 0.72;
  const heroPad = tokens
    ? densityPadding(tokens.sectionDensity, 'px-6 sm:px-12 py-10 sm:py-14')
    : 'px-6 sm:px-12 py-10 sm:py-14';
  const portraitMode = copy.portraitMode;

  const heroPhoto = (src: string, className: string) => (
    <div
      className={`overflow-hidden border p-1.5 ${radiusClass} card-3d-soft ${className}`}
      style={{
        borderColor: `${palette.accent}52`,
        background: `${palette.surface}55`,
        boxShadow: `0 16px 36px -12px ${palette.accent}35`,
      }}
    >
      <EditorialPhoto
        src={src}
        alt={copy.headline}
        accent={palette.accent}
        fallbackTitle={copy.headline}
        className={`w-full h-full ${radiusClass}`}
        imgClassName="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
      />
    </div>
  );

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden ${bodyClass}`}
      style={backdropStyle}
    >
      {tokens ? (
        <>
          {tokens.ornamentDensity !== 'none' && (
            <AmbientPetalLayer
              accent={palette.accent}
              secondary={secondary}
              count={tokens.ornamentDensity === 'rich' ? 10 : 6}
            />
          )}
          {tokens.ambientEffect === 'starfield' && (
            <CelestialStarfield accent={palette.accent} secondary={secondary} />
          )}
          {tokens.ambientEffect === 'sunburst' && (
            <ArtDecoSunburst accent={palette.accent} secondary={secondary} />
          )}
          {tokens.ambientEffect === 'confetti' && (
            <AmbientPetalLayer accent={palette.accent} secondary={secondary} count={14} />
          )}
        </>
      ) : (
        <>
          <AmbientPetalLayer accent={palette.accent} secondary={secondary} count={6} />
          {layout === 'silk-card' && (
            <CelestialStarfield accent={palette.accent} secondary={secondary} />
          )}
          {layout === 'evening' && (
            <ArtDecoSunburst accent={palette.accent} secondary={secondary} />
          )}
        </>
      )}

      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      <header className="relative z-10 mx-auto max-w-4xl px-5 pt-10 sm:pt-14 pb-8">
        <motion.div
          initial={{ opacity: 0, y: duration === 0 ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
          className={`relative border overflow-hidden ${radiusClass} ${shadowClass} ${heroPad} ${
            isOverlay ? 'min-h-[28rem]' : ''
          }`}
          style={heroGlassStyle}
        >
          {isOverlay && heroPhotoSrc && (
            <div className="absolute inset-0">
              <EditorialPhoto
                src={heroPhotoSrc}
                alt={copy.headline}
                accent={palette.accent}
                fallbackTitle={copy.headline}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{ background: `linear-gradient(180deg, ${palette.surface}22 0%, ${palette.surface}E6 72%)` }}
              />
            </div>
          )}

          <div
            className={`pointer-events-none absolute inset-2.5 border ${radiusClass}`}
            style={{ borderColor: `${secondary}40` }}
          />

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
                  letters={copy.monogram}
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

              <div className="space-y-2">
                <h1
                  className={`text-3xl sm:text-5xl font-bold tracking-tight text-balance my-heading ${displayClass}`}
                  style={{ color: palette.text }}
                >
                  {copy.mode === 'pair' && copy.secondaryName ? (
                    <>
                      {copy.primaryName}{' '}
                      <span
                        className="font-editorial-italic font-normal px-1"
                        style={{ color: palette.accent }}
                      >
                        &amp;
                      </span>{' '}
                      {copy.secondaryName}
                    </>
                  ) : (
                    copy.headline
                  )}
                </h1>
                {copy.mode !== 'pair' && copy.subheadline && (
                  <p className={`text-sm sm:text-base ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {copy.subheadline}
                  </p>
                )}
              </div>

              {showCenterPhoto && (
                <div className="pt-2">
                  {heroPhoto(heroPhotoSrc, 'mx-auto max-w-md h-64 sm:h-72')}
                </div>
              )}

              {isStacked && (
                <div className="pt-2">
                  {heroPhoto(heroPhotoSrc, 'mx-auto max-w-2xl h-72 sm:h-80')}
                </div>
              )}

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
                  {copy.dateLabel}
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
                {heroPhoto(heroPhotoSrc, 'h-72 sm:h-80')}
              </div>
            )}
          </div>

          {portraitMode !== 'none' && (
            <div
              className={`relative z-10 mt-10 pt-8 border-t grid gap-8 sm:gap-10 text-left ${
                portraitMode === 'pair' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-xl mx-auto'
              }`}
              style={{ borderColor: `${palette.accent}24` }}
            >
              <PortraitColumn
                photo={groomPhotoSrc}
                name={copy.primaryName}
                role={copy.rolePrimary}
                host={copy.hostPrimary}
                bio={c.groomBio}
                language={language}
                palette={palette}
                displayClass={displayClass}
                radiusClass={radiusClass}
                delay={0.14}
              />
              {portraitMode === 'pair' && (
                <PortraitColumn
                  photo={bridePhotoSrc}
                  name={copy.secondaryName}
                  role={copy.roleSecondary}
                  host={copy.hostSecondary}
                  bio={c.brideBio}
                  language={language}
                  palette={palette}
                  displayClass={displayClass}
                  radiusClass={radiusClass}
                  delay={0.2}
                />
              )}
            </div>
          )}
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

function PortraitColumn({
  photo,
  name,
  role,
  host,
  bio,
  language,
  palette,
  displayClass,
  radiusClass,
  delay,
}: {
  photo: string;
  name: string;
  role: string;
  host: string;
  bio: string;
  language: 'en' | 'my';
  palette: ThemeRenderProps['palette'];
  displayClass: string;
  radiusClass: string;
  delay: number;
}) {
  if (!name && !host) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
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
          src={photo}
          alt={name}
          accent={palette.accent}
          fallbackTitle={name}
          className={`w-full aspect-[3/4] ${radiusClass}`}
          imgClassName="w-full h-full object-cover object-top"
        />
      </div>
      <div className="space-y-1.5 min-w-0">
        {host && (
          <p className={`text-xs ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
            {host}
          </p>
        )}
        <h2 className={`text-xl font-bold my-heading ${displayClass}`} style={{ color: palette.text }}>
          {name}
        </h2>
        {role && (
          <p className="text-xs sm:text-sm font-semibold" style={{ color: palette.accent }}>
            {role}
          </p>
        )}
        {bio && (
          <p
            className={`text-xs sm:text-sm leading-relaxed pt-1 ${language === 'my' ? 'my-prose' : ''}`}
            style={{ color: palette.muted }}
          >
            {bio}
          </p>
        )}
      </div>
    </motion.div>
  );
}
