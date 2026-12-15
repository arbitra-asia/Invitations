import React, { useMemo } from 'react';
import type { Language } from '../../types/invitation';
import type { CalendarChromeTokens } from '../../types/theme';
import { DesignPalette, getDisplayFontClass, hexToRgba } from '../../utils/plans';
import { parseYangonDateTime } from '../../utils/retention';

const WEEKDAYS_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WEEKDAYS_MY = ['နွေ', 'လာ', 'ဂါ', 'ဟူး', 'ကြာ', 'သော', 'နေ'];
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

/** Compact ChungDoi-style month grid with the event day highlighted. */
export const InviteCalendar: React.FC<InviteCalendarProps> = ({
  dateIso,
  language,
  palette,
  chrome,
  className = '',
}) => {
  const eventDate = parseYangonDateTime(dateIso);
  const grid = useMemo(() => {
    if (!eventDate) return null;
    const year = eventDate.getFullYear();
    const month = eventDate.getMonth();
    const highlight = eventDate.getDate();
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return { year, month, highlight, cells };
  }, [eventDate]);

  if (!grid || !eventDate) return null;

  const surface = chrome?.surface || palette.surface;
  const accentDay = chrome?.accentDay || palette.accent;
  const border = chrome?.border || hexToRgba(palette.accentSecondary || palette.accent, 0.35);
  const displayClass = getDisplayFontClass(chrome?.captionFont || palette.displayFont);
  const weekdays = language === 'my' ? WEEKDAYS_MY : WEEKDAYS_EN;
  const monthName = language === 'my' ? MONTHS_MY[grid.month] : MONTHS_EN[grid.month];

  return (
    <div
      className={`invite-calendar relative overflow-hidden rounded-md border px-3 py-3 sm:px-4 sm:py-3.5 ${className}`}
      style={{
        background: surface,
        borderColor: border,
        boxShadow: `inset 0 1px 0 ${hexToRgba('#fff', 0.35)}, 0 8px 20px -16px ${hexToRgba(palette.accent, 0.35)}`,
      }}
      role="group"
      aria-label={language === 'my' ? `${monthName} ${grid.year} ပြက္ခဒိန်` : `${monthName} ${grid.year} calendar`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `linear-gradient(135deg, ${palette.accentSecondary || palette.accent}, transparent 55%)`,
        }}
        aria-hidden="true"
      />
      <p
        className={`relative text-center text-sm font-semibold tracking-[0.04em] ${displayClass}`}
        style={{ color: palette.accent }}
      >
        {monthName} {grid.year}
      </p>
      <div className="relative mt-2.5 grid grid-cols-7 gap-y-1 text-center">
        {weekdays.map((d) => (
          <span key={d} className="text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
            {d}
          </span>
        ))}
        {grid.cells.map((day, idx) => {
          const isHighlight = day === grid.highlight;
          return (
            <span
              key={`${idx}-${day ?? 'e'}`}
              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs tabular-nums ${
                isHighlight ? 'font-bold' : ''
              }`}
              style={
                isHighlight
                  ? { backgroundColor: accentDay, color: palette.accentText || '#fff' }
                  : { color: day ? palette.text : 'transparent' }
              }
              aria-current={isHighlight ? 'date' : undefined}
            >
              {day || '·'}
            </span>
          );
        })}
      </div>
    </div>
  );
};
