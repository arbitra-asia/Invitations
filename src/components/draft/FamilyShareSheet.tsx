import React, { useState } from 'react';
import { messengerShareUrl, shareMessage, viberShareUrl, whatsAppShareUrl } from '../../utils/shareLinks';

interface FamilyShareSheetProps {
  url: string;
  names: string;
}

export const FamilyShareSheet: React.FC<FamilyShareSheetProps> = ({ url, names }) => {
  const [copied, setCopied] = useState(false);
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
      <a className={`${shareClass} text-[rgb(var(--muted))]`} href={whatsAppShareUrl(text)} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
    </div>
  );
};

const shareClass =
  'min-h-[44px] rounded-full border border-black/10 px-3 text-sm font-semibold inline-flex items-center justify-center cursor-pointer';
