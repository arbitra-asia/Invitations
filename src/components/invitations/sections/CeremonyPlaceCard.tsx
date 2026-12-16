import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import type { Language, WeddingEvent } from '../../../types/invitation';
import { DesignPalette, hexToRgba } from '../../../utils/plans';
import { sanitizeHttpUrl } from '../../../utils/safeUrl';
import { hasText, visibleText } from '../../../utils/pageContent';
import { downloadEventsIcs } from '../../../utils/media';

export interface CeremonyPlaceCardProps {
  language: Language;
  palette: DesignPalette;
  displayClass: string;
  heading: string;
  eyebrow: string;
  events: WeddingEvent[];
  headlineForIcs: string;
  slug: string;
  surface: 'preview' | 'live';
  style?: React.CSSProperties;
}

/** Small map + place only — no venue essay. */
export const CeremonyPlaceCard: React.FC<CeremonyPlaceCardProps> = ({
  language,
  palette,
  displayClass,
  heading,
  eyebrow,
  events,
  headlineForIcs,
  slug,
  surface,
  style,
}) => {
  if (events.length === 0) return null;
  const primary = events[0];
  const venueLine = visibleText(
    language === 'my' ? primary.venueMy : primary.venueEn,
    language === 'my' ? 'နေရာ' : 'Venue',
    surface
  );
  const query =
    (hasText(language === 'my' ? primary.venueMy : primary.venueEn)
      ? language === 'my'
        ? primary.venueMy
        : primary.venueEn
      : '') ||
    (hasText(language === 'my' ? primary.addressMy : primary.addressEn)
      ? language === 'my'
        ? primary.addressMy
        : primary.addressEn
      : '');
  const embedSrc = query
    ? `https://maps.google.com/maps?q=${encodeURIComponent(query.trim())}&z=14&output=embed`
    : '';

  return (
    <section id="invite-schedule" className="invite-panel compact-panel" style={style}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: palette.muted }}>
            {eyebrow}
          </p>
          <h2 className={`text-xl sm:text-2xl font-bold ${displayClass} my-heading`} style={{ color: palette.accent }}>
            {heading}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => downloadEventsIcs(headlineForIcs, events, slug)}
          className="min-h-[44px] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer border transition-opacity hover:opacity-80"
          style={{ borderColor: hexToRgba(palette.accent, 0.4), color: palette.accent, background: 'transparent' }}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{language === 'my' ? 'ပြက္ခဒိန်' : 'Save date'}</span>
        </button>
      </div>

      <div
        className="overflow-hidden border rounded-md"
        style={{ borderColor: hexToRgba(palette.accent, 0.22) }}
      >
        {embedSrc && (
          <div className="relative aspect-[16/9] max-h-44 bg-[rgba(0,0,0,0.04)]">
            <iframe
              title={language === 'my' ? 'ပွဲနေရာ မြေပုံ' : 'Ceremony map'}
              src={embedSrc}
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
        <div className="p-4 space-y-2">
          {events.map((ev) => {
            const place = visibleText(
              language === 'my' ? ev.venueMy : ev.venueEn,
              language === 'my' ? 'နေရာ' : 'Venue',
              surface
            );
            const time = language === 'my' ? ev.timeLabelMy : ev.timeLabelEn;
            const title = language === 'my' ? ev.titleMy : ev.titleEn;
            const link = sanitizeHttpUrl(ev.googleMapsUrl);
            return (
              <article key={ev.id} className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className={`text-base font-semibold ${displayClass}`}>{title}</h3>
                  <p className="mt-0.5 text-sm tabular-nums" style={{ color: palette.accent }}>
                    {time}
                  </p>
                  {place && (
                    <p
                      className={`mt-1 text-sm ${hasText(language === 'my' ? ev.venueMy : ev.venueEn) ? '' : 'italic'}`}
                      style={{
                        color: hasText(language === 'my' ? ev.venueMy : ev.venueEn) ? palette.text : palette.muted,
                      }}
                    >
                      {place}
                    </p>
                  )}
                </div>
                {link && (
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold"
                    style={{ borderColor: hexToRgba(palette.accent, 0.35), color: palette.accent }}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{language === 'my' ? 'လမ်းညွှန်' : 'Maps'}</span>
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
