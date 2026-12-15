import React, { useState } from 'react';
import { messengerShareUrl, shareMessage, triggerViberShareWithFallback, whatsAppShareUrl } from '../../utils/shareLinks';

interface FamilyShareSheetProps {
  url: string;
  names: string;
}

export const FamilyShareSheet: React.FC<FamilyShareSheetProps> = ({ url, names }) => {
  const [copied, setCopied] = useState(false);
  const [viberNote, setViberNote] = useState('');
  if (!url) return null;
  const text = shareMessage(names, url, true);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="rounded-2xl border border-[#8C54A3]/25 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Family preview ready</p>
          <p className="mt-0.5 text-xs text-[rgb(var(--muted))] truncate max-w-[260px] sm:max-w-xs">{url}</p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg bg-[#1C1826] px-3.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#8C54A3] transition-colors"
        >
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          className={shareClass}
          onClick={() =>
            triggerViberShareWithFallback(text, url, () => {
              setViberNote('Viber not detected — link copied to clipboard.');
              window.setTimeout(() => setViberNote(''), 3500);
            })
          }
        >
          Viber
        </button>
        <a className={shareClass} href={messengerShareUrl(url)} target="_blank" rel="noreferrer">
          Messenger
        </a>
        <a className={shareClass} href={whatsAppShareUrl(text)} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
      </div>
      {viberNote && <p className="text-xs text-[#8C54A3]">{viberNote}</p>}
    </div>
  );
};

const shareClass =
  'min-h-[42px] rounded-lg border border-black/10 bg-[#FAF8FC] px-3 text-sm font-medium text-[#1C1826] hover:border-[#8C54A3]/50 inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors';
