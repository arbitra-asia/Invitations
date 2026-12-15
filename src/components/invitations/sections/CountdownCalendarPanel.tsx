import React from 'react';
import type { Language } from '../../../types/invitation';
import type { CalendarChromeTokens } from '../../../types/theme';
import { DesignPalette, getGlassTileStyle, hexToRgba } from '../../../utils/plans';
import { InviteCalendar } from '../InviteCalendar';

export type CountdownPhase = 'none' | 'upcoming' | 'in_progress' | 'concluded';

export interface CountdownCalendarPanelProps {
  language: Language;
  palette: DesignPalette;
  displayClass: string;
  heading: string;
  phase: CountdownPhase;
  days: number;
  hours: number;
  mins: number;
  secs: number;
  eventDateIso?: string;
  calendarChrome?: CalendarChromeTokens;
  style?: React.CSSProperties;
}

/** Compact countdown + cute calendar in one panel. */
export const CountdownCalendarPanel: React.FC<CountdownCalendarPanelProps> = ({
  language,
  palette,
  displayClass,
  heading,
  phase,
  days,
  hours,
  mins,
  secs,
  eventDateIso,
  calendarChrome,
  style,
}) => {
  if (phase === 'none') return null;
  const tileSurface = getGlassTileStyle(palette);
  const units = [
    { val: days, label: language === 'my' ? 'ရက်' : 'Days' },
    { val: hours, label: language === 'my' ? 'နာရီ' : 'Hours' },
    { val: mins, label: language === 'my' ? 'မိနစ်' : 'Mins' },
    { val: secs, label: language === 'my' ? 'စက္ကန့်' : 'Secs' },
  ];

  return (
    <section className="invite-panel compact-panel text-center pt-1" style={style}>
      <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: palette.muted }}>
        {heading}
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1.1fr_0.9fr] sm:items-center sm:gap-5">
        <div>
          {phase === 'upcoming' ? (
            <div className="grid grid-cols-4 gap-2 max-w-md mx-auto sm:mx-0">
              {units.map((item) => (
                <div
                  key={item.label}
                  className="invite-tile border py-3 px-1.5 rounded-md"
                  style={tileSurface}
                >
                  <div className="text-xl sm:text-2xl font-bold tabular-nums" style={{ color: palette.accent }}>
                    {String(item.val).padStart(2, '0')}
                  </div>
                  <div className="mt-0.5 text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="invite-tile border py-3.5 px-4 rounded-md" style={tileSurface}>
              <p className={`text-base font-semibold ${displayClass} ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                {phase === 'in_progress'
                  ? language === 'my'
                    ? 'အခမ်းအနား ကျင်းပနေပါသည်'
                    : 'Celebration in Progress'
                  : language === 'my'
                    ? 'အခမ်းအနား အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါပြီ'
                    : 'Celebration Concluded'}
              </p>
            </div>
          )}
        </div>
        {eventDateIso && (
          <InviteCalendar
            dateIso={eventDateIso}
            language={language}
            palette={palette}
            chrome={calendarChrome}
            className="max-w-[220px] mx-auto sm:ml-auto sm:mr-0"
          />
        )}
      </div>
      <div
        className="mt-4 mx-auto h-px max-w-[8rem]"
        style={{ background: `linear-gradient(90deg, transparent, ${hexToRgba(palette.accent, 0.45)}, transparent)` }}
        aria-hidden="true"
      />
    </section>
  );
};
