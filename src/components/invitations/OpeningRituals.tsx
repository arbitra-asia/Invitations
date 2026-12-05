import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DesignId, Language } from '../../types/invitation';
import {
  DesignPalette,
  getAmbientBackdropStyle,
  getCardSurfaceStyle,
  getDisplayFontClass,
  getGlassTileStyle,
  getRadiusClass,
  getShadowClass,
} from '../../utils/plans';
import { KanotePatternBorder } from './KanotePatternBorder';
import { AmbientPetalLayer, MonogramCrest } from './Ornaments';

interface OpeningRitualProps {
  designId: DesignId;
  palette: DesignPalette;
  monogram: string;
  coupleNames: string;
  weddingDate: string;
  eyebrow?: string;
  intensity?: 'gentle' | 'standard' | 'dramatic';
  language: Language;
  guestGreetingName?: string;
  onComplete: () => void;
}

export const OpeningRitual: React.FC<OpeningRitualProps> = ({
  designId,
  palette,
  monogram,
  coupleNames,
  weddingDate,
  eyebrow,
  intensity = 'standard',
  language,
  guestGreetingName,
  onComplete,
}) => {
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      onComplete();
    }
  }, [onComplete]);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    const hold = intensity === 'gentle' ? 520 : intensity === 'dramatic' ? 1100 : 800;
    window.setTimeout(() => {
      onComplete();
    }, hold);
  };

  const openLabel = language === 'my' ? 'ဖိတ်စာဖွင့်လှစ်ရန်' : 'Open Invitation';
  const skipLabel = language === 'my' ? 'ကျော်မည်' : 'Skip';
  const displayFont = getDisplayFontClass(palette.displayFont);
  const radiusClass = getRadiusClass(palette.borderRadius);
  const shadowClass = getShadowClass(palette.shadowPreset === 'none' ? 'soft-float' : palette.shadowPreset);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const glassCardStyle = getCardSurfaceStyle(palette);
  const skipGlassStyle = getGlassTileStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 text-center"
        style={backdropStyle}
        initial={{ opacity: 1 }}
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ duration: 0.7, delay: opening ? 0.12 : 0 }}
      >
        <AmbientPetalLayer accent={palette.accent} secondary={secondary} count={7} />

        {/* Split Silk Curtains for split-curtain ritual */}
        {palette.ritualStyle === 'split-curtain' && (
          <>
            <motion.div
              className="fixed inset-y-0 left-0 w-1/2 border-r pointer-events-none z-20"
              style={{
                background: palette.gradientCss || palette.bg,
                borderColor: `${palette.accent}66`,
              }}
              initial={{ x: '-98%' }}
              animate={{ x: opening ? '-100%' : '-95%' }}
              transition={{ duration: 0.8 }}
            />
            <motion.div
              className="fixed inset-y-0 right-0 w-1/2 border-l pointer-events-none z-20"
              style={{
                background: palette.gradientCss || palette.bg,
                borderColor: `${palette.accent}66`,
              }}
              initial={{ x: '98%' }}
              animate={{ x: opening ? '100%' : '95%' }}
              transition={{ duration: 0.8 }}
            />
          </>
        )}

        <button
          type="button"
          onClick={onComplete}
          className={`absolute top-5 right-5 z-30 min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-semibold tracking-wider uppercase border transition-opacity hover:opacity-85 cursor-pointer ${radiusClass}`}
          style={{
            ...skipGlassStyle,
            color: palette.muted,
          }}
        >
          {skipLabel}
        </button>

        {/* Translucent Frosted Glass Stationery Card with Glowing Metallic Rim */}
        <motion.div
          className={`relative z-10 w-full max-w-lg border px-7 sm:px-12 py-10 sm:py-12 overflow-hidden ${radiusClass} ${shadowClass}`}
          style={glassCardStyle}
          initial={{ scale: 0.96, opacity: 0, y: 16 }}
          animate={
            opening
              ? { scale: 1.04, opacity: 0, y: -24 }
              : { scale: 1, opacity: 1, y: 0 }
          }
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        >
          <div
            className={`pointer-events-none absolute inset-2.5 border ${radiusClass}`}
            style={{ borderColor: `${secondary}3B` }}
          />

          {palette.kanoteBorderMode !== 'none' && (
            <KanotePatternBorder
              mode={palette.kanoteBorderMode}
              patternId={palette.kanotePatternId}
              accent={palette.accent}
              secondary={secondary}
              customSvg={palette.customSvg}
            />
          )}

          <div className="relative z-10 flex flex-col items-center space-y-4">
            <MonogramCrest letters={monogram} designId={designId} palette={palette} size={96} />

            {guestGreetingName && (
              <p className="text-sm font-semibold tracking-wide" style={{ color: palette.accent }}>
                {language === 'my'
                  ? `လေးစားရပါသော ${guestGreetingName}`
                  : `Cordially for ${guestGreetingName}`}
              </p>
            )}

            <p className="text-xs font-medium tracking-[0.2em] uppercase" style={{ color: palette.muted }}>
              {eyebrow || (language === 'my' ? 'မင်္ဂလာဖိတ်စာ' : 'Wedding Invitation')}
            </p>

            <h1
              className={`text-2xl sm:text-4xl font-bold tracking-tight text-balance my-heading ${displayFont}`}
              style={{ color: palette.text }}
            >
              {coupleNames}
            </h1>

            <p className="text-sm font-medium" style={{ color: palette.muted }}>
              {weddingDate}
            </p>

            <div className="pt-3">
              <button
                type="button"
                onClick={handleOpen}
                className={`min-h-[46px] px-8 py-3 text-xs sm:text-sm font-semibold tracking-wider uppercase transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer card-3d-soft ${radiusClass}`}
                style={{
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                  boxShadow: `0 8px 24px -4px ${palette.accent}66`,
                }}
              >
                {openLabel}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
