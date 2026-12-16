import React from 'react';
import { motion } from 'motion/react';
import { DesignId, SanitizedSvgData } from '../../types/invitation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import {
  DesignPalette,
  getDisplayFontClass,
  hexToRgba,
} from '../../utils/plans';
import { KanoteDividerGraphic, KanotePatternBorder } from './KanotePatternBorder';

export const MonogramCrest: React.FC<{
  letters: string;
  designId: DesignId;
  palette: DesignPalette;
  size?: number;
}> = ({ letters, palette, size = 96 }) => {
  const displayLetters = letters?.trim() || '•';
  const secondary = palette.accentSecondary || palette.accent;
  const displayFont = getDisplayFontClass(palette.displayFont);
  const foilId = `foil-${palette.id || 'crest'}`;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={foilId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={secondary} stopOpacity="0.95" />
            <stop offset="45%" stopColor="#F4E6C3" stopOpacity="0.9" />
            <stop offset="100%" stopColor={palette.accent} stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="none" stroke={`url(#${foilId})`} strokeWidth="1.15" />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke={`url(#${foilId})`}
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
      </svg>

      <div
        className="absolute inset-[18%] rounded-full flex items-center justify-center border"
        style={{
          background: palette.surface,
          borderColor: hexToRgba(secondary, 0.4),
          boxShadow: `0 6px 16px -12px ${hexToRgba(secondary, 0.45)}, inset 0 1px 0 ${hexToRgba('#fff', 0.35)}`,
        }}
      >
        <span
          className={`whitespace-nowrap font-semibold ${displayFont}`}
          style={{
            color: palette.accent,
            letterSpacing: '0.06em',
            fontSize: Math.max(11, Math.round(size * (displayLetters.replace(/\s+/g, '').length > 3 ? 0.15 : 0.19))),
          }}
        >
          {displayLetters.replace(/\s*&\s*/g, '\u2009&\u2009')}
        </span>
      </div>
    </div>
  );
};

export const CelestialStarfield: React.FC<{ accent: string; secondary?: string }> = ({
  accent,
  secondary,
}) => {
  const reduceMotion = usePrefersReducedMotion();
  const sec = secondary || accent;
  const stars = [
    { top: '12%', left: '10%', size: 8, delay: 0 },
    { top: '18%', left: '88%', size: 10, delay: 0.9 },
    { top: '65%', left: '91%', size: 9, delay: 0.4 },
  ];
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {stars.map((s, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute"
          style={{ top: s.top, left: s.left, width: s.size * 2, height: s.size * 2, opacity: reduceMotion ? 0.28 : undefined }}
          animate={reduceMotion ? undefined : { opacity: [0.18, 0.55, 0.18], scale: [0.9, 1.08, 0.9] }}
          transition={reduceMotion ? undefined : { duration: 4.5, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}
        >
          <path
            d="M12 2 L13.6 10.4 L22 12 L13.6 13.6 L12 22 L10.4 13.6 L2 12 L10.4 10.4 Z"
            fill={idx % 2 === 0 ? accent : sec}
          />
        </motion.svg>
      ))}
    </div>
  );
};

export const ArtDecoSunburst: React.FC<{ accent: string; secondary?: string }> = ({
  accent,
  secondary,
}) => {
  const sec = secondary || accent;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] flex justify-center overflow-hidden z-0" aria-hidden="true">
      <div
        className="w-[720px] h-[420px] opacity-20"
        style={{
          background: `radial-gradient(ellipse at top center, ${accent}33 0%, ${sec}12 45%, transparent 72%)`,
        }}
      />
    </div>
  );
};

