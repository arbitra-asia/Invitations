import React from 'react';
import { Check } from 'lucide-react';
import type { Language } from '../../../types/invitation';
import { DesignPalette, hexToRgba } from '../../../utils/plans';

export interface BinaryRsvpProps {
  language: Language;
  palette: DesignPalette;
  displayClass: string;
  deadlineIso?: string;
  deadlinePassed: boolean;
  success: boolean;
  attending: boolean;
  name: string;
  matchedName?: string;
  submitting: boolean;
  error: string;
  needsName: boolean;
  onAttendingChange: (attending: boolean) => void;
  onNameChange: (name: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onEdit: () => void;
  style?: React.CSSProperties;
}

/** Showcase RSVP — Attending / Not attending only. */
export const BinaryRsvp: React.FC<BinaryRsvpProps> = ({
  language,
  palette,
  displayClass,
  deadlineIso,
  deadlinePassed,
  success,
  attending,
  name,
  matchedName,
  submitting,
  error,
  needsName,
  onAttendingChange,
  onNameChange,
  onSubmit,
  onEdit,
  style,
}) => {
  const secondary = palette.accentSecondary || palette.accent;

  return (
    <section
      id="invite-rsvp"
      className="invite-panel compact-panel binary-rsvp relative overflow-hidden border rounded-md p-6 sm:p-8"
      style={{
        ...style,
        borderColor: hexToRgba(palette.accent, 0.35),
        boxShadow: `0 1px 0 ${hexToRgba('#fff', 0.4)} inset, 0 18px 40px -24px ${hexToRgba(palette.accent, 0.45)}`,
        background: `linear-gradient(165deg, ${hexToRgba(secondary, 0.12)} 0%, transparent 42%), ${palette.surface}`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-3 border opacity-60"
        style={{ borderColor: hexToRgba(secondary, 0.35) }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full opacity-30"
        style={{ background: `radial-gradient(circle, ${hexToRgba(palette.accent, 0.35)}, transparent 70%)` }}
        aria-hidden="true"
      />

      <div className="relative text-center mb-6">
        <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: palette.muted }}>
          {language === 'my' ? 'တက်ရောက်မှု' : 'Attendance'}
        </p>
        <h2 className={`mt-1.5 text-2xl sm:text-3xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
          {language === 'my' ? 'ပါဝင်မလား။' : 'Will you join us?'}
        </h2>
        {deadlineIso && (
          <p className="mt-1.5 text-xs tabular-nums" style={{ color: palette.muted }}>
            {language === 'my' ? `နောက်ဆုံးရက် — ${deadlineIso}` : `Kindly respond by ${deadlineIso}`}
          </p>
        )}
      </div>

      {deadlinePassed ? (
        <p className="relative text-center text-sm py-4" style={{ color: palette.muted }}>
          {language === 'my'
            ? 'RSVP စာရင်းပေးသွင်းရန် သတ်မှတ်ရက် ကျော်လွန်သွားပါပြီ။'
            : 'The RSVP deadline has passed. Please contact the host directly.'}
        </p>
      ) : success ? (
        <div className="relative text-center py-4 space-y-3">
          <div
            className="mx-auto w-14 h-14 rounded-full flex items-center justify-center"
            style={{ backgroundColor: palette.accent, color: palette.accentText }}
          >
            <Check className="w-7 h-7" />
          </div>
          <h3 className={`text-xl font-semibold ${displayClass}`}>
            {language === 'my' ? 'ကျေးဇူးတင်ပါသည်' : 'Thank you'}
          </h3>
          <p className="text-sm" style={{ color: palette.muted }}>
            {attending
              ? language === 'my'
                ? `${name || matchedName || ''} အား ကြိုဆိုရန် မျှော်လင့်နေပါသည်။`
                : `We look forward to celebrating with ${name || matchedName || 'you'}.`
              : language === 'my'
                ? 'အကြောင်းကြားပေးသည့်အတွက် ကျေးဇူးတင်ရှိပါသည်။'
                : 'We appreciate you letting us know.'}
          </p>
          <button
            type="button"
            onClick={onEdit}
            className="min-h-[44px] px-4 py-2 rounded-md border text-xs font-medium cursor-pointer"
            style={{ borderColor: hexToRgba(palette.accent, 0.4), color: palette.accent }}
          >
            {language === 'my' ? 'ပြန်ပြင်ရန်' : 'Update RSVP'}
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="relative space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label={language === 'my' ? 'တက်ရောက်မှု' : 'Attendance'}>
            <button
              type="button"
              onClick={() => onAttendingChange(true)}
              aria-pressed={attending}
              className="min-h-[56px] px-4 py-3 rounded-md border text-sm font-semibold cursor-pointer transition-transform hover:-translate-y-0.5"
              style={
                attending
                  ? {
                      backgroundColor: palette.accent,
                      color: palette.accentText,
                      borderColor: palette.accent,
                      boxShadow: `0 10px 24px -14px ${hexToRgba(palette.accent, 0.8)}`,
                    }
                  : { borderColor: hexToRgba(palette.accent, 0.35), color: palette.text, background: 'transparent' }
              }
            >
              {language === 'my' ? 'တက်ရောက်မည်' : 'Attending'}
            </button>
            <button
              type="button"
              onClick={() => onAttendingChange(false)}
              aria-pressed={!attending}
              className="min-h-[56px] px-4 py-3 rounded-md border text-sm font-semibold cursor-pointer transition-transform hover:-translate-y-0.5"
              style={
                !attending
                  ? {
                      backgroundColor: palette.accent,
                      color: palette.accentText,
                      borderColor: palette.accent,
                      boxShadow: `0 10px 24px -14px ${hexToRgba(palette.accent, 0.8)}`,
                    }
                  : { borderColor: hexToRgba(palette.accent, 0.35), color: palette.text, background: 'transparent' }
              }
            >
              {language === 'my' ? 'မတက်ရောက်နိုင်ပါ' : 'Not attending'}
            </button>
          </div>

          {needsName && (
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }} htmlFor="binary-rsvp-name">
                {language === 'my' ? 'အမည်' : 'Your name'}
              </label>
              <input
                id="binary-rsvp-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md border bg-transparent text-sm focus:outline-none"
                style={{ borderColor: hexToRgba(palette.accent, 0.35), color: palette.text }}
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-500" role="alert" aria-live="polite">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50 border transition-opacity hover:opacity-90"
            style={{
              borderColor: hexToRgba(palette.accent, 0.55),
              color: palette.accentText,
              background: palette.accent,
            }}
          >
            {submitting
              ? language === 'my'
                ? 'ပေးပို့နေပါသည်...'
                : 'Sending...'
              : language === 'my'
                ? 'အတည်ပြုရန်'
                : 'Confirm'}
          </button>
        </form>
      )}
    </section>
  );
};
