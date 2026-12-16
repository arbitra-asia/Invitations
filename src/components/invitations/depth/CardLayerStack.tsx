import React from 'react';
import type { CardLayer } from '../../../types/theme';
import { DesignPalette, hexToRgba } from '../../../utils/plans';

export interface CardLayerStackProps {
  layers?: CardLayer[];
  palette: DesignPalette;
  designId: string;
}

function layerPositionStyle(layer: CardLayer): React.CSSProperties {
  const opacity = layer.opacity ?? 0.85;
  const isFrame = layer.role === 'foil-frame' || (layer.role === 'lace' && layer.anchor === 'full');
  const isPaper = layer.role === 'paper' || (layer.role === 'floral' && layer.anchor === 'full');

  if (isFrame || isPaper || layer.anchor === 'full') {
    return {
      opacity,
      inset: 0,
      width: '100%',
      height: '100%',
      maxWidth: 'none',
      objectFit: isPaper ? 'cover' : 'fill',
      pointerEvents: 'none',
    };
  }

  const maxW = `${layer.maxWidthPct ?? (layer.role === 'seal' || layer.role === 'ribbon' ? 28 : 42)}%`;
  const base: React.CSSProperties = {
    opacity,
    maxWidth: maxW,
    width: maxW,
    height: 'auto',
    pointerEvents: 'none',
  };

  if (layer.corner === 'tl') return { ...base, top: '0.4rem', left: '0.35rem' };
  if (layer.corner === 'tr') return { ...base, top: '0.4rem', right: '0.35rem', left: 'auto' };
  if (layer.corner === 'bl') return { ...base, bottom: '0.4rem', left: '0.35rem', top: 'auto' };
  if (layer.corner === 'br') return { ...base, bottom: '0.4rem', right: '0.35rem', left: 'auto', top: 'auto' };

  if (layer.anchor === 'bottom') {
    return { ...base, bottom: '0.75rem', left: '50%', transform: 'translateX(-50%)', top: 'auto' };
  }
  if (layer.anchor === 'center') {
    return { ...base, top: '42%', left: '50%', transform: 'translate(-50%, -50%)' };
  }
  if (layer.anchor === 'top') {
    return { ...base, top: '0.6rem', left: '50%', transform: 'translateX(-50%)' };
  }
  if (layer.anchor === 'corners' || layer.role === 'floral' || layer.role === 'lace') {
    return { ...base, top: '0.5rem', left: '0.5rem' };
  }

  return { ...base, top: '0.75rem', left: '50%', transform: 'translateX(-50%)' };
}

/**
 * Card-surface ornament layers (foil / lace / florals).
 * Empty layers still render a soft foil wash for stationery depth.
 */
export const CardLayerStack: React.FC<CardLayerStackProps> = ({ layers = [], palette, designId }) => {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 stationery-paper-noise opacity-[0.35]"
        style={{
          backgroundImage: `radial-gradient(${hexToRgba(palette.text, 0.035)} 0.6px, transparent 0.6px)`,
          backgroundSize: '3px 3px',
        }}
      />
      <div
        className="absolute inset-0 stationery-foil-sheen"
        style={{
          background: `linear-gradient(125deg, transparent 20%, ${hexToRgba(secondary, 0.12)} 45%, transparent 70%)`,
        }}
      />
      <div
        className="absolute -left-8 top-16 h-24 w-24 rounded-full opacity-40"
        style={{ background: `radial-gradient(circle, ${hexToRgba(palette.accent, 0.18)}, transparent 68%)` }}
      />
      <div
        className="absolute -right-6 bottom-24 h-28 w-28 rounded-full opacity-35"
        style={{ background: `radial-gradient(circle, ${hexToRgba(secondary, 0.2)}, transparent 70%)` }}
      />
      {layers.map((layer) =>
        layer.src ? (
          <img
            key={layer.id}
            src={layer.src.startsWith('/') ? layer.src : `/designs/${designId}/${layer.src}`}
            alt=""
            className="absolute"
            style={layerPositionStyle(layer)}
          />
        ) : null
      )}
    </div>
  );
};