export const SectionOrnamentDivider: React.FC<{
  designId?: DesignId;
  accent: string;
  secondary?: string;
  patternId?: string;
  customSvg?: SanitizedSvgData;
  style?: React.CSSProperties;
}> = ({ designId = 'shwe-maroon', accent, secondary, patternId, customSvg, style }) => {
  const defaultPatternMap: Record<string, string> = {
    'shwe-maroon': 'kanote-lotus-scroll',
    'emerald-champagne': 'botanical-orchid-vine',
    'midnight-silver': 'celestial-horizon',
    'ivory-rosegold': 'rose-petal-scroll',
    'noir-deco': 'editorial-arch-corner',
    'baroque-gold-frame': 'rose-petal-scroll',
    'porcelain-toile-floral': 'botanical-orchid-vine',
    'applique-lace-ivory': 'rose-petal-scroll',
    'glass-garden-botanical': 'botanical-orchid-vine',
    'royal-editorial-luxury': 'editorial-arch-corner',
  };
  const resolvedPattern = patternId || defaultPatternMap[designId] || 'kanote-lotus-scroll';

  const graphic = (
    <KanoteDividerGraphic
      patternId={resolvedPattern}
      accent={accent}
      secondary={secondary}
      customSvg={customSvg}
    />
  );
  if (!style) return graphic;
  return <div style={style}>{graphic}</div>;
};

export const AmbientConfetti: React.FC<{
  accent: string;
  secondary?: string;
  count?: number;
}> = ({ accent, secondary, count = 8 }) => {
  const reduceMotion = usePrefersReducedMotion();
  const sec = secondary || accent;
  const pieces = Array.from({ length: Math.min(count, 8) }, (_, i) => ({
    left: `${6 + ((i * 11) % 88)}%`,
    top: `${8 + ((i * 15) % 70)}%`,
    size: 4 + (i % 3),
    rotate: (i * 37) % 360,
    delay: (i % 4) * 0.35,
    duration: 7 + (i % 3),
    color: i % 3 === 0 ? accent : i % 3 === 1 ? sec : hexToRgba(accent, 0.55),
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {pieces.map((p, idx) => (
        <motion.span
          key={idx}
          className="absolute block rounded-[1px]"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size * 1.6,
            backgroundColor: p.color,
            opacity: reduceMotion ? 0.18 : undefined,
          }}
          initial={{ opacity: 0.15, y: 0, rotate: p.rotate }}
          animate={
            reduceMotion
              ? undefined
              : { opacity: [0.12, 0.35, 0.12], y: [0, 18, 0], rotate: [p.rotate, p.rotate + 40, p.rotate] }
          }
          transition={
            reduceMotion ? undefined : { duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }
          }
        />
      ))}
    </div>
  );
};

export const AmbientPetalLayer: React.FC<{
  accent: string;
  secondary?: string;
  count?: number;
}> = ({ accent, secondary, count = 3 }) => {
  const reduceMotion = usePrefersReducedMotion();
  const sec = secondary || accent;
  const particles = Array.from({ length: Math.min(count, 3) }, (_, i) => ({
    left: `${12 + ((i * 22) % 76)}%`,
    top: `${14 + ((i * 24) % 70)}%`,
    size: 7 + (i % 2) * 2,
    delay: (i % 3) * 1.4,
    duration: 11 + (i % 3) * 2,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {particles.map((p, idx) => (
        <motion.div
          key={idx}
          className="absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: idx % 2 === 0 ? accent : sec,
            opacity: reduceMotion ? 0.08 : undefined,
            boxShadow: `0 0 12px 4px ${hexToRgba(idx % 2 === 0 ? accent : sec, 0.22)}`,
          }}
          initial={{ opacity: 0.05, y: 0 }}
          animate={reduceMotion ? undefined : { opacity: [0.04, 0.12, 0.04], y: [-6, 8, -6] }}
          transition={
            reduceMotion ? undefined : { duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }
          }
        />
      ))}
    </div>
  );
};

export const ShowcaseCardDecorations: React.FC<{
  designId: DesignId;
  palette: DesignPalette;
}> = ({ palette }) => {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at top right, ${palette.accent}18, transparent 58%)`,
        }}
        aria-hidden="true"
      />
      {palette.kanoteBorderMode !== 'none' && (
        <KanotePatternBorder
          mode={palette.kanoteBorderMode}
          patternId={palette.kanotePatternId}
          accent={palette.accent}
          secondary={palette.accentSecondary}
          customSvg={palette.customSvg}
        />
      )}
    </>
  );
};
