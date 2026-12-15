import React from 'react';
import type { Language, MediaAsset } from '../../../types/invitation';
import { DesignPalette, hexToRgba } from '../../../utils/plans';
import { EditorialPhoto } from '../EditorialPhoto';

export interface BentoGalleryProps {
  language: Language;
  palette: DesignPalette;
  displayClass: string;
  photos: MediaAsset[];
  stockItems?: Array<{ src: string; alt: string }>;
  mode: 'photos' | 'stock' | 'placeholder';
  headline: string;
  style?: React.CSSProperties;
}

/** Pinterest / bento masonry — not a plain equal-tile stack. */
export const BentoGallery: React.FC<BentoGalleryProps> = ({
  language,
  palette,
  displayClass,
  photos,
  stockItems = [],
  mode,
  headline,
  style,
}) => {
  const items =
    mode === 'photos'
      ? photos.map((p) => ({ id: p.id, src: p.dataUrl, caption: p.caption || '' }))
      : mode === 'stock'
        ? stockItems.map((s, i) => ({ id: `stock-${i}`, src: s.src, caption: '' }))
        : [];

  return (
    <section className="invite-panel compact-panel" style={style}>
      <h2
        className={`text-xl sm:text-2xl font-bold text-center mb-4 ${displayClass} my-heading`}
        style={{ color: palette.accent }}
      >
        {language === 'my' ? 'ဓာတ်ပုံများ' : 'Gallery'}
      </h2>
      {mode === 'placeholder' ? (
        <p className="text-center text-sm italic py-6" style={{ color: palette.muted }}>
          {language === 'my'
            ? 'ဓာတ်ပုံများ တင်ပြီးသည့်အခါ ဤနေရာတွင် ပေါ်ပါမည်။'
            : 'Photos appear here once the host uploads a gallery.'}
        </p>
      ) : (
        <div className="bento-gallery">
          {items.map((img, idx) => {
            const span = idx % 5 === 0 ? 'tall' : idx % 3 === 0 ? 'wide' : 'std';
            return (
              <figure
                key={img.id}
                className={`bento-cell bento-${span} group overflow-hidden border`}
                style={{ borderColor: hexToRgba(palette.accent, 0.2) }}
              >
                <EditorialPhoto
                  src={img.src}
                  alt={img.caption || headline}
                  accent={palette.accent}
                  fallbackTitle={headline}
                  className="w-full h-full min-h-[7.5rem]"
                  imgClassName="w-full h-full object-cover invite-media"
                />
                {img.caption && (
                  <figcaption className="p-2 text-[10px] text-center" style={{ color: palette.muted }}>
                    {img.caption}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      )}
    </section>
  );
};
