import React, { useMemo } from 'react';
import type { Language } from '../../types/invitation';
import type { CalendarChromeTokens } from '../../types/theme';
import { DesignPalette, getDisplayFontClass, hexToRgba } from '../../utils/plans';
import { parseYangonDateTime, YANGON_OFFSET } from '../../utils/retention';

const WEEKDAYS_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WEEKDAYS_MY = ['နွေ', 'လာ', 'ဂါ', 'ဟူး', 'ကြာ', 'သ', 'နေ'];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_MY = [
  'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
  'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ',
];

export interface InviteCalendarProps {
  dateIso: string;
  language: Language;
  palette: DesignPalette;
  chrome?: CalendarChromeTokens;
  className?: string;
}

/** Yangon calendar Y/M/D from an absolute instant — avoids host-TZ day shifts. */
function yangonParts(ms: number): { year: number; month: number; day: number } {
  const shifted = new Date(ms + 390 * 60 * 1000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

/** Compact month grid with the event day highlighted — equal 7 columns. */
export const InviteCalendar: React.FC<InviteCalendarProps> = ({
  dateIso,
  language,
  palette,
  chrome,
  className = '',
}) => {
  const grid = useMemo(() => {
    const eventDate = parseYangonDateTime(dateIso);
    if (!eventDate) return null;
    const { year, month, day: highlight } = yangonParts(eventDate.getTime());
    // Civil weekday for the 1st in Yangon (UTC noon on that calendar day).
    const firstDow = new Date(Date.UTC(year, month, 1, 12, 0, 0)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return { year, month, highlight, cells };
  }, [dateIso]);

  if (!grid) return null;

  const surface = chrome?.surface || palette.surface;
  const accentDay = chrome?.accentDay || palette.accent;
  const border = chrome?.border || hexToRgba(palette.accentSecondary || palette.accent, 0.35);
  const displayClass = getDisplayFontClass(chrome?.captionFont || palette.displayFont);
  const weekdays = language === 'my' ? WEEKDAYS_MY : WEEKDAYS_EN;
  const monthName = language === 'my' ? MONTHS_MY[grid.month] : MONTHS_EN[grid.month];

  return (
    <div
      className={`invite-calendar relative w-full max-w-[17.5rem] overflow-hidden rounded-lg border px-3 py-3 ${className}`}
      style={{
        background: surface,
        borderColor: border,
        boxShadow: `0 1px 0 ${hexToRgba('#fff', 0.5)} inset, 0 10px 24px -18px ${hexToRgba(palette.accent, 0.35)}`,
      }}
      role="group"
      aria-label={language === 'my' ? `${monthName} ${grid.year} ပြက္ခဒိန်` : `${monthName} ${grid.year} calendar`}
      lang={language}
      data-burmese={language === 'my' ? 'true' : undefined}
    >
      <p
        className={`relative text-center text-sm font-semibold ${displayClass} ${
          language === 'my' ? 'my-heading tracking-normal' : 'tracking-[0.04em]'
        }`}
        style={{ color: palette.accent }}
      >
        {monthName} {grid.year}
      </p>
      <div
        className="relative mt-3 grid w-full"
        style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
      >
        {weekdays.map((label, i) => (
          <span
            key={`wd-${i}`}
            className={`flex h-7 items-center justify-center text-[10px] leading-none ${
              language === 'my' ? 'tracking-normal' : 'uppercase tracking-wide'
            }`}
            style={{ color: palette.muted }}
          >
            {label}
          </span>
        ))}
        {grid.cells.map((day, idx) => {
          const isHighlight = day === grid.highlight;
          return (
            <span
              key={`d-${idx}`}
              className="flex h-8 items-center justify-center"
              aria-current={isHighlight ? 'date' : undefined}
            >
              {day ? (
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs tabular-nums ${
                    isHighlight ? 'font-bold' : 'font-medium'
                  }`}
                  style={
                    isHighlight
                      ? { backgroundColor: accentDay, color: palette.accentText || '#fff' }
                      : { color: palette.text }
                  }
                >
                  {day}
                </span>
              ) : (
                <span className="h-7 w-7" aria-hidden="true" />
              )}
            </span>
          );
        })}
      </div>
      <time dateTime={`${grid.year}-${String(grid.month + 1).padStart(2, '0')}-${String(grid.highlight).padStart(2, '0')}${YANGON_OFFSET}`} className="sr-only">
        {monthName} {grid.highlight}, {grid.year}
      </time>
    </div>
  );
};
