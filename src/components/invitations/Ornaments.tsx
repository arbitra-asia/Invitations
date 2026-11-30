import React from 'react';
import { motion } from 'motion/react';
import { DesignId } from '../../types/invitation';
import { DesignPalette } from '../../utils/plans';

export const MonogramCrest: React.FC<{
  letters: string;
  designId: DesignId;
  palette: DesignPalette;
  size?: number;
}> = ({ letters, designId, palette, size = 112 }) => {
  const displayLetters = letters?.trim() || 'A & M';
  const secondary = palette.accentSecondary || palette.accent;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 140 140"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 64, repeat: Infinity, ease: 'linear' }}
      >
        {designId === 'shwe-maroon' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.3">
            <circle cx="70" cy="70" r="60" strokeOpacity="0.35" strokeDasharray="2 4" />
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 30} 70 70)`}>
                <path
                  d="M70 6 C76 16, 82 22, 70 30 C58 22, 64 16, 70 6 Z"
                  fill={i % 2 === 0 ? palette.accent : secondary}
                  fillOpacity="0.16"
                />
                <path d="M70 10 C75 18, 79 20, 75 26" strokeOpacity="0.7" />
              </g>
            ))}
          </g>
        )}

        {designId === 'emerald-champagne' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.2">
            <circle cx="70" cy="70" r="56" strokeOpacity="0.4" />
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 45} 70 70)`}>
                <path
                  d="M70 12 Q80 24 70 34 Q60 24 70 12 Z"
                  fill={i % 2 === 0 ? palette.accent : secondary}
                  fillOpacity="0.2"
                />
                <circle cx="70" cy="10" r="2.2" fill={secondary} />
              </g>
            ))}
          </g>
        )}

        {designId === 'midnight-silver' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.1">
            <circle cx="70" cy="70" r="58" strokeOpacity="0.35" strokeDasharray="3 5" />
            <ellipse cx="70" cy="70" rx="62" ry="28" transform="rotate(-25 70 70)" strokeOpacity="0.45" />
            <ellipse cx="70" cy="70" rx="62" ry="28" transform="rotate(25 70 70)" strokeOpacity="0.45" />
            {Array.from({ length: 8 }).map((_, i) => (
              <polygon
                key={i}
                points="70,8 72,14 78,16 72,18 70,24 68,18 62,16 68,14"
                fill={secondary}
                fillOpacity="0.65"
                stroke="none"
                transform={`rotate(${i * 45} 70 70)`}
              />
            ))}
          </g>
        )}

        {designId === 'ivory-rosegold' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.15">
            <circle cx="70" cy="70" r="56" strokeOpacity="0.4" />
            {Array.from({ length: 10 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 36} 70 70)`}>
                <path
                  d="M70 11 C79 18, 79 27, 70 31 C61 27, 61 18, 70 11 Z"
                  fill={i % 2 === 0 ? palette.accent : secondary}
                  fillOpacity="0.18"
                />
              </g>
            ))}
          </g>
        )}

        {designId === 'noir-deco' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.3">
            <polygon points="70,8 132,70 70,132 8,70" strokeOpacity="0.6" />
            <polygon points="70,16 124,70 70,124 16,70" strokeOpacity="0.35" transform="rotate(45 70 70)" />
            {Array.from({ length: 16 }).map((_, i) => (
              <line
                key={i}
                x1="70"
                y1="14"
                x2="70"
                y2="24"
                strokeOpacity="0.5"
                transform={`rotate(${i * 22.5} 70 70)`}
              />
            ))}
          </g>
        )}
      </motion.svg>

      {/* Static inner medallion with monogram */}
      <div
        className="absolute inset-[18%] rounded-full flex items-center justify-center border shadow-xs"
        style={{
          backgroundColor: palette.surface,
          borderColor: `${palette.accent}77`,
        }}
      >
        <span
          className="text-base sm:text-lg font-semibold tracking-widest"
          style={{ color: palette.accent }}
        >
          {displayLetters}
        </span>
      </div>
    </div>
  );
};

/* Lush Myanmar Kanote Lotus Pediment & Curled Corners (Shwe Maroon) */
export const KanoteRoyalFrame: React.FC<{
  palette: DesignPalette;
  children: React.ReactNode;
}> = ({ palette, children }) => {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div
      className="relative mx-auto max-w-3xl rounded-[2rem] border-2 px-5 sm:px-10 pt-16 pb-12 overflow-hidden shadow-sm"
      style={{
        backgroundColor: palette.surface,
        borderColor: `${palette.accent}66`,
      }}
    >
      {/* Inner hairline border */}
      <div
        className="pointer-events-none absolute inset-3 rounded-[1.5rem] border"
        style={{ borderColor: `${palette.accent}33` }}
      />

      {/* Top Centered Myanmar Kanote Crown & Lotus Scroll */}
      <div className="pointer-events-none absolute top-0 inset-x-0 flex justify-center" aria-hidden="true">
        <svg viewBox="0 0 420 110" className="w-[340px] sm:w-[420px] h-24 overflow-visible">
          <defs>
            <linearGradient id="kanoteGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.accent} stopOpacity="0.65" />
              <stop offset="50%" stopColor={palette.accent} stopOpacity="1" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0.8" />
            </linearGradient>
          </defs>
          {/* Central Pyatthat Lotus Crest */}
          <motion.path
            d="M210 8 C218 22, 228 24, 220 38 C234 32, 244 42, 228 52 C216 58, 210 64, 210 64 C210 64, 204 58, 192 52 C176 42, 186 32, 200 38 C192 24, 202 22, 210 8 Z"
            fill={palette.accent}
            fillOpacity="0.18"
            stroke="url(#kanoteGold)"
            strokeWidth="1.6"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
          />
          {/* Left & Right Kanote Flame Arabesques */}
          <motion.path
            d="M192 42 C164 20, 128 24, 108 48 C96 62, 74 56, 68 42 C64 32, 78 24, 86 34 C92 42, 78 52, 62 44 C42 34, 26 42, 18 58"
            fill="none"
            stroke="url(#kanoteGold)"
            strokeWidth="1.6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, ease: 'easeOut' }}
          />
          <motion.path
            d="M228 42 C256 20, 292 24, 312 48 C324 62, 346 56, 352 42 C356 32, 342 24, 334 34 C328 42, 342 52, 358 44 C378 34, 394 42, 402 58"
            fill="none"
            stroke="url(#kanoteGold)"
            strokeWidth="1.6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, ease: 'easeOut' }}
          />
          {/* Secondary floral tendrils & lotus buds */}
          <path d="M168 38 C154 52, 140 50, 134 38" fill="none" stroke={secondary} strokeWidth="1.2" strokeOpacity="0.7" />
          <path d="M252 38 C266 52, 280 50, 286 38" fill="none" stroke={secondary} strokeWidth="1.2" strokeOpacity="0.7" />
          <circle cx="134" cy="36" r="3.2" fill={secondary} fillOpacity="0.6" />
          <circle cx="286" cy="36" r="3.2" fill={secondary} fillOpacity="0.6" />
          <circle cx="210" cy="34" r="3.5" fill={palette.accent} />
        </svg>
      </div>

      {/* 4 Animated Kanote Floral Corner Flourishes */}
      {[
        'top-3 left-3',
        'top-3 right-3 -scale-x-100',
        'bottom-3 left-3 -scale-y-100',
        'bottom-3 right-3 -scale-x-100 -scale-y-100',
      ].map((pos, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 110 110"
          className={`pointer-events-none absolute ${pos} w-20 h-20 sm:w-24 sm:h-24`}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 0.9, scale: 1 }}
          transition={{ duration: 0.9, delay: idx * 0.1 }}
        >
          <path
            d="M10 92 C10 48, 32 16, 92 10"
            fill="none"
            stroke={palette.accent}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M16 74 C24 44, 44 26, 76 18"
            fill="none"
            stroke={secondary}
            strokeWidth="1.1"
            strokeOpacity="0.7"
          />
          {/* Kanote curled leaf */}
          <path
            d="M22 52 C14 38, 22 24, 34 26 C42 28, 40 40, 30 38 C24 37, 25 30, 30 30"
            fill={palette.accent}
            fillOpacity="0.16"
            stroke={palette.accent}
            strokeWidth="1.2"
          />
          {/* 5-petal Padauk blossom */}
          <g transform="translate(22 22)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-6"
                rx="3.2"
                ry="5"
                fill={secondary}
                fillOpacity="0.35"
                stroke={palette.accent}
                strokeWidth="0.9"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.2" fill={palette.accent} />
          </g>
        </motion.svg>
      ))}

      <div className="relative z-10">{children}</div>
    </div>
  );
};

/* Lush Botanical Orchid & Eucalyptus Wreath Corners (Emerald & Champagne) */
export const BotanicalOrchidCorners: React.FC<{ palette: DesignPalette }> = ({ palette }) => {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {[
        'top-0 left-0',
        'bottom-0 right-0 rotate-180',
      ].map((pos, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 240 240"
          className={`absolute ${pos} w-44 h-44 sm:w-56 sm:h-56`}
          animate={{ rotate: [0, 1.8, 0, -1.5, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Flowing botanical stems */}
          <motion.path
            d="M14 220 C24 140, 56 68, 178 20"
            fill="none"
            stroke={palette.accent}
            strokeWidth="1.8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6 }}
          />
          <motion.path
            d="M36 185 C62 128, 92 92, 152 64"
            fill="none"
            stroke={secondary}
            strokeWidth="1.3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, delay: 0.2 }}
          />
          {/* Leaves */}
          {[
            [42, 158, -32],
            [64, 118, -18],
            [92, 86, -12],
            [128, 56, 10],
            [74, 146, 38],
            [106, 112, 42],
          ].map(([x, y, r], i) => (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx="15"
              ry="6.5"
              fill={i % 2 === 0 ? palette.accent : secondary}
              fillOpacity="0.24"
              stroke={palette.accent}
              strokeWidth="1"
              transform={`rotate(${r} ${x} ${y})`}
            />
          ))}
          {/* Layered Orchid Blossoms */}
          {[
            { cx: 52, cy: 62, s: 1 },
            { cx: 102, cy: 36, s: 0.82 },
            { cx: 34, cy: 108, s: 0.75 },
          ].map((fl, fIdx) => (
            <g key={fIdx} transform={`translate(${fl.cx} ${fl.cy}) scale(${fl.s})`}>
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-10"
                  rx="5.5"
                  ry="9.5"
                  fill={fIdx === 1 ? secondary : palette.surface}
                  fillOpacity="0.88"
                  stroke={palette.accent}
                  strokeWidth="1"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="4" fill={secondary} />
            </g>
          ))}
        </motion.svg>
      ))}
    </div>
  );
};

/* Layered Garden Roses & Eucalyptus Bouquets (Ivory & Rose Gold) */
export const GardenRoseCorners: React.FC<{ palette: DesignPalette }> = ({ palette }) => {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {[
        'top-0 left-0',
        'top-0 right-0 -scale-x-100',
        'bottom-0 left-0 -scale-y-100',
        'bottom-0 right-0 -scale-x-100 -scale-y-100',
      ].map((pos, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 180 180"
          className={`absolute ${pos} w-36 h-36 sm:w-44 sm:h-44`}
          animate={{ scale: [1, 1.025, 1] }}
          transition={{ duration: 7, repeat: Infinity, delay: idx * 0.5 }}
        >
          {/* Rose sprigs & leaves */}
          <path d="M16 142 C24 88, 54 44, 140 18" fill="none" stroke={secondary} strokeWidth="1.4" strokeOpacity="0.7" />
          <ellipse cx="76" cy="52" rx="14" ry="6" fill={secondary} fillOpacity="0.22" stroke={secondary} strokeWidth="0.9" transform="rotate(-24 76 52)" />
          <ellipse cx="44" cy="88" rx="14" ry="6" fill={secondary} fillOpacity="0.22" stroke={secondary} strokeWidth="0.9" transform="rotate(35 44 88)" />

          {/* Main layered Garden Rose */}
          <g transform="translate(38 38)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-12"
                rx="8"
                ry="11"
                fill={palette.accent}
                fillOpacity="0.18"
                stroke={palette.accent}
                strokeWidth="0.9"
                transform={`rotate(${deg})`}
              />
            ))}
            {[22, 94, 166, 238, 310].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-7"
                rx="6"
                ry="8"
                fill={palette.accent}
                fillOpacity="0.32"
                stroke={palette.accent}
                strokeWidth="0.9"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="4.5" fill={palette.accent} fillOpacity="0.8" />
          </g>

          {/* Secondary Rosebud */}
          <g transform="translate(82 24) scale(0.65)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-9"
                rx="6"
                ry="9"
                fill={secondary}
                fillOpacity="0.3"
                stroke={palette.accent}
                strokeWidth="1"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="3.5" fill={palette.accent} />
          </g>
        </motion.svg>
      ))}
    </div>
  );
};

/* Celestial Starfield, Moonflowers & Constellations (Midnight & Silver) */
export const CelestialStarfield: React.FC<{ accent: string; secondary?: string }> = ({ accent, secondary }) => {
  const sec = secondary || accent;
  const stars = [
    { cx: 10, cy: 14, r: 1.5, delay: 0.1 },
    { cx: 24, cy: 8, r: 1.1, delay: 0.4 },
    { cx: 42, cy: 18, r: 1.7, delay: 0.2 },
    { cx: 64, cy: 10, r: 1.3, delay: 0.6 },
    { cx: 84, cy: 20, r: 1.6, delay: 0.3 },
    { cx: 92, cy: 9, r: 1.2, delay: 0.8 },
    { cx: 12, cy: 48, r: 1.2, delay: 0.5 },
    { cx: 89, cy: 52, r: 1.4, delay: 0.7 },
    { cx: 18, cy: 82, r: 1.5, delay: 0.2 },
    { cx: 79, cy: 86, r: 1.3, delay: 0.4 },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full opacity-75">
        {stars.map((s, idx) => (
          <motion.g
            key={idx}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.9, 1.15, 0.9] }}
            transition={{ duration: 3.4, repeat: Infinity, delay: s.delay }}
          >
            <circle cx={s.cx} cy={s.cy} r={s.r * 0.42} fill={idx % 2 === 0 ? accent : sec} />
          </motion.g>
        ))}
        <motion.polyline
          points="10,14 24,8 42,18 64,10 84,20"
          fill="none"
          stroke={accent}
          strokeWidth="0.18"
          strokeOpacity="0.45"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.2 }}
        />
      </svg>
    </div>
  );
};

/* Art Deco Floral Sunburst & Corner Fans (Noir & Gold / Champagne Deco) */
export const ArtDecoSunburst: React.FC<{ accent: string; secondary?: string }> = ({ accent, secondary }) => {
  const sec = secondary || accent;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center overflow-hidden opacity-35" aria-hidden="true">
      <motion.svg
        viewBox="0 0 260 260"
        className="w-[460px] h-[460px] -mt-36"
        animate={{ rotate: 360 }}
        transition={{ duration: 96, repeat: Infinity, ease: 'linear' }}
      >
        {Array.from({ length: 24 }).map((_, i) => (
          <line
            key={i}
            x1="130"
            y1="130"
            x2="130"
            y2="10"
            stroke={i % 2 === 0 ? accent : sec}
            strokeWidth={i % 2 === 0 ? '1.4' : '0.7'}
            transform={`rotate(${i * 15} 130 130)`}
          />
        ))}
        <circle cx="130" cy="130" r="44" fill="none" stroke={accent} strokeWidth="1.2" />
        <circle cx="130" cy="130" r="78" fill="none" stroke={accent} strokeWidth="0.9" strokeDasharray="4 4" />
      </motion.svg>
    </div>
  );
};

export const SectionOrnamentDivider: React.FC<{
  designId: DesignId;
  accent: string;
  secondary?: string;
}> = ({ designId, accent, secondary }) => {
  const sec = secondary || accent;
  return (
    <motion.div
      className="flex items-center justify-center py-6"
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.94 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.6 }}
    >
      <svg viewBox="0 0 360 44" className="w-72 sm:w-80 h-11 overflow-visible">
        <line x1="12" y1="22" x2="124" y2="22" stroke={accent} strokeWidth="1" strokeOpacity="0.45" />
        <line x1="236" y1="22" x2="348" y2="22" stroke={accent} strokeWidth="1" strokeOpacity="0.45" />

        {designId === 'shwe-maroon' && (
          <g fill="none" stroke={accent} strokeWidth="1.4">
            <path d="M132 22 C144 8, 160 8, 180 22 C200 8, 216 8, 228 22" />
            <path d="M132 22 C144 36, 160 36, 180 22 C200 36, 216 36, 228 22" />
            <path d="M180 8 C186 15, 190 19, 180 22 C170 19, 174 15, 180 8 Z" fill={sec} fillOpacity="0.3" />
            <path d="M180 36 C186 29, 190 25, 180 22 C170 25, 174 29, 180 36 Z" fill={sec} fillOpacity="0.3" />
            <circle cx="156" cy="22" r="2.5" fill={accent} />
            <circle cx="204" cy="22" r="2.5" fill={accent} />
          </g>
        )}

        {designId === 'emerald-champagne' && (
          <g fill="none" stroke={accent} strokeWidth="1.3">
            <path d="M138 22 Q158 8 180 22 Q202 36 222 22" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="180"
                cy="14"
                rx="3"
                ry="6"
                fill={sec}
                fillOpacity="0.28"
                transform={`rotate(${deg} 180 22)`}
              />
            ))}
            <circle cx="180" cy="22" r="3" fill={accent} />
          </g>
        )}

        {designId === 'midnight-silver' && (
          <g fill={accent}>
            <polygon points="180,6 184,18 196,22 184,26 180,38 176,26 164,22 176,18" fillOpacity="0.85" />
            <polygon points="148,15 150,20 155,22 150,24 148,29 146,24 141,22 146,20" fill={sec} fillOpacity="0.7" />
            <polygon points="212,15 214,20 219,22 214,24 212,29 210,24 205,22 210,20" fill={sec} fillOpacity="0.7" />
          </g>
        )}

        {designId === 'ivory-rosegold' && (
          <g fill="none" stroke={accent} strokeWidth="1.2">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="180"
                cy="14"
                rx="4.2"
                ry="6.5"
                fill={accent}
                fillOpacity="0.22"
                transform={`rotate(${deg} 180 22)`}
              />
            ))}
            <circle cx="180" cy="22" r="3.2" fill={accent} />
            <ellipse cx="152" cy="22" rx="9" ry="3.5" fill={sec} fillOpacity="0.2" />
            <ellipse cx="208" cy="22" rx="9" ry="3.5" fill={sec} fillOpacity="0.2" />
          </g>
        )}

        {designId === 'noir-deco' && (
          <g fill="none" stroke={accent} strokeWidth="1.4">
            <polygon points="180,7 198,22 180,37 162,22" />
            <polygon points="180,13 190,22 180,31 170,22" fill={sec} fillOpacity="0.3" />
            <line x1="130" y1="16" x2="156" y2="16" strokeOpacity="0.6" />
            <line x1="130" y1="28" x2="156" y2="28" strokeOpacity="0.6" />
            <line x1="204" y1="16" x2="230" y2="16" strokeOpacity="0.6" />
            <line x1="204" y1="28" x2="230" y2="28" strokeOpacity="0.6" />
          </g>
        )}
      </svg>
    </motion.div>
  );
};

/* Floating Shaped Flower Petals (Padauk / Rose / Blossom Petals) */
export const AmbientPetalLayer: React.FC<{ accent: string; secondary?: string; count?: number }> = ({
  accent,
  secondary,
  count = 10,
}) => {
  const sec = secondary || accent;
  const particles = Array.from({ length: count }).map((_, i) => ({
    left: `${5 + ((i * 11) % 88)}%`,
    delay: i * 0.65,
    duration: 8 + (i % 4) * 1.6,
    size: 14 + (i % 3) * 4,
    color: i % 2 === 0 ? accent : sec,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 motion-reduce:hidden" aria-hidden="true">
      {particles.map((p, idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute -top-8"
          style={{ left: p.left, width: p.size, height: p.size }}
          animate={{
            y: ['0vh', '108vh'],
            x: [0, idx % 2 === 0 ? 28 : -28, 0],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'linear',
          }}
        >
          <path
            d="M12 2 C17 6, 19 14, 12 21 C5 14, 7 6, 12 2 Z"
            fill={p.color}
            fillOpacity="0.28"
          />
        </motion.svg>
      ))}
    </div>
  );
};

/* Compact animated floral / Kanote corner preview overlay for Landing Page cards & preview */
export const ShowcaseCardDecorations: React.FC<{
  designId: DesignId;
  palette: DesignPalette;
}> = ({ designId, palette }) => {
  const sec = palette.accentSecondary || palette.accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 320 220" className="w-full h-full" preserveAspectRatio="none">
        <rect
          x="8"
          y="8"
          width="304"
          height="204"
          rx="14"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1"
          strokeOpacity="0.35"
        />
        {designId === 'shwe-maroon' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.3">
            <path d="M16 58 C18 28, 34 16, 72 14 M304 58 C302 28, 286 16, 248 14" strokeOpacity="0.8" />
            <path d="M16 162 C18 192, 34 204, 72 206 M304 162 C302 192, 286 204, 248 206" strokeOpacity="0.8" />
            <circle cx="28" cy="26" r="5" fill={sec} fillOpacity="0.28" />
            <circle cx="292" cy="26" r="5" fill={sec} fillOpacity="0.28" />
            <circle cx="28" cy="194" r="5" fill={sec} fillOpacity="0.28" />
            <circle cx="292" cy="194" r="5" fill={sec} fillOpacity="0.28" />
          </g>
        )}
        {designId === 'emerald-champagne' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.2">
            <path d="M14 90 C22 44, 48 20, 96 14" />
            <path d="M306 130 C298 176, 272 200, 224 206" />
            <ellipse cx="36" cy="40" rx="10" ry="4" fill={sec} fillOpacity="0.28" transform="rotate(-25 36 40)" />
            <ellipse cx="284" cy="180" rx="10" ry="4" fill={sec} fillOpacity="0.28" transform="rotate(-25 284 180)" />
          </g>
        )}
        {designId === 'midnight-silver' && (
          <g fill={sec}>
            <polygon points="34,24 36,30 42,32 36,34 34,40 32,34 26,32 32,30" fillOpacity="0.65" />
            <polygon points="286,180 288,186 294,188 288,190 286,196 284,190 278,188 284,186" fillOpacity="0.65" />
            <circle cx="276" cy="34" r="2.2" fillOpacity="0.5" />
            <circle cx="44" cy="184" r="2.2" fillOpacity="0.5" />
          </g>
        )}
        {designId === 'ivory-rosegold' && (
          <g fill={palette.accent}>
            <circle cx="32" cy="30" r="8" fillOpacity="0.18" />
            <circle cx="44" cy="24" r="5" fill={sec} fillOpacity="0.25" />
            <circle cx="288" cy="190" r="8" fillOpacity="0.18" />
            <circle cx="276" cy="196" r="5" fill={sec} fillOpacity="0.25" />
          </g>
        )}
        {designId === 'noir-deco' && (
          <g fill="none" stroke={palette.accent} strokeWidth="1.2">
            <polygon points="18,18 42,18 18,42" fill={sec} fillOpacity="0.2" />
            <polygon points="302,18 278,18 302,42" fill={sec} fillOpacity="0.2" />
            <polygon points="18,202 42,202 18,178" fill={sec} fillOpacity="0.2" />
            <polygon points="302,202 278,202 302,178" fill={sec} fillOpacity="0.2" />
          </g>
        )}
      </svg>
    </div>
  );
};
