import React, { useState } from 'react';
import { messengerShareUrl, shareMessage, viberShareUrl, whatsAppShareUrl } from '../../utils/shareLinks';

interface FamilyShareSheetProps {
  url: string;
  names: string;
  busy: boolean;
  error: string;
  onCreate: () => void;
}

export const FamilyShareSheet: React.FC<FamilyShareSheetProps> = ({
  url,
  names,
  busy,
  error,
  onCreate,
}) => {
  const [copied, setCopied] = useState(false);
  const text = shareMessage(names, url || 'Your family link appears here.', true);

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <section className="rounded-3xl border border-[#0F2B5B]/10 bg-white p-5 sm:p-6 space-y-4">
      <div>
        <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Family</p>
        <h2 className="mt-1 font-arbitra-display text-2xl text-[#0F2B5B]">Share the draft</h2>
        <p className="mt-1 text-sm text-slate-500">
          A watermarked link for family, before any payment. Search engines are asked not to index it.
        </p>
      </div>
      <button
        type="button"
        onClick={onCreate}
        disabled={busy}
        className="min-h-[44px] w-full rounded-full bg-[#0F2B5B] px-4 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
      >
        {busy ? 'Preparing link…' : url ? 'Refresh family link' : 'Share draft with family'}
      </button>
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {url && (
        <>
          <p className="text-xs text-slate-500 break-all">{url}</p>
          <div className="grid grid-cols-2 gap-2">
            <a className={shareClass} href={viberShareUrl(text)}>
              Viber
            </a>
            <a className={shareClass} href={messengerShareUrl(url)} target="_blank" rel="noreferrer">
              Messenger
            </a>
            <button type="button" className={shareClass} onClick={copy}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <a className={`${shareClass} text-slate-500`} href={whatsAppShareUrl(text)} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </>
      )}
    </section>
  );
};

const shareClass =
  'min-h-[44px] rounded-2xl border border-slate-200 px-3 text-sm font-semibold text-[#0F2B5B] inline-flex items-center justify-center cursor-pointer hover:border-[#8C54A3]/50';
