interface IcsReqLike {
  method?: string;
  query?: Record<string, unknown>;
}

interface IcsResLike {
  status: (code: number) => IcsResLike;
  setHeader: (name: string, value: string) => void;
  send: (body: string) => void;
}

interface CompactEvent {
  t?: string;
  s?: string;
  v?: string;
  a?: string;
}

const YANGON_OFFSET = '+06:30';

function parseYangonIso(raw: string): Date {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T09:00:00${YANGON_OFFSET}`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const d = new Date(hasTz ? trimmed : `${trimmed}${YANGON_OFFSET}`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .slice(0, 300);
}

export default async function handler(req: IcsReqLike, res: IcsResLike) {
  if (req.method && req.method !== 'GET') {
    res.status(405).send('Method not allowed');
    return;
  }

  const query = req.query || {};
  const slug = String(query.slug || 'event')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '') || 'event';
  const title = String(query.title || 'Invitation Event').trim().slice(0, 140);

  let events: CompactEvent[] = [];
  if (typeof query.events === 'string' && query.events.length <= 2400) {
    try {
      const parsed = JSON.parse(query.events);
      if (Array.isArray(parsed)) {
        events = parsed.slice(0, 6);
      }
    } catch {
      events = [];
    }
  }
  if (events.length === 0) {
    events = [
      {
        t: String(query.eventTitle || title).trim(),
        s: String(query.start || new Date().toISOString()).trim(),
        v: String(query.venue || '').trim(),
        a: String(query.address || '').trim(),
      },
    ];
  }

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Invitations By Arbitra//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const nowStamp = toIcsUtc(new Date());
  events.forEach((ev, idx) => {
    const startDate = parseYangonIso(String(ev.s || ''));
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
    const location = [ev.v, ev.a].filter(Boolean).join(', ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:arbitra-${slug}-${idx}@invitations.arbitra.asia`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsUtc(startDate)}`,
      `DTEND:${toIcsUtc(endDate)}`,
      `SUMMARY:${escapeIcsText(ev.t ? `${title} — ${ev.t}` : title)}`,
      ...(location ? [`LOCATION:${escapeIcsText(location)}`] : []),
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${slug}-event.ics"`);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(lines.join('\r\n'));
}
