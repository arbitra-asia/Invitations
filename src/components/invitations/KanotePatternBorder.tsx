import React from 'react';
import { motion } from 'motion/react';
import { KanoteBorderMode, SanitizedSvgData, SanitizedSvgElement } from '../../types/invitation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { getKanotePatternPaths, SvgPathPrimitive } from '../../utils/kanotePatterns';

interface KanotePatternBorderProps {
  mode: KanoteBorderMode;
  patternId: string;
  accent: string;
  secondary?: string;
  customSvg?: SanitizedSvgData;
  className?: string;
}

function resolvePathProps(p: SvgPathPrimitive, accent: string, secondary: string) {
  switch (p.role) {
    case 'fill-primary':
      return { fill: accent, fillOpacity: p.opacity ?? 0.7, stroke: 'none' };
    case 'fill-secondary':
      return { fill: secondary, fillOpacity: p.opacity ?? 0.5, stroke: 'none' };
    case 'stroke-secondary':
      return {
        fill: 'none',
        stroke: secondary,
        strokeWidth: p.strokeWidth ?? 1.1,
        strokeOpacity: p.opacity ?? 0.6,
        strokeLinecap: 'round' as const,
      };
    case 'stroke-primary':
    default:
      return {
        fill: 'none',
        stroke: accent,
        strokeWidth: p.strokeWidth ?? 1.4,
        strokeOpacity: p.opacity ?? 0.8,
        strokeLinecap: 'round' as const,
      };
  }
}

export const RenderSanitizedSvg: React.FC<{
  svg: SanitizedSvgData;
  accent: string;
  secondary: string;
  className?: string;
}> = ({ svg, accent, secondary, className = 'w-full h-full' }) => {
  const renderEl = (el: SanitizedSvgElement, idx: number) => {
    const attrs = { ...el.attrs };
    // Map currentColor or default fill/stroke cleanly to palette colors if unspecified
    if (attrs.fill === 'currentColor') attrs.fill = accent;
    if (attrs.stroke === 'currentColor') attrs.stroke = accent;
    if (!attrs.fill && !attrs.stroke) {
      attrs.fill = 'none';
      attrs.stroke = accent;
      attrs['stroke-width'] = attrs['stroke-width'] || '1.4';
    }

    const reactProps: Record<string, string> = {};
    for (const [k, v] of Object.entries(attrs)) {
      const camelKey = k.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
      reactProps[camelKey] = v;
    }

    switch (el.tag) {
      case 'path':
        return <path key={idx} {...reactProps} />;
      case 'circle':
        return <circle key={idx} {...reactProps} />;
      case 'ellipse':
        return <ellipse key={idx} {...reactProps} />;
      case 'rect':
        return <rect key={idx} {...reactProps} />;
      case 'polygon':
        return <polygon key={idx} {...reactProps} />;
      case 'polyline':
        return <polyline key={idx} {...reactProps} />;
      case 'line':
        return <line key={idx} {...reactProps} />;
      default:
        return null;
    }
  };

  return (
    <svg viewBox={svg.viewBox} className={className} aria-hidden="true" style={{ color: accent || secondary }}>
      {svg.elements.map((el, idx) => renderEl(el, idx))}
    </svg>
  );
};

/**
 * Utility decorative border component integrating traditional Myanmar Kanote SVG paths
 * and optional custom admin-uploaded SVG geometry into GuestInvitationView.
 */
export const KanotePatternBorder: React.FC<KanotePatternBorderProps> = ({
  mode,
  patternId,
  accent,
  secondary,
  customSvg,
  className = '',
}) => {
  const reduceMotion = usePrefersReducedMotion();
  if (mode === 'none') return null;

  const sec = secondary || accent;
  const spec = getKanotePatternPaths(patternId);
  const showCorners = mode === 'corners' || mode === 'full-frame' || mode === 'custom-svg';
  const showCrests = mode === 'header-footer' || mode === 'full-frame';

  const cornerPositions = [
    'top-2 left-2 sm:top-4 sm:left-4',
    'top-2 right-2 sm:top-4 sm:right-4 -scale-x-100',
    'bottom-2 left-2 sm:bottom-4 sm:left-4 -scale-y-100',
    'bottom-2 right-2 sm:bottom-4 sm:right-4 -scale-x-100 -scale-y-100',
  ];

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {showCrests && (
        <>
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 0.9, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-2 inset-x-0 flex justify-center px-6"
          >
            <svg viewBox={spec.crestViewBox} className="w-72 sm:w-96 h-12 overflow-visible">
              {spec.crestPaths.map((p, i) => (
                <path key={i} d={p.d} {...resolvePathProps(p, accent, sec)} />
              ))}
            </svg>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 0.85, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-2 inset-x-0 flex justify-center px-6 -scale-y-100"
          >
            <svg viewBox={spec.crestViewBox} className="w-72 sm:w-96 h-12 overflow-visible">
              {spec.crestPaths.map((p, i) => (
                <path key={i} d={p.d} {...resolvePathProps(p, accent, sec)} />
              ))}
            </svg>
          </motion.div>
        </>
      )}

      {showCorners &&
        cornerPositions.map((pos, idx) => (
          <motion.div
            key={pos}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 0.9, scale: 1 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.85, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }
            }
            className={`absolute ${pos} w-20 h-20 sm:w-28 sm:h-28`}
          >
            {mode === 'custom-svg' && customSvg ? (
              <RenderSanitizedSvg svg={customSvg} accent={accent} secondary={sec} />
            ) : (
              <svg viewBox={spec.cornerViewBox} className="w-full h-full overflow-visible">
                {spec.cornerPaths.map((p, i) => (
                  <path key={i} d={p.d} {...resolvePathProps(p, accent, sec)} />
                ))}
              </svg>
            )}
          </motion.div>
        ))}
    </div>
  );
};

export const KanoteDividerGraphic: React.FC<{
  patternId: string;
  accent: string;
  secondary?: string;
  customSvg?: SanitizedSvgData;
}> = ({ patternId, accent, secondary, customSvg }) => {
  const sec = secondary || accent;
  const spec = getKanotePatternPaths(patternId);

  return (
    <div className="py-5 flex items-center justify-center" aria-hidden="true">
      {customSvg && patternId === 'custom-svg' ? (
        <div className="w-24 h-10 opacity-80">
          <RenderSanitizedSvg svg={customSvg} accent={accent} secondary={sec} />
        </div>
      ) : (
        <svg viewBox={spec.crestViewBox} className="w-56 sm:w-72 h-9 overflow-visible opacity-85">
          {spec.crestPaths.map((p, i) => (
            <path key={i} d={p.d} {...resolvePathProps(p, accent, sec)} />
          ))}
        </svg>
      )}
    </div>
  );
};
