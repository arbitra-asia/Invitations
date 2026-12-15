import React from 'react';
import type { CardLayer } from '../../../types/theme';
import { DesignPalette, hexToRgba } from '../../../utils/plans';

export interface CardLayerStackProps {
  layers?: CardLayer[];
  palette: DesignPalette;
  designId: string;
}

/**
 * Card-surface ornament layers (foil/floral stubs).
 * Empty layers still render a soft foil wash for expensive stationery depth.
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
            className="absolute max-w-[42%] opacity-80"
            style={{
              opacity: layer.opacity ?? 0.85,
              top: layer.anchor === 'bottom' ? 'auto' : layer.anchor === 'center' ? '40%' : '0.75rem',
              bottom: layer.anchor === 'bottom' ? '0.75rem' : 'auto',
              left: layer.anchor === 'corners' || layer.role === 'floral' ? '0.5rem' : '50%',
              right: layer.anchor === 'corners' ? '0.5rem' : 'auto',
              transform: layer.anchor === 'center' ? 'translateX(-50%)' : undefined,
            }}
          />
        ) : null
      )}
    </div>
  );
};
