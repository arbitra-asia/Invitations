import React from 'react';
import { motion } from 'motion/react';
import { BaseLayoutId } from '../../../types/invitation';
import {
  getAmbientBackdropStyle,
  getBodyFontClass,
  getCardSurfaceStyle,
  getDisplayFontClass,
  hexToRgba,
  isHexDark,
} from '../../../utils/plans';
import { WEDDING_STOCK_PHOTOS, getEditionShowcasePhoto } from '../../../data/weddingStockImages';
import { resolveEventCopy } from '../../../utils/eventCopy';
import { allowEditionPhotos, hasText, visibleText } from '../../../utils/pageContent';
import {
  densityPadding,
  motionDuration,
} from '../../../utils/designPresentation';
import { burmeseAttr, containsBurmese } from '../../../utils/myanmarText';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import { ThemeRenderProps } from './ThemeProps';
import { InvitationSections, InvitationTopUtilityBar } from '../InvitationSections';
import { EditorialPhoto } from '../EditorialPhoto';
import { AmbientConfetti, AmbientPetalLayer, ArtDecoSunburst, CelestialStarfield, MonogramCrest } from '../Ornaments';
import { openCookiePreferencesDialog } from '../../legal/CookieConsentBanner';
import { CardLayerStack } from '../depth/CardLayerStack';
import { PageAtmosphere } from '../depth/PageAtmosphere';
import { getDesign } from '../../../designs/registry';
import { CardPlacementOverlay } from '../../studio/CardPlacementOverlay';
import { normalizeCardPlacements, placementHasTextKey } from '../../../utils/cardPlacements';

interface EditorialThemeShellProps extends ThemeRenderProps {
  layout: BaseLayoutId;
}

