import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DesignId, Language } from '../../types/invitation';
import { DesignPalette } from '../../utils/plans';
import {
  AmbientPetalLayer,
  BotanicalOrchidCorners,
  CelestialStarfield,
  GardenRoseCorners,
  MonogramCrest,
  ShowcaseCardDecorations,
} from './Ornaments';

interface OpeningRitualProps {
  designId: DesignId;
  palette: DesignPalette;
  monogram: string;
  coupleNames: string;
  weddingDate: string;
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
    window.setTimeout(() => {
      onComplete();
    }, 850);
  };

  const openLabel = language === 'my' ? 'ဖိတ်စာဖွင့်လှစ်ရန်' : 'Open Invitation';
  const skipLabel = language === 'my' ? 'ကျော်မည်' : 'Skip';

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center"
        style={{ backgroundColor: palette.bg, color: palette.text }}
        initial={{ opacity: 1 }}
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ duration: 0.75, delay: opening ? 0.15 : 0 }}
      >
        <AmbientPetalLayer accent={palette.accent} secondary={palette.accentSecondary} count={10} />
        {designId === 'emerald-champagne' && <BotanicalOrchidCorners palette={palette} />}
        {designId === 'ivory-rosegold' && <GardenRoseCorners palette={palette} />}
        {designId === 'midnight-silver' && (
          <CelestialStarfield accent={palette.accent} secondary={palette.accentSecondary} />
        )}

        <button
          type="button"
          onClick={onComplete}
          className="absolute top-5 right-5 z-30 min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-medium tracking-wider uppercase border rounded-lg transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: palette.surface,
            borderColor: `${palette.accent}55`,
            color: palette.muted,
          }}
        >
          {skipLabel}
        </button>

        {/* Central Ceremonial Stationery Medallion */}
        <motion.div
          className="relative z-10 w-full max-w-md rounded-[2rem] border-2 px-8 py-10 shadow-xl overflow-hidden"
          style={{
            backgroundColor: palette.surface,
            borderColor: `${palette.accent}66`,
          }}
          initial={{ scale: 0.94, opacity: 0, y: 18 }}
          animate={
            opening
              ? { scale: 1.06, opacity: 0, y: -32 }
              : { scale: 1, opacity: 1, y: 0 }
          }
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          <ShowcaseCardDecorations designId={designId} palette={palette} />

          {/* Design 5 Velvet / Silk Side Curtains */}
          {designId === 'noir-deco' && (
            <>
              <motion.div
                className="fixed inset-y-0 left-0 w-1/2 border-r-2 pointer-events-none z-20"
                style={{ backgroundColor: palette.surface, borderColor: palette.accent }}
                initial={{ x: '-100%' }}
                animate={{ x: opening ? '-100%' : '-96%' }}
                transition={{ duration: 0.85 }}
              />
              <motion.div
                className="fixed inset-y-0 right-0 w-1/2 border-l-2 pointer-events-none z-20"
                style={{ backgroundColor: palette.surface, borderColor: palette.accent }}
                initial={{ x: '100%' }}
                animate={{ x: opening ? '100%' : '96%' }}
                transition={{ duration: 0.85 }}
              />
            </>
          )}

          <div className="relative z-10 flex flex-col items-center space-y-4">
            <MonogramCrest letters={monogram} designId={designId} palette={palette} size={118} />

            {guestGreetingName && (
              <p className="text-sm font-semibold tracking-wide" style={{ color: palette.accent }}>
                {language === 'my'
                  ? `လေးစားရပါသော ${guestGreetingName}`
                  : `Cordially for ${guestGreetingName}`}
              </p>
            )}

            <p className="text-xs uppercase tracking-[0.22em]" style={{ color: palette.muted }}>
              {language === 'my' ? 'မင်္ဂလာဖိတ်စာ' : 'Wedding Invitation'}
            </p>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-wide text-balance my-heading" style={{ color: palette.text }}>
              {coupleNames}
            </h1>

            <p className="text-sm" style={{ color: palette.muted }}>
              {weddingDate}
            </p>

            <div className="pt-3">
              <button
                type="button"
                onClick={handleOpen}
                className="min-h-[48px] px-8 py-3 rounded-xl text-sm font-semibold tracking-wider uppercase transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer shadow-md"
                style={{
                  backgroundColor: palette.accent,
                  color: palette.accentText,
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
