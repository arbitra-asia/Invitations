import React from 'react';
import { motion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { BaseLayoutId } from '../../../types/invitation';
import {
  getAmbientBackdropStyle,
  getBodyFontClass,
  getDisplayFontClass,
  getRadiusClass,
  hexToRgba,
} from '../../../utils/plans';
import { WEDDING_STOCK_PHOTOS, getEditionShowcasePhoto } from '../../../data/weddingStockImages';
import { resolveEventCopy } from '../../../utils/eventCopy';
import {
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
  const backdropStyle = getAmbientBackdropStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;
  const heroStyle = tokens?.heroStyle ?? (layout === 'botanical' || layout === 'evening' ? 'split' : 'overlay');
  const isSplitHero = heroStyle === 'split';
  const duration = tokens ? motionDuration(tokens.motionLevel, 0.72) : 0.72;
  const heroPad = tokens
    ? densityPadding(tokens.sectionDensity, 'px-6 sm:px-10 py-12 sm:py-16')
    : 'px-6 sm:px-10 py-12 sm:py-16';
  const portraitMode = copy.portraitMode;

  const scrollToRsvp = () => {
    document.getElementById('invite-rsvp')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`min-h-screen relative overflow-x-clip ${bodyClass}`} style={backdropStyle}>
      {tokens ? (
        <>
          {tokens.ornamentDensity !== 'none' && (
            <AmbientPetalLayer
              accent={palette.accent}
              secondary={secondary}
              count={tokens.ornamentDensity === 'rich' ? 5 : 3}
            />
          )}
          {tokens.ambientEffect === 'starfield' && (
            <CelestialStarfield accent={palette.accent} secondary={secondary} />
          )}
          {tokens.ambientEffect === 'sunburst' && (
            <ArtDecoSunburst accent={palette.accent} secondary={secondary} />
          )}
        </>
      ) : null}

      <InvitationTopUtilityBar
        language={language}
        onLanguageChange={onLanguageChange}
        invitation={invitation}
        palette={palette}
      />

      {/* Modern full-bleed / split hero — no nested frosted glass frame */}
      <header className="relative z-10">
        <div className={`relative min-h-[78svh] sm:min-h-[86svh] overflow-hidden ${isSplitHero ? '' : ''}`}>
          {heroPhotoSrc && (
            <div className="absolute inset-0">
              <EditorialPhoto
                src={heroPhotoSrc}
                alt={copy.headline}
                accent={palette.accent}
                fallbackTitle={copy.headline}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover object-center invite-media"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: isSplitHero
                    ? `linear-gradient(90deg, ${hexToRgba(palette.surface, 0.96)} 0%, ${hexToRgba(palette.surface, 0.82)} 42%, ${hexToRgba(palette.surface, 0.2)} 100%)`
                    : `linear-gradient(180deg, ${hexToRgba(palette.surface, 0.35)} 0%, ${hexToRgba(palette.surface, 0.55)} 40%, ${hexToRgba(palette.surface, 0.94)} 100%)`,
                }}
              />
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: duration === 0 ? 0 : 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 mx-auto max-w-5xl ${heroPad} flex ${
              isSplitHero ? 'min-h-[78svh] items-center' : 'min-h-[78svh] sm:min-h-[86svh] items-end pb-14 sm:pb-20'
            }`}
          >
            <div className={`w-full ${isSplitHero ? 'max-w-xl text-left space-y-6' : 'max-w-2xl text-center mx-auto space-y-6'}`}>
              <div className={isSplitHero ? 'flex items-center gap-4' : 'flex justify-center'}>
                <MonogramCrest
                  letters={copy.monogram}
                  designId={invitation.designId}
                  palette={palette}
                  size={isSplitHero ? 68 : 80}
                />
              </div>

              <p
                className={`text-sm sm:text-base ${
                  language === 'my' ? 'my-prose' : 'font-editorial-italic text-lg'
                }`}
                style={{ color: palette.muted }}
              >
                {c.heroGreeting}
              </p>

              <h1
                className={`text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance my-heading ${displayClass}`}
                style={{ color: palette.text }}
              >
                {copy.mode === 'pair' && copy.secondaryName ? (
                  <>
                    {copy.primaryName}{' '}
                    <span className="font-editorial-italic font-normal px-1" style={{ color: palette.accent }}>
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

              <div className="space-y-1 pt-1">
                <p className={`text-lg sm:text-xl font-semibold ${displayClass}`} style={{ color: palette.accent }}>
                  {copy.dateLabel}
                </p>
                {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.lunarDateLabel}
                  </p>
                )}
              </div>

              <div className={`pt-2 flex ${isSplitHero ? 'justify-start' : 'justify-center'} flex-wrap gap-3`}>
                <button
                  type="button"
                  onClick={scrollToRsvp}
                  className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                    borderRadius: radiusClass.includes('xl') ? 14 : radiusClass.includes('rounded') && !radiusClass.includes('lg') ? 6 : 10,
                  }}
                >
                  {language === 'my' ? 'RSVP ပေးရန်' : 'RSVP now'}
                  <ArrowDown className="w-4 h-4" />
                </button>
                <a
                  href="#invite-schedule"
                  className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold border transition-colors"
                  style={{
                    borderColor: hexToRgba(palette.accent, 0.35),
                    color: palette.text,
                    background: hexToRgba(palette.surface, 0.65),
                    borderRadius: 10,
                  }}
                >
                  {language === 'my' ? 'အချိန်ဇယား' : 'See schedule'}
                </a>
              </div>
            </div>
          </motion.div>
        </div>

        {portraitMode !== 'none' && (
          <div className="relative z-10 mx-auto max-w-4xl px-5 -mt-6 sm:-mt-8 pb-4">
            <div
              className={`grid gap-4 sm:gap-5 ${
                portraitMode === 'pair' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-md mx-auto'
              }`}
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
                  delay={0.1}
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
                  delay={0.16}
                />
              )}
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        <InvitationSections {...props} displayClass={displayClass} bodyClass={bodyClass} />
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
  delay: number;
}) {
  if (!name && !host) return null;
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.55, delay }}
      className="group invite-tile overflow-hidden border rounded-md"
      style={{
        background: palette.surface,
        borderColor: hexToRgba(palette.accent, 0.14),
      }}
    >
      <div className="overflow-hidden">
        <EditorialPhoto
          src={photo}
          alt={name}
          accent={palette.accent}
          fallbackTitle={name}
          className="w-full aspect-[4/5]"
          imgClassName="w-full h-full object-cover object-top invite-media"
        />
      </div>
      <div className="p-5 space-y-1.5">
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
    </motion.article>
  );
}
