import React from 'react';
import { motion } from 'motion/react';
import { DesignId, SanitizedSvgData } from '../../types/invitation';
import {
  DesignPalette,
  getCardSurfaceStyle,
  getDisplayFontClass,
  getGlassTileStyle,
  getRadiusClass,
  getShadowClass,
} from '../../utils/plans';
import { KanoteDividerGraphic, KanotePatternBorder } from './KanotePatternBorder';

export const MonogramCrest: React.FC<{
  letters: string;
  designId: DesignId;
  palette: DesignPalette;
  size?: number;
}> = ({ letters, palette, size = 96 }) => {
  const displayLetters = letters?.trim() || 'A & M';
  const secondary = palette.accentSecondary || palette.accent;
  const displayFont = getDisplayFontClass(palette.displayFont);
  const discGlass = getGlassTileStyle(palette);

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 120 120"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
      >
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.0"
          strokeOpacity="0.55"
          strokeDasharray="3 5"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke={secondary}
          strokeWidth="0.9"
          strokeOpacity="0.48"
        />
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d="M60 4 C62 8, 62 11, 60 14 C58 11, 58 8, 60 4 Z"
            fill={palette.accent}
            fillOpacity="0.8"
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
      </motion.svg>

      <div
        className="absolute inset-[16%] rounded-full flex items-center justify-center border card-3d-soft"
        style={discGlass}
      >
        <span
          className={`text-sm sm:text-base font-bold tracking-[0.14em] ${displayFont}`}
          style={{ color: palette.accent }}
        >
          {displayLetters}
        </span>
      </div>
    </div>
  );
};

/* Editorial 3D Frosted Glass Frame with optional Kanote corners and metallic border */
export const KanoteRoyalFrame: React.FC<{
  palette: DesignPalette;
  children: React.ReactNode;
}> = ({ palette, children }) => {
  const radiusClass = getRadiusClass(palette.borderRadius);
  const shadowClass = getShadowClass(palette.shadowPreset);
  const glassCardStyle = getCardSurfaceStyle(palette);
  const secondary = palette.accentSecondary || palette.accent;

  return (
    <div
      className={`relative mx-auto max-w-4xl border px-6 sm:px-12 pt-12 pb-10 overflow-hidden ${radiusClass} ${shadowClass}`}
      style={glassCardStyle}
    >
      <div
        className={`pointer-events-none absolute inset-2.5 border ${radiusClass}`}
        style={{ borderColor: `${secondary}38` }}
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

export const AmbientPetalLayer: React.FC<{
  accent: string;
  secondary?: string;
  count?: number;
}> = ({ accent, secondary, count = 6 }) => {
  const sec = secondary || accent;
  const particles = Array.from({ length: count }, (_, i) => ({
    left: `${8 + ((i * 15) % 84)}%`,
    top: `${10 + ((i * 19) % 78)}%`,
    size: 8 + (i % 3) * 3,
    delay: (i % 4) * 1.1,
    duration: 9 + (i % 4) * 2.5,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {particles.map((p, idx) => (
        <motion.div
          key={idx}
          className="absolute rounded-full blur-[1px]"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: idx % 2 === 0 ? accent : sec,
          }}
          initial={{ opacity: 0.06, y: 0 }}
          animate={{ opacity: [0.05, 0.16, 0.05], y: [-10, 14, -10] }}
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
