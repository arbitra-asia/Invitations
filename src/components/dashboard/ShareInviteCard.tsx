import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, QrCode } from 'lucide-react';
import { InvitationDoc } from '../../types/invitation';
import { resolveEventCopy } from '../../utils/eventCopy';
import { generateQrPngDataUrl, generateQrSvgString } from '../../utils/media';

interface ShareInviteCardProps {
  invitation: InvitationDoc;
  inviteUrl: string;
  accentColor?: string;
}

export const ShareInviteCard: React.FC<ShareInviteCardProps> = ({
  invitation,
  inviteUrl,
  accentColor = '#8C54A3',
}) => {
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const copyEn = useMemo(() => resolveEventCopy(invitation, 'en'), [invitation]);
  const dateLabel = copyEn.dateLabel || invitation.content.en.weddingDateLabel;
  const headline = copyEn.headline;

  useEffect(() => {
    let cancelled = false;
    generateQrPngDataUrl(inviteUrl, accentColor)
      .then((png) => {
        if (!cancelled) setQrPngUrl(png);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [inviteUrl, accentColor]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const downloadCardPng = async () => {
    if (!qrPngUrl) return;
    setDownloading(true);
    try {
      const width = 900;
      const height = 1200;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Soft Arbitra-inspired share card
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#FAF8FC');
      gradient.addColorStop(0.55, '#F3EEFA');
      gradient.addColorStop(1, '#E8F7FA');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 70, 80, width - 140, height - 160, 36);
      ctx.fill();

      ctx.strokeStyle = 'rgba(140, 84, 163, 0.22)';
      ctx.lineWidth = 2;
      roundRect(ctx, 70, 80, width - 140, height - 160, 36);
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.font = '600 28px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Invitations By Arbitra', width / 2, 170);

      ctx.fillStyle = '#1C1826';
      ctx.font = '700 48px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
      wrapCenteredText(ctx, headline, width / 2, 280, width - 220, 58);

      ctx.fillStyle = '#5A5468';
      ctx.font = '500 28px "DM Sans", sans-serif';
      ctx.fillText(dateLabel || 'Save the date', width / 2, 420);

      const qr = await loadImage(qrPngUrl);
      const qrSize = 360;
      const qrX = (width - qrSize) / 2;
      const qrY = 500;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 24);
      ctx.fill();
      ctx.drawImage(qr, qrX, qrY, qrSize, qrSize);

      ctx.fillStyle = '#5A5468';
      ctx.font = '500 22px "DM Sans", sans-serif';
      ctx.fillText('Scan to open the invitation', width / 2, 930);

      ctx.fillStyle = accentColor;
      ctx.font = '600 20px "DM Sans", sans-serif';
      const shortUrl = inviteUrl.replace(/^https?:\/\//, '');
      ctx.fillText(shortUrl, width / 2, 980);

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${invitation.slug}-share-card.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F2B5B] inline-flex items-center gap-2">
            <QrCode className="w-4 h-4" />
            Family share card + QR
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Send this card to family on Viber/Messenger. They can scan the QR to open the invite.
          </p>
        </div>
      </div>

      <div
        ref={cardRef}
        className="rounded-2xl border border-slate-200 overflow-hidden bg-gradient-to-br from-[#FAF8FC] via-white to-[#EAF7FA] p-5"
      >
        <div className="text-center space-y-2">
          <p className="text-[10px] uppercase tracking-[0.18em] font-semibold" style={{ color: accentColor }}>
            Invitations By Arbitra
          </p>
          <h3 className="text-xl font-bold text-slate-900 font-arbitra-display tracking-tight">{headline}</h3>
          <p className="text-sm text-slate-600">{dateLabel}</p>
        </div>
        <div className="mt-5 flex justify-center">
          {qrPngUrl ? (
            <img
              src={qrPngUrl}
              alt="Invitation QR code"
              className="w-48 h-48 rounded-xl border border-slate-200 bg-white p-2"
            />
          ) : (
            <div className="w-48 h-48 rounded-xl border border-dashed border-slate-300 bg-white animate-pulse" />
          )}
        </div>
        <p className="mt-4 text-center text-xs text-slate-500 break-all">{inviteUrl}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copyLink}
          className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Link copied' : 'Copy invite link'}
        </button>
        <button
          type="button"
          onClick={downloadCardPng}
          disabled={!qrPngUrl || downloading}
          className="px-4 py-2 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {downloading ? 'Preparing…' : 'Download share card PNG'}
        </button>
        {qrPngUrl && (
          <a
            href={qrPngUrl}
            download={`${invitation.slug}-qr.png`}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
          >
            Download QR only
          </a>
        )}
        <button
          type="button"
          onClick={async () => {
            const svg = await generateQrSvgString(inviteUrl, accentColor);
            const blob = new Blob([svg], { type: 'image/svg+xml' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${invitation.slug}-qr.svg`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          Download QR SVG
        </button>
      </div>
    </div>
  );
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, centerX, startY + i * lineHeight);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