export const EditorialThemeShell: React.FC<EditorialThemeShellProps> = ({
  layout,
  ...props
}) => {
  const {
    invitation,
    palette,
    language,
    onLanguageChange,
    media,
    showEmptyFields = false,
    isDemoMode = false,
    ornamentsReady = true,
  } = props;
  const reduceMotion = usePrefersReducedMotion();
  const themeConfig = getDesign(invitation.designId);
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
  const surface = showEmptyFields ? 'preview' : 'live';
  const editionPhotos = allowEditionPhotos(surface, isDemoMode);
  const heroPhotoSrc = uploadedHero || (editionPhotos && copy.useWeddingStock ? stockHero : '');
  const groomPhotoSrc = uploadedGroom || (editionPhotos && copy.useWeddingStock ? WEDDING_STOCK_PHOTOS.groomPortrait : '');
  const bridePhotoSrc = uploadedBride || (editionPhotos && copy.useWeddingStock ? WEDDING_STOCK_PHOTOS.bridePortrait : '');
  const dateText = visibleText(copy.dateLabel, language === 'my' ? 'ရက်စွဲ' : 'The date', surface);

  const displayClass = getDisplayFontClass(palette.displayFont);
  const bodyClass = getBodyFontClass(palette.bodyFont);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;
  const heroStyle =
    invitation.heroStyle || tokens?.heroStyle || (layout === 'botanical' || layout === 'evening' ? 'split' : 'overlay');
  const isSplitHero = heroStyle === 'split';
  const isStackedHero = heroStyle === 'stacked';
  const isCenteredHero = heroStyle === 'centered';
  const cardStyle = tokens?.cardStyle || 'solid';
  const sheetSurface = getCardSurfaceStyle(palette);
  const duration = reduceMotion ? 0 : tokens ? motionDuration(tokens.motionLevel, 0.72) : 0.72;
  const heroPad = tokens
    ? densityPadding(tokens.sectionDensity, 'px-6 sm:px-12 pt-10 sm:pt-12 pb-8 sm:pb-10')
    : 'px-6 sm:px-12 pt-10 sm:pt-12 pb-8 sm:pb-10';
  const portraitMode = copy.portraitMode;
  const dark = isHexDark(palette.surface);
  const hasCustomPaper = Boolean(invitation.customSurfaceColors?.bg || invitation.customSurfaceColors?.surface);
  // Guest honors saved placements only — theme defaults seed the editor, not live cards.
  const cardPlacements = normalizeCardPlacements(invitation.cardPlacements);
  const savedPlacements = cardPlacements.length > 0;
  const hasFreeformHero =
    savedPlacements &&
    cardPlacements.some((p) => p.kind === 'monogram' || p.kind === 'text' || p.kind === 'calendar');
  const hideFlowMonogram = hasFreeformHero && placementHasTextKey(cardPlacements, 'monogram');
  const hideFlowNames = hasFreeformHero && placementHasTextKey(cardPlacements, 'names');
  const hideFlowDate = hasFreeformHero && placementHasTextKey(cardPlacements, 'date');
  const studioBg = dark
    ? `radial-gradient(circle at 18% 12%, ${hexToRgba('#fff', 0.06)} 0%, transparent 46%), ${palette.bg}`
    : hasCustomPaper
      ? `radial-gradient(circle at 18% 12%, rgba(255,255,255,0.45) 0%, transparent 48%), linear-gradient(155deg, ${palette.bg} 0%, rgba(28,24,38,0.08) 100%)`
      : `radial-gradient(circle at 18% 12%, rgba(255,255,255,0.5) 0%, transparent 48%), radial-gradient(circle at 86% 82%, ${hexToRgba(secondary, 0.1)} 0%, transparent 42%), #E7E0D5`;

  return (
    <div
      className={`min-h-screen relative overflow-x-clip ${bodyClass} invite-studio`}
      style={{ ...backdropStyle, background: studioBg, color: palette.text }}
    >
      <PageAtmosphere palette={palette} layers={themeConfig?.pageAtmosphere} />
      {tokens && ornamentsReady && !reduceMotion ? (
        <>
          {tokens.ornamentDensity !== 'none' && (
            <AmbientPetalLayer
              accent={palette.accent}
              secondary={secondary}
              count={tokens.ornamentDensity === 'rich' ? 3 : 2}
            />
          )}
          {tokens.ambientEffect === 'starfield' && (
            <CelestialStarfield accent={palette.accent} secondary={secondary} />
          )}
          {tokens.ambientEffect === 'sunburst' && (
            <ArtDecoSunburst accent={palette.accent} secondary={secondary} />
          )}
          {tokens.ambientEffect === 'confetti' && (
            <AmbientConfetti accent={palette.accent} secondary={secondary} count={8} />
          )}
        </>
      ) : null}

      <div className="relative z-10 mx-auto max-w-[46rem] sm:max-w-3xl px-3 sm:px-5 py-5 sm:py-10">
        <div
          lang={language}
          data-burmese={language === 'my' ? 'true' : undefined}
          className="stationery-sheet stationery-card-depth relative overflow-hidden"
          style={{
            background: cardStyle === 'outline' ? 'transparent' : palette.surface,
            color: palette.text,
            border: cardStyle === 'outline' ? `1px solid ${hexToRgba(secondary, 0.45)}` : undefined,
            backdropFilter: cardStyle === 'glass' ? 'blur(10px)' : undefined,
            boxShadow:
              cardStyle === 'outline'
                ? 'none'
                : dark
                  ? `0 1px 2px ${hexToRgba('#000', 0.25)}, 0 18px 48px -20px ${hexToRgba('#000', 0.55)}`
                  : sheetSurface.boxShadow || '0 1px 2px rgba(42,38,35,0.06), 0 16px 44px -18px rgba(42,38,35,0.14)',
          }}
        >
          <CardLayerStack
            layers={themeConfig?.cardLayers}
            palette={palette}
            designId={invitation.designId}
          />
          {/* Double gold hairline frame — sits on the stationery sheet */}
          <div
            className="pointer-events-none absolute inset-3 sm:inset-4 border z-20"
            style={{ borderColor: hexToRgba(secondary, dark ? 0.4 : 0.42) }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-[14px] sm:inset-[18px] border z-20"
            style={{ borderColor: hexToRgba(secondary, dark ? 0.18 : 0.22) }}
            aria-hidden="true"
          />

          {/* Freeform placements (florals / monogram / names / date / calendar chip) */}
          {savedPlacements && cardPlacements.length > 0 && (
            <CardPlacementOverlay
              placements={cardPlacements}
              invitation={invitation}
              palette={palette}
              language={language}
            />
          )}

          <InvitationTopUtilityBar
            language={language}
            onLanguageChange={onLanguageChange}
            invitation={invitation}
            palette={palette}
            embedded={Boolean(props.embeddedChrome)}
          />

          <header className="relative z-10">
            <div className={`relative ${heroPad} ${heroStyle === 'overlay' && heroPhotoSrc ? 'min-h-[22rem] sm:min-h-[26rem]' : ''}`}>
              {heroStyle === 'overlay' && heroPhotoSrc && (
                <div className="absolute inset-0 overflow-hidden">
                  <EditorialPhoto
                    src={heroPhotoSrc}
                    alt=""
                    accent={palette.accent}
                    fallbackTitle={copy.headline}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover object-[50%_28%] invite-media editorial-film"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(180deg, ${hexToRgba(palette.surface, 0.2)} 0%, ${hexToRgba(palette.surface, 0.92)} 72%, ${palette.surface} 100%)`,
                    }}
                    aria-hidden="true"
                  />
                </div>
              )}
              <div
                className={`relative grid items-center gap-7 sm:gap-10 ${
                  isSplitHero && heroPhotoSrc ? 'lg:grid-cols-[0.95fr_1.05fr] lg:gap-12' : ''
                } ${isStackedHero && heroPhotoSrc ? 'grid-rows-[auto_auto]' : ''}`}
              >
                {heroPhotoSrc && heroStyle !== 'overlay' && (
                  <motion.div
                    initial={{ opacity: 0, y: duration === 0 ? 0 : 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative mx-auto w-full ${
                      isSplitHero
                        ? 'lg:order-2 max-w-[12rem] sm:max-w-[14rem] lg:max-w-[18rem]'
                        : isStackedHero
                          ? 'order-1 max-w-md'
                          : isCenteredHero
                            ? 'order-2 max-w-[11rem] sm:max-w-[13rem]'
                            : 'order-2 max-w-[11rem] sm:max-w-[13rem]'
                    }`}
                  >
                    <div
                      className="absolute -inset-1 translate-x-1.5 translate-y-1.5"
                      style={{
                        border: `1px solid ${hexToRgba(secondary, 0.4)}`,
                        background: `linear-gradient(135deg, ${hexToRgba(secondary, 0.12)}, transparent 55%)`,
                      }}
                      aria-hidden="true"
                    />
                    <div
                      className={`relative overflow-hidden border shadow-[0_18px_36px_-22px_rgba(42,38,35,0.35)] ${isStackedHero ? 'aspect-[16/10]' : 'aspect-[3/4]'}`}
                      style={{ borderColor: hexToRgba(secondary, 0.55) }}
                    >
                      <EditorialPhoto
                        src={heroPhotoSrc}
                        alt={copy.headline}
                        accent={palette.accent}
                        fallbackTitle={copy.headline}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover object-[50%_28%] invite-media editorial-film"
                      />
                    </div>
                  </motion.div>
                )}

                <motion.div
                  initial={{ opacity: 0, y: duration === 0 ? 0 : 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration, delay: duration === 0 ? 0 : 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className={`text-center space-y-3.5 sm:space-y-4 ${
                    isSplitHero && heroPhotoSrc
                      ? 'lg:text-left lg:order-1'
                      : isStackedHero
                        ? 'order-2 max-w-xl mx-auto'
                        : 'order-1 max-w-xl mx-auto'
                  }`}
                >
                  {!hideFlowMonogram && (
                    <>
                      <div className={`flex ${isSplitHero && heroPhotoSrc ? 'justify-center lg:justify-start' : 'justify-center'}`}>
                        <MonogramCrest
                          letters={copy.monogram}
                          designId={invitation.designId}
                          palette={palette}
                          size={76}
                        />
                      </div>
                      <div className="foil-rule mx-auto w-28 sm:w-36" aria-hidden="true" />
                    </>
                  )}

                  {!(hasFreeformHero && placementHasTextKey(cardPlacements, 'greeting')) && (
                    <p
                      data-burmese={burmeseAttr(c.heroGreeting, language === 'my')}
                      className={`text-[10px] uppercase tracking-[0.28em] ${
                        language === 'my' || containsBurmese(c.heroGreeting) ? 'my-prose normal-case tracking-normal' : ''
                      }`}
                      style={{ color: palette.muted }}
                    >
                      {c.heroGreeting}
                    </p>
                  )}

                  {!hideFlowNames && (
                    <h1
                      data-burmese={burmeseAttr(copy.headline, language === 'my')}
                      className={`text-[2.15rem] sm:text-4xl lg:text-5xl font-light leading-[1.08] tracking-tight text-balance my-heading ${displayClass} ${
                        language === 'my' || containsBurmese(copy.headline) ? 'tracking-normal' : ''
                      }`}
                      style={{ color: palette.text }}
                    >
                      {copy.mode === 'pair' && copy.secondaryName ? (
                        <>
                          <span className="block">{copy.primaryName}</span>
                          <span
                            className="block font-editorial-italic font-normal text-[0.72em] my-1"
                            style={{ color: secondary }}
                          >
                            &amp;
                          </span>
                          <span className="block">{copy.secondaryName}</span>
                        </>
                      ) : (
                        copy.headline
                      )}
                    </h1>
                  )}

                  {/* Spacer so CTAs stay below freeform hero overlays */}
                  {hasFreeformHero && (hideFlowMonogram || hideFlowNames || hideFlowDate) && (
                    <div className="min-h-[11rem] sm:min-h-[13rem]" aria-hidden="true" />
                  )}

                  {copy.mode !== 'pair' && copy.subheadline && !hideFlowNames && (
                    <p
                      data-burmese={burmeseAttr(copy.subheadline, language === 'my')}
                      className={`text-sm ${language === 'my' || containsBurmese(copy.subheadline) ? 'my-prose' : ''}`}
                      style={{ color: palette.muted }}
                    >
                      {copy.subheadline}
                    </p>
                  )}

                  {!hideFlowNames && (
                    <div
                      className={`flex items-center gap-3 ${
                        isSplitHero && heroPhotoSrc ? 'justify-center lg:justify-start' : 'justify-center'
                      }`}
                      aria-hidden="true"
                    >
                      <span className="h-px w-10 sm:w-14" style={{ background: hexToRgba(secondary, 0.65) }} />
                      <span className="block h-1 w-1 rotate-45" style={{ background: palette.accent }} />
                      <span className="h-px w-10 sm:w-14" style={{ background: hexToRgba(secondary, 0.65) }} />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {dateText && !hideFlowDate && (
                      <p
                        data-burmese={burmeseAttr(dateText, language === 'my')}
                        className={`text-xs sm:text-sm font-medium uppercase tracking-[0.22em] ${
                          language === 'my' || containsBurmese(dateText) ? 'my-prose normal-case tracking-normal' : ''
                        } ${hasText(copy.dateLabel) ? '' : 'normal-case tracking-normal italic'}`}
                        style={{ color: hasText(copy.dateLabel) ? palette.accent : palette.muted }}
                      >
                        {dateText}
                      </p>
                    )}
                    {invitation.visibleSections.lunarDate && c.lunarDateLabel && (
                      <p
                        data-burmese={burmeseAttr(c.lunarDateLabel, language === 'my')}
                        className={`text-xs ${language === 'my' || containsBurmese(c.lunarDateLabel) ? 'my-prose' : ''}`}
                        style={{ color: palette.muted }}
                      >
                        {c.lunarDateLabel}
                      </p>
                    )}
                  </div>

                  <div
                    className={`pt-2 flex flex-wrap gap-3 ${
                      isSplitHero && heroPhotoSrc ? 'justify-center lg:justify-start' : 'justify-center'
                    }`}
                  >
                    <a
                      href="#invite-schedule"
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] border transition-opacity hover:opacity-80"
                      style={{
                        borderColor: hexToRgba(secondary, 0.55),
                        color: palette.text,
                        background: 'transparent',
                      }}
                    >
                      {language === 'my' ? 'နေ့စဉ်အစီအစဉ်' : 'Discover the day'}
                    </a>
                    <a
                      href="#invite-rsvp"
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] border transition-opacity hover:opacity-80"
                      style={{
                        borderColor: hexToRgba(secondary, 0.55),
                        color: palette.accent,
                        background: 'transparent',
                      }}
                    >
                      {language === 'my' ? 'RSVP' : 'RSVP'}
                    </a>
                  </div>
                </motion.div>
              </div>
            </div>

            {portraitMode !== 'none' && (
              <div className="relative z-10 mx-auto max-w-3xl px-6 sm:px-10 pb-10">
                <div
                  className={`grid gap-8 sm:gap-10 ${
                    portraitMode === 'pair' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-sm mx-auto'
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
                    secondary={secondary}
                    delay={0.08}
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
                      secondary={secondary}
                      delay={0.14}
                    />
                  )}
                </div>
              </div>
            )}
          </header>

          <main className="relative z-10">
            <InvitationSections {...props} displayClass={displayClass} bodyClass={bodyClass} />
          </main>

          <footer className="relative z-10 px-6 sm:px-10 pb-12 pt-4 text-center">
            <div className="flex items-center justify-center gap-3 mb-5" aria-hidden="true">
              <span className="h-px w-12" style={{ background: hexToRgba(secondary, 0.5) }} />
              <span className="block h-1 w-1 rotate-45" style={{ background: palette.accent }} />
              <span className="h-px w-12" style={{ background: hexToRgba(secondary, 0.5) }} />
            </div>
            <p className={`text-xl sm:text-2xl font-light ${displayClass}`} style={{ color: palette.text }}>
              {copy.mode === 'pair' && copy.secondaryName
                ? `${copy.primaryName} & ${copy.secondaryName}`
                : copy.headline}
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.24em]" style={{ color: palette.muted }}>
              {copy.dateLabel}
            </p>
            {!props.embeddedChrome && (
              <div
                className="mt-8 pt-4 border-t flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] tracking-[0.06em]"
                style={{ borderColor: hexToRgba(secondary, 0.22), color: palette.muted }}
              >
                <a href="/terms" className="hover:underline">
                  Terms
                </a>
                <span aria-hidden="true">·</span>
                <a href="/privacy" className="hover:underline">
                  Privacy
                </a>
                <span aria-hidden="true">·</span>
                <a href="/cookies" className="hover:underline">
                  Cookies
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={openCookiePreferencesDialog}
                  className="hover:underline cursor-pointer"
                >
                  Cookie Preferences
                </button>
              </div>
            )}
          </footer>
        </div>
      </div>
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
  secondary,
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
  secondary: string;
  delay: number;
}) {
  const reduceMotion = usePrefersReducedMotion();
  if (!photo || (!name && !host)) return null;
  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.55, delay }}
      className="group text-center space-y-3"
    >
      <div className="relative mx-auto w-full max-w-[18rem] sm:max-w-[20rem]">
        <div
          className="absolute -inset-1 translate-x-1.5 translate-y-1.5"
          style={{
            border: `1px solid ${hexToRgba(secondary, 0.35)}`,
            background: `linear-gradient(135deg, ${hexToRgba(secondary, 0.12)}, transparent 55%)`,
          }}
          aria-hidden="true"
        />
        <div
          className="relative overflow-hidden border shadow-[0_18px_36px_-22px_rgba(42,38,35,0.35)]"
          style={{ borderColor: hexToRgba(secondary, 0.5) }}
        >
          <EditorialPhoto
            src={photo}
            alt={name}
            accent={palette.accent}
            fallbackTitle={name}
            className="w-full aspect-[3/4]"
            imgClassName="w-full h-full object-cover object-top invite-media editorial-film"
          />
        </div>
      </div>
      <div className="space-y-1 pt-1">
        {host && (
          <p className={`text-[10px] uppercase tracking-[0.18em] ${language === 'my' ? 'my-prose normal-case tracking-normal' : ''}`} style={{ color: palette.muted }}>
            {host}
          </p>
        )}
        <h2
          data-burmese={burmeseAttr(name, language === 'my')}
          className={`text-xl font-light my-heading ${displayClass} ${
            language === 'my' || containsBurmese(name) ? 'tracking-normal' : ''
          }`}
          style={{ color: palette.text }}
        >
          {name}
        </h2>
        {role && (
          <p
            data-burmese={burmeseAttr(role, language === 'my')}
            className={`text-[11px] uppercase tracking-[0.16em] ${
              language === 'my' || containsBurmese(role) ? 'my-prose normal-case tracking-normal' : ''
            }`}
            style={{ color: palette.accent }}
          >
            {role}
          </p>
        )}
        {bio && (
          <p
            data-burmese={burmeseAttr(bio, language === 'my')}
            className={`text-xs leading-relaxed pt-1 max-w-xs mx-auto ${language === 'my' || containsBurmese(bio) ? 'my-prose' : ''}`}
            style={{ color: palette.muted }}
          >
            {bio}
          </p>
        )}
      </div>
    </motion.article>
  );
}
