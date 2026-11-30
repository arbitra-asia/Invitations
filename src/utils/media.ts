import QRCode from 'qrcode';
import { WeddingEvent } from '../types/invitation';

export async function compressImageToWebP(file: File, maxBytes = 140 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.84;
        let dataUrl = canvas.toDataURL('image/webp', quality);
        while (dataUrl.length * 0.75 > maxBytes && quality > 0.32) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/webp', quality);
        }

        if (dataUrl.length > 235000) {
          const scale = 0.72;
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/webp', 0.72);
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatIcsDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '20261220T033000Z';
  }
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function downloadEventsIcs(coupleLabel: string, events: WeddingEvent[]): void {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Invitations By Arbitra//Wedding Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];

  events.forEach((ev, idx) => {
    const start = new Date(ev.dateTimeIso);
    const end = new Date((Number.isNaN(start.getTime()) ? Date.now() : start.getTime()) + 2 * 60 * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:arbitra-${idx}-${Date.now()}@invitations.arbitra.asia`,
      `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
      `DTSTART:${formatIcsDate(ev.dateTimeIso)}`,
      `DTEND:${formatIcsDate(end.toISOString())}`,
      `SUMMARY:${coupleLabel} — ${ev.titleEn}`,
      `LOCATION:${ev.venueEn}, ${ev.addressEn}`,
      `DESCRIPTION:${ev.titleMy} (${ev.venueMy})`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${coupleLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-wedding.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const escapeCell = (val: string | number | boolean) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function generateQrPngDataUrl(url: string, darkColor = '#0F2B5B'): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 600,
    margin: 2,
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
  });
}

export async function generateQrSvgString(url: string, darkColor = '#0F2B5B'): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    margin: 2,
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
  });
}
