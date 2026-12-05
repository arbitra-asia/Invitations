import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DesignId, Language } from '../../types/invitation';
import {
  DesignPalette,
  getAmbientBackdropStyle,
  getDisplayFontClass,
  hexToRgba,
  isHexDark,
} from '../../utils/plans';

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

function holdMs(intensity: 'gentle' | 'standard' | 'dramatic'): number {
  if (intensity === 'gentle') return 2800;
  if (intensity === 'dramatic') return 4200;
  return 3600;
}

export const OpeningRitual: React.FC<OpeningRitualProps> = ({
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
  const completedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    onComplete();
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) finish();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startOpen = () => {
    if (opening) {
      finish();
      return;
    }
    setOpening(true);
    timerRef.current = window.setTimeout(finish, holdMs(intensity));
  };

  const tapLabel = language === 'my' ? 'နှိပ်၍ ဖွင့်ရန်' : 'Tap to open';
  const skipLabel = language === 'my' ? 'ကျော်မည်' : 'Skip';
  const displayFont = getDisplayFontClass(palette.displayFont);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;
  const dark = isHexDark(palette.bg);
  const paper = palette.surface;
  const envelopeBody = dark ? palette.surface : paper;
  const envelopeFlap = dark ? palette.bg : palette.bg;
  const sealColor = secondary;
  const showSeal = palette.ritualStyle !== 'minimal';
  const isGateFold = palette.ritualStyle === 'split-curtain';
  const sealLetters = (monogram || 'A&M').replace(/\s+/g, '').slice(0, 4);

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 text-center"
        style={backdropStyle}
        initial={{ opacity: 1 }}
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{
          duration: 0.7,
          delay: opening ? (intensity === 'gentle' ? 1.55 : intensity === 'dramatic' ? 2.35 : 1.9) : 0,
          ease: 'easeInOut',
        }}
      >
        <button
          type="button"
          onClick={finish}
          className="absolute top-5 right-5 z-40 min-h-[44px] px-4 py-2 text-xs font-semibold tracking-wider uppercase border rounded-md cursor-pointer transition-transform hover:-translate-y-0.5"
          style={{
            background: hexToRgba(palette.surface, 0.92),
            borderColor: hexToRgba(palette.accent, 0.2),
            color: palette.muted,
          }}
        >
          {skipLabel}
        </button>

        <button
          type="button"
          onClick={startOpen}
          className="relative z-10 w-full max-w-[22rem] sm:max-w-md cursor-pointer border-0 bg-transparent p-0"
          aria-label={tapLabel}
        >
          <div className="envelope-stage mx-auto" style={{ perspective: '1400px' }}>
            {isGateFold ? (
              <GateFoldEnvelope
                opening={opening}
                envelopeBody={envelopeBody}
                envelopeFlap={envelopeFlap}
                paper={paper}
                palette={palette}
                secondary={secondary}
                showSeal={showSeal}
                sealColor={sealColor}
                sealLetters={sealLetters}
                displayFont={displayFont}
                coupleNames={coupleNames}
                weddingDate={weddingDate}
                eyebrow={eyebrow}
                guestGreetingName={guestGreetingName}
                language={language}
              />
            ) : (
              <FlapEnvelope
                opening={opening}
                envelopeBody={envelopeBody}
                envelopeFlap={envelopeFlap}
                paper={paper}
                palette={palette}
                secondary={secondary}
                showSeal={showSeal}
                sealColor={sealColor}
                sealLetters={sealLetters}
                displayFont={displayFont}
                coupleNames={coupleNames}
                weddingDate={weddingDate}
                eyebrow={eyebrow}
                guestGreetingName={guestGreetingName}
                language={language}
              />
            )}
          </div>

          <motion.p
            className="mt-7 text-xs sm:text-sm font-medium tracking-[0.22em] uppercase"
            style={{ color: palette.muted }}
            animate={opening ? { opacity: 0 } : { opacity: [0.45, 1, 0.45] }}
            transition={
              opening
                ? { duration: 0.3 }
                : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            {tapLabel}
          </motion.p>
        </button>
      </motion.div>
    </AnimatePresence>
  );
};

interface EnvelopeSharedProps {
  opening: boolean;
  envelopeBody: string;
  envelopeFlap: string;
  paper: string;
  palette: DesignPalette;
  secondary: string;
  showSeal: boolean;
  sealColor: string;
  sealLetters: string;
  displayFont: string;
  coupleNames: string;
  weddingDate: string;
  eyebrow?: string;
  guestGreetingName?: string;
  language: Language;
}

function InvitationCardFace({
  palette,
  displayFont,
  coupleNames,
  weddingDate,
  eyebrow,
  guestGreetingName,
  language,
  secondary,
}: Pick<
  EnvelopeSharedProps,
  | 'palette'
  | 'displayFont'
  | 'coupleNames'
  | 'weddingDate'
  | 'eyebrow'
  | 'guestGreetingName'
  | 'language'
  | 'secondary'
>) {
  return (
    <div
      className="absolute inset-x-4 sm:inset-x-6 top-6 bottom-8 rounded-md border px-5 py-6 flex flex-col items-center justify-center gap-2 text-center"
      style={{
        background: palette.surface,
        borderColor: hexToRgba(secondary, 0.28),
        color: palette.text,
        boxShadow: `0 12px 28px -18px ${hexToRgba(palette.accent, 0.35)}`,
      }}
    >
      {guestGreetingName && (
        <p className="text-[11px] font-semibold tracking-wide" style={{ color: secondary }}>
          {language === 'my' ? `လေးစားရပါသော ${guestGreetingName}` : `For ${guestGreetingName}`}
        </p>
      )}
      <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: palette.muted }}>
        {eyebrow || (language === 'my' ? 'ဖိတ်စာ' : 'Invitation')}
      </p>
      <h1 className={`text-xl sm:text-2xl font-bold tracking-tight text-balance my-heading ${displayFont}`}>
        {coupleNames}
      </h1>
      <p className="text-xs font-medium" style={{ color: palette.muted }}>
        {weddingDate}
      </p>
    </div>
  );
}

