import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DesignId, Language } from '../../types/invitation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import type { OpeningPresetId } from '../../types/theme';
import { isGateOpening, resolveOpeningPreset } from '../../designs/opening';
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
  /** Theme-system opening preset; falls back to palette.ritualStyle mapping. */
  opening?: OpeningPresetId;
  onComplete: () => void;
}

/** Total time before the overlay unmounts. Kept inside the 3–5s guideline. */
function holdMs(intensity: 'gentle' | 'standard' | 'dramatic'): number {
  if (intensity === 'gentle') return 3200;
  if (intensity === 'dramatic') return 4400;
  return 3800;
}

/** Delay before the whole overlay starts fading out, once the card is up. */
function fadeDelay(intensity: 'gentle' | 'standard' | 'dramatic'): number {
  if (intensity === 'gentle') return 1.95;
  if (intensity === 'dramatic') return 2.75;
  return 2.35;
}

/* ---------- colour helpers ---------- */

function parseHex(hex: string): [number, number, number] {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [0, 1, 2].map((i) => parseInt(clean[i] + clean[i], 16)) as [number, number, number];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16)) as [number, number, number];
  }
  return [250, 246, 240];
}

/** Linear mix of two hex colours. t = 0 → a, t = 1 → b. */
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const f = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${f(ar, br)}, ${f(ag, bg)}, ${f(ab, bb)})`;
}

/* ---------- main component ---------- */

export const OpeningRitual: React.FC<OpeningRitualProps> = ({
  palette,
  monogram,
  coupleNames,
  weddingDate,
  eyebrow,
  intensity = 'standard',
  language,
  guestGreetingName,
  opening: openingProp,
  onComplete,
}) => {
  const [opening, setOpening] = useState(false);
  const completedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const reduceMotion = usePrefersReducedMotion();

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    onComplete();
  };

  useEffect(() => {
    if (reduceMotion) finish();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const startOpen = () => {
    if (opening) {
      finish();
      return;
    }
    setOpening(true);
    timerRef.current = window.setTimeout(finish, holdMs(intensity));
  };

  const tapLabel = language === 'my' ? 'နှိပ်၍ ဖွင့်ရန်' : 'Tap to open';
  const skipLabel = language === 'my' ? 'ကျော်မည်' : 'Skip';
  const displayFont = getDisplayFontClass(palette.displayFont);
  const backdropStyle = getAmbientBackdropStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;
  const dark = isHexDark(palette.bg);
  const showSeal = palette.ritualStyle !== 'minimal';
  const openingPreset = resolveOpeningPreset(openingProp, palette.ritualStyle);
  const isGateFold = isGateOpening(openingPreset);
  const sealLetters = (monogram || 'A&M').replace(/\s+/g, '').slice(0, 4);

  const colors: EnvelopeColors = useMemo(() => {
    const s = palette.surface;
    return dark
      ? {
          pocket: mix(s, '#000000', 0.22),
          flap: mix(s, '#ffffff', 0.05),
          liner: mix(palette.accent, palette.bg, 0.6),
          card: mix(s, '#ffffff', 0.1),
          line: hexToRgba(secondary, 0.34),
        }
      : {
          pocket: mix(s, secondary, 0.14),
          flap: mix(s, secondary, 0.07),
          liner: mix(palette.accent, s, 0.1),
          card: mix(s, '#ffffff', 0.55),
          line: hexToRgba(palette.accent, 0.22),
        };
  }, [palette, dark, secondary]);

  const shared: EnvelopeSharedProps = {
    opening,
    palette,
    secondary,
    colors,
    showSeal,
    sealLetters,
    displayFont,
    coupleNames,
    weddingDate,
    eyebrow,
    guestGreetingName,
    language,
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 text-center"
      style={backdropStyle}
      initial={{ opacity: 1 }}
      animate={{ opacity: opening ? 0 : 1 }}
      transition={{
        duration: 0.8,
        delay: opening ? fadeDelay(intensity) : 0,
        ease: 'easeInOut',
      }}
    >
      {/* soft vignette so the envelope reads as the focal point */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 46%, ${hexToRgba('#ffffff', dark ? 0.04 : 0.35)} 0%, transparent 55%), radial-gradient(ellipse at 50% 110%, ${hexToRgba(palette.accent, dark ? 0.22 : 0.12)} 0%, transparent 60%)`,
        }}
        aria-hidden="true"
      />
      <Sparkles opening={opening} accent={palette.accent} secondary={secondary} />

      <button
        type="button"
        onClick={finish}
        className="absolute right-4 z-40 min-h-[44px] rounded-full border px-5 text-[11px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-opacity hover:opacity-80"
        style={{
          top: 'max(1rem, env(safe-area-inset-top))',
          background: hexToRgba(palette.surface, 0.55),
          borderColor: hexToRgba(palette.accent, 0.22),
          color: palette.muted,
        }}
      >
        {skipLabel}
      </button>

      <div
        role="button"
        tabIndex={0}
        aria-label={tapLabel}
        onClick={startOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            startOpen();
          }
        }}
        className="relative z-10 w-full max-w-[21rem] sm:max-w-[24rem] cursor-pointer outline-none"
      >
        {/* headroom for the open flap */}
        <div className="envelope-stage mx-auto w-full pt-20 sm:pt-24">
          {isGateFold ? <GateFoldEnvelope {...shared} /> : <FlapEnvelope {...shared} />}
        </div>

        <motion.div
          className="mt-9 flex justify-center"
          animate={opening ? { opacity: 0, y: 6 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.span
            className="inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.28em]"
            style={{ color: palette.muted }}
            animate={opening || reduceMotion ? undefined : { opacity: [0.55, 1, 0.55] }}
            transition={
              opening || reduceMotion
                ? undefined
                : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <span className="h-px w-7" style={{ background: hexToRgba(palette.accent, 0.4) }} />
            {tapLabel}
            <span className="h-px w-7" style={{ background: hexToRgba(palette.accent, 0.4) }} />
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
};

/* ---------- shared types ---------- */

interface EnvelopeColors {
  pocket: string;
  flap: string;
  liner: string;
  card: string;
  line: string;
}

interface EnvelopeSharedProps {
  opening: boolean;
  palette: DesignPalette;
  secondary: string;
  colors: EnvelopeColors;
  showSeal: boolean;
  sealLetters: string;
  displayFont: string;
  coupleNames: string;
  weddingDate: string;
  eyebrow?: string;
  guestGreetingName?: string;
  language: Language;
}

/* ---------- sparkles (burst when the envelope opens) ---------- */

const SPARKLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 + (i % 2) * 0.35;
  const dist = 88 + ((i * 41) % 90);
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist * 0.8 - 36,
    size: 3 + (i % 3) * 1.5,
    delay: 0.55 + (i % 3) * 0.08,
  };
});

