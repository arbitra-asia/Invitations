import React from 'react';
import type { AtmosphereLayer } from '../../../types/theme';
import { DesignPalette, hexToRgba } from '../../../utils/plans';

/** Quiet secondary backdrop — never the main visual idea. */
export const PageAtmosphere: React.FC<{
  palette: DesignPalette;
  layers?: AtmosphereLayer[];
}> = ({ palette, layers = [] }) => {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 18% 12%, ${hexToRgba(secondary, 0.1)} 0%, transparent 48%), radial-gradient(ellipse at 88% 78%, ${hexToRgba(palette.accent, 0.08)} 0%, transparent 42%)`,
        }}
      />
      {layers.map((layer) =>
        layer.kind === 'image' && layer.src ? (
          <img
            key={layer.id}
            src={layer.src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: layer.opacity ?? 0.08 }}
          />
        ) : null
      )}
    </div>
  );
};