function WaxSeal({
  show,
  color,
  letters,
  displayFont,
  opening,
}: {
  show: boolean;
  color: string;
  letters: string;
  displayFont: string;
  opening: boolean;
}) {
  if (!show) return null;
  return (
    <motion.div
      className="absolute left-1/2 z-30 -translate-x-1/2 flex items-center justify-center rounded-full border"
      style={{
        top: '42%',
        width: 64,
        height: 64,
        background: `radial-gradient(circle at 35% 30%, ${hexToRgba('#fff', 0.22)}, transparent 45%), ${color}`,
        borderColor: hexToRgba('#000', 0.12),
        boxShadow: `0 8px 18px -10px ${hexToRgba(color, 0.65)}`,
        color: '#FFF8F5',
      }}
      animate={opening ? { opacity: 0, scale: 0.85, y: -8 } : { opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, delay: opening ? 0.05 : 0 }}
    >
      <span className={`text-[11px] font-bold tracking-[0.12em] ${displayFont}`}>{letters}</span>
    </motion.div>
  );
}

function FlapEnvelope(props: EnvelopeSharedProps) {
  const {
    opening,
    envelopeBody,
    envelopeFlap,
    palette,
    secondary,
    showSeal,
    sealColor,
    sealLetters,
    displayFont,
  } = props;

  return (
    <div className="relative w-full aspect-[5/3.4] max-h-[280px] sm:max-h-[320px]">
      {/* Sliding card */}
      <motion.div
        className="absolute inset-x-0 bottom-0 top-[8%] z-[5]"
        initial={{ y: 28, opacity: 0.92 }}
        animate={opening ? { y: -118, opacity: 1 } : { y: 28, opacity: 0.92 }}
        transition={{ duration: 1.15, delay: opening ? 0.35 : 0, ease: [0.16, 1, 0.3, 1] }}
      >
        <InvitationCardFace {...props} />
      </motion.div>

      {/* Envelope pocket / body */}
      <div
        className="absolute inset-x-0 bottom-0 top-[38%] z-20 overflow-hidden rounded-b-md border envelope-paper"
        style={{
          background: envelopeBody,
          borderColor: hexToRgba(palette.accent, 0.18),
          boxShadow: `0 22px 40px -24px ${hexToRgba(palette.accent, 0.45)}`,
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: hexToRgba(secondary, 0.35) }}
        />
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, ${hexToRgba(palette.accent, 0.06)} 0%, transparent 40%)`,
          }}
        />
      </div>

      {/* Top flap */}
      <div className="absolute inset-x-0 top-0 z-30 h-[48%] origin-top envelope-flap-hinge">
        <motion.div
          className="h-full w-full origin-top"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ rotateX: 0 }}
          animate={{ rotateX: opening ? -168 : 0 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="h-full w-full relative envelope-paper border border-b-0"
            style={{
              background: envelopeFlap,
              borderColor: hexToRgba(palette.accent, 0.16),
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              boxShadow: opening ? 'none' : `0 10px 24px -16px ${hexToRgba(palette.accent, 0.35)}`,
            }}
          />
        </motion.div>
      </div>

      <WaxSeal
        show={showSeal}
        color={sealColor}
        letters={sealLetters}
        displayFont={displayFont}
        opening={opening}
      />
    </div>
  );
}

function GateFoldEnvelope(props: EnvelopeSharedProps) {
  const {
    opening,
    envelopeBody,
    palette,
    secondary,
    showSeal,
    sealColor,
    sealLetters,
    displayFont,
  } = props;

  return (
    <div className="relative w-full aspect-[5/3.4] max-h-[280px] sm:max-h-[320px]">
      <motion.div
        className="absolute inset-x-0 bottom-0 top-[6%] z-[5]"
        initial={{ y: 18, opacity: 0.95 }}
        animate={opening ? { y: -40, opacity: 1, scale: 1.02 } : { y: 18, opacity: 0.95, scale: 1 }}
        transition={{ duration: 1.1, delay: opening ? 0.25 : 0, ease: [0.16, 1, 0.3, 1] }}
      >
        <InvitationCardFace {...props} />
      </motion.div>

      <div
        className="absolute inset-0 z-20 rounded-md overflow-hidden border"
        style={{
          borderColor: hexToRgba(palette.accent, 0.18),
          boxShadow: `0 22px 40px -24px ${hexToRgba(palette.accent, 0.45)}`,
        }}
      >
        <motion.div
          className="absolute inset-y-0 left-0 w-1/2 border-r"
          style={{
            background: `linear-gradient(180deg, ${hexToRgba('#fff', 0.06)}, transparent 35%), ${envelopeBody}`,
            borderColor: hexToRgba(secondary, 0.25),
            transformOrigin: 'left center',
          }}
          animate={{ x: opening ? '-102%' : 0 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.div
          className="absolute inset-y-0 right-0 w-1/2 border-l"
          style={{
            background: `linear-gradient(180deg, ${hexToRgba('#fff', 0.06)}, transparent 35%), ${envelopeBody}`,
            borderColor: hexToRgba(secondary, 0.25),
            transformOrigin: 'right center',
          }}
          animate={{ x: opening ? '102%' : 0 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <WaxSeal
        show={showSeal}
        color={sealColor}
        letters={sealLetters}
        displayFont={displayFont}
        opening={opening}
      />
    </div>
  );
}