function Sparkles({
  opening,
  accent,
  secondary,
}: {
  opening: boolean;
  accent: string;
  secondary: string;
}) {
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-[46%] z-[5]"
      aria-hidden="true"
    >
      {SPARKLES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full"
          style={{
            width: p.size,
            height: p.size,
            background: i % 2 ? accent : secondary,
          }}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
          animate={
            opening
              ? { opacity: [0, 0.85, 0], x: p.dx, y: p.dy, scale: [0.4, 1, 0.6] }
              : { opacity: 0 }
          }
          transition={{ duration: 1.5, delay: p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

/* ---------- invitation card (what slides out) ---------- */

function InvitationCardFace({
  palette,
  colors,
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
  | 'colors'
  | 'displayFont'
  | 'coupleNames'
  | 'weddingDate'
  | 'eyebrow'
  | 'guestGreetingName'
  | 'language'
  | 'secondary'
>) {
  const long = coupleNames.length > 26;
  return (
    <div
      className="absolute inset-0 rounded-[3px]"
      style={{
        background: colors.card,
        border: `1px solid ${hexToRgba(secondary, 0.4)}`,
        boxShadow: `0 10px 26px -14px ${hexToRgba('#000000', 0.35)}`,
        color: palette.text,
      }}
    >
      {/* inner hairline frame */}
      <div
        className="absolute inset-[7px] rounded-[2px] border"
        style={{ borderColor: hexToRgba(secondary, 0.35) }}
      />
      <div className="relative flex h-full flex-col items-center justify-center gap-1.5 px-7 py-5 text-center">
        {guestGreetingName && (
          <p className="text-[11px] font-semibold tracking-wide" style={{ color: secondary }}>
            {language === 'my' ? `လေးစားရပါသော ${guestGreetingName}` : `For ${guestGreetingName}`}
          </p>
        )}
        <p
          className="text-[9px] uppercase tracking-[0.3em]"
          style={{ color: palette.muted }}
        >
          {eyebrow || (language === 'my' ? 'ဖိတ်စာ' : 'Invitation')}
        </p>
        <h1
          className={`font-semibold text-balance my-heading leading-[1.15] ${displayFont}`}
          style={{ fontSize: long ? '1.2rem' : '1.55rem', color: palette.text }}
        >
          {coupleNames}
        </h1>
        <div className="flex items-center gap-2 py-0.5" aria-hidden="true">
          <span className="h-px w-8" style={{ background: hexToRgba(secondary, 0.6) }} />
          <span
            className="block h-1.5 w-1.5 rotate-45"
            style={{ background: palette.accent }}
          />
          <span className="h-px w-8" style={{ background: hexToRgba(secondary, 0.6) }} />
        </div>
        <p
          className="text-[10px] font-medium uppercase tracking-[0.2em]"
          style={{ color: palette.muted }}
        >
          {weddingDate}
        </p>
      </div>
    </div>
  );
}

/* ---------- wax seal ---------- */

const SEAL_PATH = (() => {
  const pts: string[] = [];
  const steps = 90;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = 45 + 2.4 * Math.sin(7 * a + 0.6) + 1.3 * Math.sin(13 * a + 1.7);
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
})();

function WaxSeal({
  show,
  color,
  textColor,
  letters,
  displayFont,
  opening,
  top,
  rideWithFlap = false,
}: {
  show: boolean;
  color: string;
  textColor: string;
  letters: string;
  displayFont: string;
  opening: boolean;
  top: string;
  /** When true, seal is mounted on the flap face and should not independently fade. */
  rideWithFlap?: boolean;
}) {
  if (!show) return null;
  const dark = mix(color, '#000000', 0.35);
  const light = mix(color, '#ffffff', 0.3);
  return (
    <motion.div
      className="absolute left-1/2 z-40 flex items-center justify-center"
      style={{
        top,
        width: 68,
        height: 68,
        x: '-50%',
        y: '-50%',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      initial={{ scale: 1, opacity: 1 }}
      animate={
        rideWithFlap
          ? { scale: opening ? 0.96 : 1, opacity: 1 }
          : opening
            ? { scale: [1, 1.08, 0.92], opacity: [1, 1, 0], rotate: [0, -3, 5] }
            : { scale: 1, opacity: 1, rotate: 0 }
      }
      transition={
        rideWithFlap
          ? { duration: 0.85, ease: [0.4, 0, 0.2, 1] }
          : { duration: 0.55, ease: 'easeOut' }
      }
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="wax-body" cx="36%" cy="30%" r="80%">
            <stop offset="0%" stopColor={light} />
            <stop offset="55%" stopColor={color} />
            <stop offset="100%" stopColor={dark} />
          </radialGradient>
        </defs>
        {/* Solid offset shadow — no CSS filter (filters flatten preserve-3d). */}
        <path d={SEAL_PATH} fill="rgba(0,0,0,0.22)" transform="translate(2 3)" />
        <path d={SEAL_PATH} fill="url(#wax-body)" />
        <circle cx="50" cy="50" r="33" fill="none" stroke={dark} strokeOpacity="0.55" strokeWidth="1.6" />
        <circle cx="50" cy="50" r="33" fill="none" stroke={light} strokeOpacity="0.5" strokeWidth="0.7" transform="translate(0.8 0.9)" />
      </svg>
      <span
        className={`relative font-semibold tracking-[0.06em] ${displayFont}`}
        style={{
          color: textColor,
          fontSize: letters.length > 3 ? 12 : 15,
          textShadow: `0 1px 0 ${hexToRgba(dark, 0.7)}, 0 -1px 0 ${hexToRgba(light, 0.35)}`,
        }}
      >
        {letters}
      </span>
    </motion.div>
  );
}

/* ---------- classic flap envelope ---------- */

const FLAP_H = 56; // % of envelope height the flap reaches down
const V_TIP = 52; // % where the front pocket's V-notch tip sits

function FlapEnvelope(props: EnvelopeSharedProps) {
  const { opening, palette, colors, showSeal, sealLetters, displayFont } = props;
  const [flapBehind, setFlapBehind] = useState(false);

  // Tuck behind the pocket only after the flap has passed edge-on.
  useEffect(() => {
    if (!opening) {
      setFlapBehind(false);
      return;
    }
    const t = window.setTimeout(() => setFlapBehind(true), 1050);
    return () => window.clearTimeout(t);
  }, [opening]);

  const linerPattern = `repeating-linear-gradient(45deg, ${hexToRgba('#ffffff', 0.07)} 0 1.5px, transparent 1.5px 9px), repeating-linear-gradient(-45deg, ${hexToRgba('#ffffff', 0.07)} 0 1.5px, transparent 1.5px 9px)`;
  const bodyShadow = `0 18px 32px ${hexToRgba('#000000', 0.14)}, 0 2px 6px ${hexToRgba('#000000', 0.06)}`;

  return (
    // Parent owns perspective. Never put filter/perspective() on the rotating flap —
    // Motion's composed perspective() matrix was lifting the hinge off the crease.
    <div
      className="relative w-full aspect-[3/2]"
      style={{
        perspective: '1400px',
        perspectiveOrigin: '50% 0%',
      }}
    >
      {/* 1 · back panel / liner */}
      <div
        className="absolute inset-0 z-[1] rounded-[4px]"
        style={{
          background: `${linerPattern}, ${colors.liner}`,
          border: `1px solid ${colors.line}`,
          boxShadow: bodyShadow,
        }}
      />

      {/* 2 · card, tucked inside — rises once the flap is clearing */}
      <motion.div
        className="absolute left-[5%] right-[5%] top-0 z-10"
        style={{ height: '94%' }}
        initial={{ y: '10%', scale: 0.985, opacity: 0.98 }}
        animate={
          opening
            ? { y: '-68%', scale: 1.035, opacity: 1 }
            : { y: '10%', scale: 0.985, opacity: 0.98 }
        }
        transition={{
          duration: 1.2,
          delay: opening ? 0.7 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <InvitationCardFace {...props} />
      </motion.div>

      {/* 3 · front pocket with V notch */}
      <svg
        className="absolute inset-0 z-20 h-full w-full overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pocket-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.07" />
          </linearGradient>
        </defs>
        <polygon points={`0,0 50,${V_TIP} 100,0 100,100 0,100`} fill={colors.pocket} />
        <polygon points={`0,0 50,${V_TIP} 0,100`} fill="#000000" fillOpacity="0.035" />
        <polygon points={`100,0 50,${V_TIP} 100,100`} fill="#000000" fillOpacity="0.02" />
        <polygon points={`0,100 50,${V_TIP} 100,100`} fill="#ffffff" fillOpacity="0.2" />
        <polygon points={`0,0 50,${V_TIP} 100,0 100,100 0,100`} fill="url(#pocket-shade)" />
        <g stroke={colors.line} strokeWidth="1" vectorEffect="non-scaling-stroke" fill="none">
          <polyline points={`0,0 50,${V_TIP} 100,0`} vectorEffect="non-scaling-stroke" />
          <polyline points={`0,100 50,${V_TIP} 100,100`} vectorEffect="non-scaling-stroke" />
          <polyline points="0,0 0,100 100,100 100,0" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>

      {/* Crease cover — masks any sub-pixel seam while the flap swings */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[35]"
        style={{
          height: 3,
          background: `linear-gradient(180deg, ${hexToRgba(colors.flap, 0.95)}, ${hexToRgba(colors.flap, 0)})`,
          opacity: flapBehind ? 0 : 1,
          transition: 'opacity 0.2s linear',
        }}
      />

      {/* 4 · hinged flap — plain CSS transform so origin stays pinned at the crease */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: `${FLAP_H}%`,
          transformOrigin: 'center top',
          transformStyle: 'preserve-3d',
          zIndex: flapBehind ? 5 : 30,
          transform: opening ? 'rotateX(-160deg)' : 'rotateX(0deg)',
          transition: opening
            ? 'transform 1.3s cubic-bezier(0.4, 0, 0.2, 1) 0.05s'
            : 'transform 0.45s ease',
          willChange: 'transform',
        }}
      >
        {/* outside face */}
        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transformStyle: 'preserve-3d',
          }}
        >
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="flap-shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.06" />
              </linearGradient>
            </defs>
            <polygon points="0,0 100,0 50,100" fill={colors.flap} />
            <polygon points="0,0 100,0 50,100" fill="url(#flap-shade)" />
            <polygon
              points="0,0 100,0 50,100"
              fill="none"
              stroke={colors.line}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>

          <WaxSeal
            show={showSeal}
            color={palette.accent}
            textColor={palette.accentText || '#ffffff'}
            letters={sealLetters}
            displayFont={displayFont}
            opening={opening}
            top="92%"
            rideWithFlap
          />
        </div>

        {/* inside face (liner) */}
        <div
          className="absolute inset-0"
          style={{
            transform: 'rotateX(180deg)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points="0,0 100,0 50,100" fill={colors.liner} />
            <polygon
              points="0,0 100,0 50,100"
              fill="none"
              stroke={colors.line}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          <div
            className="absolute inset-0"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              background: linerPattern,
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------- gate-fold (double door) envelope ---------- */

function GateFoldEnvelope(props: EnvelopeSharedProps) {
  const { opening, palette, secondary, colors, showSeal, sealLetters, displayFont } = props;

  const door = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    return (
      <motion.div
        className="absolute inset-y-0 w-1/2"
        style={{
          [isLeft ? 'left' : 'right']: 0,
          transformOrigin: isLeft ? 'left center' : 'right center',
          transformPerspective: 1200,
          background: `linear-gradient(${isLeft ? 90 : 270}deg, ${hexToRgba('#ffffff', 0.05)}, transparent 45%, ${hexToRgba('#000000', 0.18)}), ${colors.pocket}`,
          border: `1px solid ${colors.line}`,
          [isLeft ? 'borderRight' : 'borderLeft']: `1px solid ${hexToRgba(secondary, 0.5)}`,
        }}
        initial={{ rotateY: 0 }}
        animate={{ rotateY: opening ? (isLeft ? -108 : 108) : 0 }}
        transition={{ duration: 1.1, delay: opening ? 0.3 : 0, ease: [0.45, 0.05, 0.25, 1] }}
      >
        {/* inset gilded frame */}
        <div
          className="absolute inset-[9px] border"
          style={{
            borderColor: hexToRgba(secondary, 0.55),
            [isLeft ? 'borderRightWidth' : 'borderLeftWidth']: 0,
          }}
        />
        <div
          className="absolute inset-[15px] border"
          style={{
            borderColor: hexToRgba(secondary, 0.22),
            [isLeft ? 'borderRightWidth' : 'borderLeftWidth']: 0,
          }}
        />
        {/* small diamond ornaments */}
        <span
          className="absolute top-[22px] block h-1.5 w-1.5 rotate-45"
          style={{ [isLeft ? 'left' : 'right']: 22, background: secondary }}
        />
        <span
          className="absolute bottom-[22px] block h-1.5 w-1.5 rotate-45"
          style={{ [isLeft ? 'left' : 'right']: 22, background: secondary }}
        />
      </motion.div>
    );
  };

  return (
    <div
      className="relative w-full aspect-[3/2]"
      style={{ boxShadow: `0 22px 36px -18px ${hexToRgba('#000000', 0.32)}` }}
    >
      <motion.div
        className="absolute inset-[3%] z-[5]"
        initial={{ scale: 0.96, y: 0 }}
        animate={opening ? { scale: 1.07, y: -6 } : { scale: 0.96, y: 0 }}
        transition={{ duration: 1.2, delay: opening ? 0.45 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        <InvitationCardFace {...props} />
      </motion.div>

      <div className="absolute inset-0 z-20">
        {door('left')}
        {door('right')}
      </div>

      <WaxSeal
        show={showSeal}
        color={palette.accent}
        textColor={palette.accentText || '#ffffff'}
        letters={sealLetters}
        displayFont={displayFont}
        opening={opening}
        top="50%"
      />
    </div>
  );
}
