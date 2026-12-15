import React from 'react';
import { motion } from 'motion/react';
import { DesignId, SanitizedSvgData } from '../../types/invitation';
import {
  DesignPalette,
  getCardSurfaceStyle,
  getDisplayFontClass,
  getRadiusClass,
  getShadowClass,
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

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={secondary}
          strokeWidth="0.9"
          strokeOpacity="0.42"
        />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke={palette.accent}
          strokeWidth="0.8"
          strokeOpacity="0.35"
        />
      </svg>

      <div
        className="absolute inset-[18%] rounded-full flex items-center justify-center border"
        style={{
          background: palette.surface,
          borderColor: hexToRgba(secondary, 0.35),
          boxShadow: `0 6px 16px -12px ${hexToRgba(secondary, 0.4)}`,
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

/** Solid stationery frame with optional Kanote corners — no frosted glass nesting. */
export const KanoteRoyalFrame: React.FC<{
  palette: DesignPalette;
  children: React.ReactNode;
}> = ({ palette, children }) => {
  const radiusClass = getRadiusClass(palette.borderRadius);
  const shadowClass = getShadowClass(palette.shadowPreset);
  const cardStyle = getCardSurfaceStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;

  return (
    <div
      className={`relative mx-auto max-w-4xl border px-6 sm:px-12 pt-12 pb-10 overflow-hidden ${radiusClass} ${shadowClass}`}
      style={cardStyle}
    >
      {palette.kanoteBorderMode !== 'none' && (
        <KanotePatternBorder
          mode={palette.kanoteBorderMode}
          patternId={palette.kanotePatternId}
          accent={palette.accent}
          secondary={secondary}
          customSvg={palette.customSvg}
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export const BotanicalOrchidCorners: React.FC<{ palette: DesignPalette }> = ({ palette }) => (
  <KanotePatternBorder
    mode="corners"
    patternId="botanical-orchid-vine"
    accent={palette.accent}
    secondary={palette.accentSecondary}
  />
);

export const GardenRoseCorners: React.FC<{ palette: DesignPalette }> = ({ palette }) => (
  <KanotePatternBorder
    mode="corners"
    patternId="rose-petal-scroll"
    accent={palette.accent}
    secondary={palette.accentSecondary}
  />
);

export const CelestialStarfield: React.FC<{ accent: string; secondary?: string }> = ({
  accent,
  secondary,
}) => {
  const sec = secondary || accent;
  const stars = [
    { top: '12%', left: '10%', size: 8, delay: 0 },
    { top: '18%', left: '88%', size: 10, delay: 0.9 },
    { top: '42%', left: '7%', size: 7, delay: 1.6 },
    { top: '65%', left: '91%', size: 9, delay: 0.4 },
    { top: '82%', left: '14%', size: 7, delay: 1.2 },
  ];
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {stars.map((s, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute"
          style={{ top: s.top, left: s.left, width: s.size * 2, height: s.size * 2 }}
          animate={{ opacity: [0.18, 0.55, 0.18], scale: [0.9, 1.08, 0.9] }}
          transition={{ duration: 4.5, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}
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
}> = ({ accent, secondary, count = 10 }) => {
  const sec = secondary || accent;
  const pieces = Array.from({ length: Math.min(count, 14) }, (_, i) => ({
    left: `${6 + ((i * 9) % 88)}%`,
    top: `${8 + ((i * 13) % 70)}%`,
    size: 4 + (i % 3),
    rotate: (i * 37) % 360,
    delay: (i % 5) * 0.35,
    duration: 7 + (i % 4),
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
          }}
          initial={{ opacity: 0.15, y: 0, rotate: p.rotate }}
          animate={{ opacity: [0.12, 0.35, 0.12], y: [0, 18, 0], rotate: [p.rotate, p.rotate + 40, p.rotate] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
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
  const sec = secondary || accent;
  const particles = Array.from({ length: Math.min(count, 5) }, (_, i) => ({
    left: `${12 + ((i * 18) % 76)}%`,
    top: `${14 + ((i * 21) % 70)}%`,
    size: 6 + (i % 2) * 2,
    delay: (i % 3) * 1.4,
    duration: 11 + (i % 3) * 2,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {particles.map((p, idx) => (
        <motion.div
          key={idx}
          className="absolute rounded-full blur-[1.5px]"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: idx % 2 === 0 ? accent : sec,
          }}
          initial={{ opacity: 0.04, y: 0 }}
          animate={{ opacity: [0.03, 0.1, 0.03], y: [-8, 10, -8] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
};

export const ShowcaseCardDecorations: React.FC<{
  designId: DesignId;
  palette: DesignPalette;
}> = ({ palette }) => {
  const mode = palette.kanoteBorderMode === 'none' ? 'corners' : palette.kanoteBorderMode;
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at top right, ${palette.accent}18, transparent 58%)`,
        }}
        aria-hidden="true"
      />
      <KanotePatternBorder
        mode={mode}
        patternId={palette.kanotePatternId}
        accent={palette.accent}
        secondary={palette.accentSecondary}
        customSvg={palette.customSvg}
      />
    </>
  );
};
