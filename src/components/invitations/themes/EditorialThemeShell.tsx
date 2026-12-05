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
    ? densityPadding(tokens.sectionDensity, 'px-6 sm:px-10 pt-10 sm:pt-14 pb-16 sm:pb-20')
    : 'px-6 sm:px-10 pt-10 sm:pt-14 pb-16 sm:pb-20';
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

      {/* Stationery-style hero: arched photograph, serif names, quiet ornament */}
      <header className="relative z-10">
        <div className={`relative mx-auto max-w-5xl ${heroPad}`}>
          <div
            className={`grid items-center gap-10 ${
              isSplitHero && heroPhotoSrc ? 'lg:grid-cols-[1.05fr_0.95fr] lg:gap-16' : ''
            }`}
          >
            {heroPhotoSrc && (
              <motion.div
                initial={{ opacity: 0, y: duration === 0 ? 0 : 18, scale: duration === 0 ? 1 : 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
                className={`relative mx-auto w-full max-w-[14.5rem] sm:max-w-sm lg:max-w-md ${
                  isSplitHero ? 'lg:order-2' : ''
                }`}
              >
                {/* offset hairline arch */}
                <div
                  className="absolute inset-0 translate-x-3 translate-y-3 rounded-t-[999px] border"
                  style={{ borderColor: hexToRgba(secondary, 0.55) }}
                  aria-hidden="true"
                />
                <div
                  className="relative aspect-[4/5] overflow-hidden rounded-t-[999px]"
                  style={{
                    boxShadow: `0 28px 50px -28px ${hexToRgba(palette.accent, 0.55)}`,
                    border: `1px solid ${hexToRgba(secondary, 0.4)}`,
                  }}
                >
                  <EditorialPhoto
                    src={heroPhotoSrc}
                    alt={copy.headline}
                    accent={palette.accent}
                    fallbackTitle={copy.headline}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover object-[50%_28%] invite-media"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-1/3 pointer-events-none"
                    style={{
                      background: `linear-gradient(to top, ${hexToRgba(palette.bg, 0.55)}, transparent)`,
                    }}
                  />
                </div>
                <div className="absolute left-1/2 -bottom-9 -translate-x-1/2">
                  <MonogramCrest
                    letters={copy.monogram}
                    designId={invitation.designId}
                    palette={palette}
                    size={76}
                  />
                </div>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, y: duration === 0 ? 0 : 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration, delay: duration === 0 ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
              className={`text-center space-y-5 ${heroPhotoSrc ? 'pt-8 lg:pt-0' : 'pt-4'} ${
                isSplitHero && heroPhotoSrc ? 'lg:text-left lg:order-1' : 'max-w-2xl mx-auto'
              }`}
            >
              {!heroPhotoSrc && (
                <div className="flex justify-center">
                  <MonogramCrest
                    letters={copy.monogram}
                    designId={invitation.designId}
                    palette={palette}
                    size={84}
                  />
                </div>
              )}

              <p
                className={`text-base sm:text-lg ${language === 'my' ? 'my-prose' : 'font-editorial-italic text-xl'}`}
                style={{ color: palette.muted }}
              >
                {c.heroGreeting}
              </p>

              <h1
                className={`text-[2.7rem] sm:text-6xl lg:text-7xl font-semibold leading-[1.04] tracking-tight text-balance my-heading ${displayClass}`}
                style={{ color: palette.text }}
              >
                {copy.mode === 'pair' && copy.secondaryName ? (
                  <>
                    <span className="block">{copy.primaryName}</span>
                    <span
                      className="block font-editorial-italic font-normal text-[0.8em] leading-[1.05]"
                      style={{ color: palette.accent }}
                    >
                      &amp;
                    </span>
                    <span className="block">{copy.secondaryName}</span>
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

              {/* ornamental divider */}
              <div
                className={`flex items-center gap-3 ${isSplitHero && heroPhotoSrc ? 'justify-center lg:justify-start' : 'justify-center'}`}
                aria-hidden="true"
              >
                <span className="h-px w-12" style={{ background: hexToRgba(secondary, 0.7) }} />
                <span className="block h-1.5 w-1.5 rotate-45" style={{ background: palette.accent }} />
                <span className="h-px w-12" style={{ background: hexToRgba(secondary, 0.7) }} />
              </div>

              <div className="space-y-1.5">
                <p
                  className="text-sm sm:text-base font-semibold uppercase tracking-[0.2em]"
                  style={{ color: palette.accent }}
                >
                  {copy.dateLabel}
                </p>
                {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                  <p className={`text-xs sm:text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                    {c.lunarDateLabel}
                  </p>
                )}
              </div>

              <div
                className={`pt-3 flex flex-wrap gap-3 ${
                  isSplitHero && heroPhotoSrc ? 'justify-center lg:justify-start' : 'justify-center'
                }`}
              >
                <button
                  type="button"
                  onClick={scrollToRsvp}
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer"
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
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 text-sm font-semibold border transition-colors"
                  style={{
                    borderColor: hexToRgba(palette.accent, 0.4),
                    color: palette.text,
                    background: hexToRgba(palette.surface, 0.5),
                    borderRadius: 10,
                  }}
                >
                  {language === 'my' ? 'အချိန်ဇယား' : 'See schedule'}
                </a>
              </div>
            </motion.div>
          </div>
        </div>

        {portraitMode !== 'none' && (
          <div className="relative z-10 mx-auto max-w-4xl px-5 pb-6">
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
