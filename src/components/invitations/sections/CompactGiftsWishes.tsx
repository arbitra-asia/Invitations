import React, { useState } from 'react';
import { Check, Copy, Heart, X } from 'lucide-react';
import type { GiftAccount, Language, MediaAsset, WishEntry } from '../../../types/invitation';
import { DesignPalette, hexToRgba } from '../../../utils/plans';

export interface CompactGiftsWishesProps {
  language: Language;
  palette: DesignPalette;
  displayClass: string;
  giftNote?: string | null;
  giftAccounts: GiftAccount[];
  kbzQr?: MediaAsset | null;
  waveQr?: MediaAsset | null;
  showGifts: boolean;
  showWishingWell: boolean;
  wishes: WishEntry[];
  wishForm: {
    name: string;
    relation: string;
    message: string;
    submitting: boolean;
    feedback: string;
    setName: (v: string) => void;
    setRelation: (v: string) => void;
    setMessage: (v: string) => void;
    onSubmit: (e: React.FormEvent) => void;
  };
  onCopyAccount: (id: string, number: string) => void;
  copiedId: string | null;
  style?: React.CSSProperties;
}

/** Compact digital envelope — View wishes sheet instead of a heavy dump. */
export const CompactGiftsWishes: React.FC<CompactGiftsWishesProps> = ({
  language,
  palette,
  displayClass,
  giftNote,
  giftAccounts,
  kbzQr,
  waveQr,
  showGifts,
  showWishingWell,
  wishes,
  wishForm,
  onCopyAccount,
  copiedId,
  style,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  if (!showGifts && !showWishingWell) return null;

  return (
    <section className="invite-panel compact-panel" style={style}>
      <div
        className="border rounded-md p-5 sm:p-6 text-center"
        style={{ borderColor: hexToRgba(palette.accent, 0.22) }}
      >
        <h2 className={`text-xl sm:text-2xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
          {language === 'my' ? 'လက်ဆောင်နှင့် ဆုမွန်' : 'Gifts & Wishes'}
        </h2>
        {giftNote && (
          <p className={`mt-2 text-sm max-w-md mx-auto ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
            {giftNote}
          </p>
        )}

        {showGifts && (kbzQr || waveQr) && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
            {kbzQr && (
              <div className="rounded-md border p-3 bg-white text-slate-900">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">KBZPay</p>
                <img src={kbzQr.dataUrl} alt="KBZPay QR" referrerPolicy="no-referrer" className="w-32 h-32 mx-auto object-contain" />
              </div>
            )}
            {waveQr && (
              <div className="rounded-md border p-3 bg-white text-slate-900">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">WavePay</p>
                <img src={waveQr.dataUrl} alt="WavePay QR" referrerPolicy="no-referrer" className="w-32 h-32 mx-auto object-contain" />
              </div>
            )}
          </div>
        )}

        {showGifts && giftAccounts.length > 0 && (
          <div className="mt-4 space-y-2 max-w-md mx-auto text-left">
            {giftAccounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-md border px-3 py-2.5 flex items-center justify-between gap-2"
                style={{ borderColor: hexToRgba(palette.accent, 0.28) }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: palette.accent }}>
                    {acc.provider}
                  </p>
                  <p className="text-sm truncate">{acc.accountName}</p>
                  <p className="text-xs tabular-nums" style={{ color: palette.muted }}>
                    {acc.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyAccount(acc.id, acc.accountNumber)}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-md border text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  style={{ borderColor: hexToRgba(palette.accent, 0.35), color: palette.text }}
                >
                  {copiedId === acc.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="sr-only sm:not-sr-only">
                    {copiedId === acc.id ? (language === 'my' ? 'ကူးပြီး' : 'Copied') : language === 'my' ? 'ကူးရန်' : 'Copy'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}

        {showWishingWell && (
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Heart className="w-4 h-4" />
              <span>
                {language === 'my' ? 'ဆုတောင်းများ ကြည့်ရန်' : 'View wishes'}
                {wishes.length > 0 ? ` (${wishes.length})` : ''}
              </span>
            </button>
          </div>
        )}
      </div>

      {sheetOpen && showWishingWell && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-3 sm:p-6 no-print"
          style={{ background: 'rgba(20,16,14,0.45)' }}
          role="dialog"
          aria-modal="true"
          aria-label={language === 'my' ? 'ဆုတောင်းများ' : 'Wishes'}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-xl sm:rounded-xl border p-5 space-y-4"
            style={{ background: palette.surface, borderColor: hexToRgba(palette.accent, 0.28), color: palette.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className={`text-lg font-bold ${displayClass}`} style={{ color: palette.accent }}>
                {language === 'my' ? 'ဆုတောင်းစကားများ' : 'Wishes'}
              </h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border cursor-pointer"
                style={{ borderColor: hexToRgba(palette.accent, 0.3), color: palette.muted }}
                aria-label={language === 'my' ? 'ပိတ်ရန်' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={wishForm.onSubmit} className="space-y-3 border-b pb-4" style={{ borderColor: hexToRgba(palette.accent, 0.15) }}>
              <input
                type="text"
                required
                maxLength={100}
                value={wishForm.name}
                onChange={(e) => wishForm.setName(e.target.value)}
                placeholder={language === 'my' ? 'အမည်' : 'Your name'}
                className="w-full min-h-[44px] px-3 rounded-md border bg-transparent text-sm"
                style={{ borderColor: hexToRgba(palette.accent, 0.3), color: palette.text }}
              />
              <textarea
                required
                rows={3}
                maxLength={600}
                value={wishForm.message}
                onChange={(e) => wishForm.setMessage(e.target.value)}
                placeholder={language === 'my' ? 'ဆုမွန်ကောင်းစကား' : 'Your message'}
                className="w-full px-3 py-2 rounded-md border bg-transparent text-sm"
                style={{ borderColor: hexToRgba(palette.accent, 0.3), color: palette.text }}
              />
              <button
                type="submit"
                disabled={wishForm.submitting}
                className="min-h-[44px] w-full rounded-md text-sm font-semibold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
              >
                {wishForm.submitting
                  ? language === 'my'
                    ? 'ပေးပို့နေပါသည်...'
                    : 'Sending...'
                  : language === 'my'
                    ? 'ပေးပို့ရန်'
                    : 'Send wish'}
              </button>
              {wishForm.feedback && (
                <p className="text-xs" style={{ color: palette.accent }}>
                  {wishForm.feedback}
                </p>
              )}
            </form>

            <div className="space-y-3">
              {wishes.length === 0 ? (
                <p className="text-sm text-center py-4" style={{ color: palette.muted }}>
                  {language === 'my' ? 'ဆုတောင်းများ မရှိသေးပါ။' : 'No wishes yet — be the first.'}
                </p>
              ) : (
                wishes.map((w) => (
                  <article key={w.id} className="rounded-md border p-3" style={{ borderColor: hexToRgba(palette.accent, 0.18) }}>
                    <p className={`text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''}`}>“{w.message}”</p>
                    <p className="mt-2 text-xs font-semibold" style={{ color: palette.accent }}>
                      {w.guestName}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
