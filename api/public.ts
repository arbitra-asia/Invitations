import crypto from 'node:crypto';

type PublicAction = 'rsvp' | 'wish' | 'preview' | 'analytics';

interface ReqLike {
  method?: string;
  body?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}

interface ResLike {
  status: (code: number) => { json: (body: unknown) => void };
}

const RATE_RULES: Record<PublicAction, { windowMs: number; max: number }> = {
  rsvp: { windowMs: 10 * 60 * 1000, max: 10 },
  wish: { windowMs: 10 * 60 * 1000, max: 10 },
  preview: { windowMs: 10 * 60 * 1000, max: 6 },
  analytics: { windowMs: 10 * 60 * 1000, max: 30 },
};

const ipActionHits = new Map<string, number[]>();

function readHeader(headers: ReqLike['headers'], name: string): string {
  const val = headers?.[name] ?? headers?.[name.toLowerCase()];
  return Array.isArray(val) ? String(val[0] || '') : String(val || '');
}

function clientIp(req: ReqLike): string {
  const forwarded = readHeader(req.headers, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function isAllowedOrigin(req: ReqLike): boolean {
  const origin = readHeader(req.headers, 'origin');
  if (!origin) return true;
  const host = (readHeader(req.headers, 'x-forwarded-host') || readHeader(req.headers, 'host'))
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function isRateLimited(ip: string, action: PublicAction): boolean {
  const rule = RATE_RULES[action];
  const key = `${ip}:${action}`;
  const now = Date.now();
  const recent = (ipActionHits.get(key) || []).filter((ts) => now - ts < rule.windowMs);
  if (recent.length >= rule.max) {
    ipActionHits.set(key, recent);
    return true;
  }
  recent.push(now);
  ipActionHits.set(key, recent);
  return false;
}

function readFirebaseEnv(): { project: string; database: string; apiKey: string } | null {
  const project = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const database = (process.env.FIREBASE_DATABASE_ID || '').trim();
  const apiKey = (process.env.FIREBASE_API_KEY || '').trim();
  if (!project || !database || !apiKey) return null;
  return { project, database, apiKey };
}

function toFirestoreValue(val: unknown): Record<string, unknown> {
  if (val === null || val === undefined) return { nullValue: null };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }
  return fields;
}

function safeId(raw: unknown, maxLen = 80): string {
  const clean = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return clean.slice(0, maxLen);
}

function safeStr(raw: unknown, maxLen: number): string {
  return String(raw || '').trim().slice(0, maxLen);
}

function sanitizePreviewContentBlock(raw: unknown): Record<string, unknown> {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const strFields: Array<[string, number]> = [
    ['heroGreeting', 200],
    ['brideName', 120],
    ['brideTitle', 120],
    ['brideBio', 500],
    ['brideParents', 200],
    ['groomName', 120],
    ['groomTitle', 120],
    ['groomBio', 500],
    ['groomParents', 200],
    ['monogramLetters', 24],
    ['weddingDateLabel', 160],
    ['lunarDateLabel', 160],
    ['storyTitle', 120],
    ['storyText', 2000],
    ['dressCodeTitle', 120],
    ['dressCodeText', 500],
    ['travelText', 800],
    ['liveStreamLabel', 120],
    ['liveStreamUrl', 300],
    ['giftNote', 500],
    ['thankYouMessage', 800],
    ['primaryNames', 120],
    ['secondaryNames', 120],
    ['hostNames', 180],
    ['eventTitle', 160],
    ['rolePrimary', 120],
    ['roleSecondary', 120],
    ['countdownTitle', 120],
    ['scheduleTitle', 120],
  ];
  const out: Record<string, unknown> = {};
  for (const [field, limit] of strFields) {
    if (field in src) out[field] = safeStr(src[field], limit);
  }
  const faqRaw = Array.isArray(src.faqItems) ? src.faqItems.slice(0, 12) : [];
  out.faqItems = faqRaw.map((item, idx) => {
    const f = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return {
      id: safeId(f.id || `faq_${idx}`, 40) || `faq_${idx}`,
      question: safeStr(f.question, 200),
      answer: safeStr(f.answer, 600),
    };
  });
  return out;
}

async function commitFirestore(
  env: { project: string; database: string; apiKey: string },
  writes: Array<Record<string, unknown>>,
  appCheckToken: string
): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (appCheckToken) headers['X-Firebase-AppCheck'] = appCheckToken;
  return fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.project)}/databases/${encodeURIComponent(env.database)}/documents:commit?key=${encodeURIComponent(env.apiKey)}`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ writes }),
    }
  );
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin.' });
    return;
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const action = body.action as PublicAction;
  if (!['rsvp', 'wish', 'preview', 'analytics'].includes(action)) {
    res.status(400).json({ error: 'Invalid public action.' });
    return;
  }
  if (isRateLimited(clientIp(req), action)) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    return;
  }
  const env = readFirebaseEnv();
  if (!env) {
    res.status(503).json({ error: 'Service is not configured yet.' });
    return;
  }
  const appCheckToken = readHeader(req.headers, 'x-firebase-appcheck');
  const docBase = `projects/${env.project}/databases/${env.database}/documents`;

  try {
    if (action === 'rsvp') {
      const invitationId = safeId(body.invitationId, 128);
      const guestName = safeStr(body.guestName, 120);
      const phone = safeStr(body.phone, 40);
      const guestCode = safeId(body.guestCode, 64);
      const attending = Boolean(body.attending);
      const seats = attending ? Math.max(1, Math.min(20, Math.round(Number(body.seats || 1)))) : 0;
      const mealChoice = safeStr(body.mealChoice, 80);
      const notes = safeStr(body.notes, 500);
      const ownerUid = safeStr(body.ownerUid, 128);
      if (!invitationId || !guestName) {
        res.status(400).json({ error: 'Missing required RSVP fields.' });
        return;
      }

      const phoneDigits = phone.replace(/\D/g, '').slice(0, 24);
      const rsvpId = guestCode
        ? `rsvp_g_${guestCode}`.slice(0, 120)
        : phoneDigits.length >= 6
          ? `rsvp_p_${phoneDigits}`.slice(0, 120)
          : `rsvp_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

      const writes: Array<Record<string, unknown>> = [
        {
          update: {
            name: `${docBase}/invitations/${invitationId}/rsvps/${rsvpId}`,
            fields: toFirestoreFields({
              guestName,
              phone,
              attending,
              seats,
              mealChoice,
              notes,
              guestCode,
              ownerUid,
            }),
          },
          updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
        },
      ];

      if (guestCode) {
        writes.push({
          update: {
            name: `${docBase}/invitations/${invitationId}/guests/${guestCode}`,
            fields: toFirestoreFields({
              rsvpStatus: attending ? 'attending' : 'declined',
            }),
          },
          updateMask: { fieldPaths: ['rsvpStatus', 'updatedAt'] },
          updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: true },
        });
      }

      const resp = await commitFirestore(env, writes, appCheckToken);
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        res.status(resp.status === 403 ? 403 : 400).json({
          error: resp.status === 403 ? 'RSVP could not be accepted for this invitation.' : 'RSVP failed.',
          detail: errText.slice(0, 180),
        });
        return;
      }
      res.status(200).json({ id: rsvpId });
      return;
    }

    if (action === 'wish') {
      const invitationId = safeId(body.invitationId, 128);
      const guestName = safeStr(body.guestName, 100);
      const relationship = safeStr(body.relationship, 80);
      const message = safeStr(body.message, 600);
      const approved = Boolean(body.approved);
      const ownerUid = safeStr(body.ownerUid, 128);
      if (!invitationId || !guestName || !message) {
        res.status(400).json({ error: 'Missing required wish fields.' });
        return;
      }
      const wishId = `wish_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      const resp = await commitFirestore(
        env,
        [
          {
            update: {
              name: `${docBase}/invitations/${invitationId}/wishes/${wishId}`,
              fields: toFirestoreFields({
                guestName,
                relationship,
                message,
                approved,
                ownerUid,
              }),
            },
            updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
            currentDocument: { exists: false },
          },
        ],
        appCheckToken
      );
      if (!resp.ok) {
        res.status(resp.status === 403 ? 403 : 400).json({ error: 'Could not submit blessing.' });
        return;
      }
      res.status(200).json({ id: wishId });
      return;
    }

    if (action === 'preview') {
      const token = `preview_${crypto.randomBytes(9).toString('hex')}`;
      const rawContent = body.content && typeof body.content === 'object' ? (body.content as Record<string, unknown>) : {};
      const rawEvents = Array.isArray(body.events) ? body.events.slice(0, 6) : [];
      const rawGifts = Array.isArray(body.giftAccounts) ? body.giftAccounts.slice(0, 6) : [];
      const rawVis = body.visibleSections && typeof body.visibleSections === 'object'
        ? (body.visibleSections as Record<string, unknown>)
        : {};
      const visibleKeys = [
        'countdown', 'ourStory', 'gallery', 'dressCode', 'travelInfo',
        'faq', 'liveStream', 'gifts', 'wishingWell', 'tableLookup',
        'music', 'video', 'lunarDate',
      ];
      const visibleSections: Record<string, boolean> = {};
      for (const k of visibleKeys) {
        if (k in rawVis) visibleSections[k] = Boolean(rawVis[k]);
      }

      const events = rawEvents.map((item, idx) => {
        const ev = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        return {
          id: safeId(ev.id || `ev-${idx + 1}`, 40) || `ev-${idx + 1}`,
          titleEn: safeStr(ev.titleEn, 120),
          titleMy: safeStr(ev.titleMy, 160),
          dateTimeIso: safeStr(ev.dateTimeIso, 48),
          timeLabelEn: safeStr(ev.timeLabelEn, 60),
          timeLabelMy: safeStr(ev.timeLabelMy, 80),
          venueEn: safeStr(ev.venueEn, 160),
          venueMy: safeStr(ev.venueMy, 200),
          addressEn: safeStr(ev.addressEn, 240),
          addressMy: safeStr(ev.addressMy, 280),
          googleMapsUrl: safeStr(ev.googleMapsUrl, 320),
          targetGroups: Array.isArray(ev.targetGroups)
            ? ev.targetGroups.slice(0, 5).map((g) => safeStr(g, 20))
            : ['all'],
        };
      });

      const giftAccounts = rawGifts.map((item, idx) => {
        const g = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        return {
          id: safeId(g.id || `gift-${idx + 1}`, 40) || `gift-${idx + 1}`,
          provider: safeStr(g.provider, 24),
          accountName: safeStr(g.accountName, 120),
          accountNumber: safeStr(g.accountNumber, 64),
        };
      });

      const coverDataUrl = typeof body.coverDataUrl === 'string' && body.coverDataUrl.length <= 80000
        ? body.coverDataUrl
        : '';

      const previewDoc: Record<string, unknown> = {
        slugLabel: safeStr(body.slugLabel || 'draft', 80) || 'draft',
        designId: safeId(body.designId || 'shwe-maroon', 80) || 'shwe-maroon',
        paletteId: safeStr(body.paletteId || 'silk-pearl-champagne', 64) || 'silk-pearl-champagne',
        customAccentColor: safeStr(body.customAccentColor, 16),
        content: {
          en: sanitizePreviewContentBlock(rawContent.en),
          my: sanitizePreviewContentBlock(rawContent.my),
        },
        events,
        visibleSections,
        giftAccounts,
        eventType: ['wedding', 'birthday', 'party', 'corporate', 'general'].includes(String(body.eventType))
          ? String(body.eventType)
          : 'wedding',
        plan: ['basic', 'standard', 'premium'].includes(String(body.plan)) ? String(body.plan) : 'basic',
        coverDataUrl,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      if (body.customSurfaceColors && typeof body.customSurfaceColors === 'object') {
        const surf = body.customSurfaceColors as Record<string, unknown>;
        previewDoc.customSurfaceColors = {
          bg: safeStr(surf.bg, 16),
          surface: safeStr(surf.surface, 16),
          text: safeStr(surf.text, 16),
        };
      }
      if (['plus-jakarta', 'outfit', 'manrope', 'playfair', 'cormorant'].includes(String(body.displayFont))) {
        previewDoc.displayFont = String(body.displayFont);
      }
      if (['centered', 'split', 'overlay', 'stacked'].includes(String(body.heroStyle))) {
        previewDoc.heroStyle = String(body.heroStyle);
      }

      const resp = await commitFirestore(
        env,
        [
          {
            update: {
              name: `${docBase}/previews/${token}`,
              fields: toFirestoreFields(previewDoc),
            },
            updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
            currentDocument: { exists: false },
          },
        ],
        appCheckToken
      );
      if (!resp.ok) {
        res.status(resp.status === 403 ? 403 : 400).json({ error: 'Could not save preview.' });
        return;
      }
      res.status(200).json({ token });
      return;
    }

    // analytics
    const type = String(body.type || '');
    if (!['draft_started', 'preview_shared', 'claim_submitted'].includes(type)) {
      res.status(400).json({ error: 'Invalid analytics type.' });
      return;
    }
    const eventId = `evt_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const analyticsDoc: Record<string, unknown> = { type };
    if (['basic', 'standard', 'premium'].includes(String(body.plan))) {
      analyticsDoc.plan = String(body.plan);
    }
    const resp = await commitFirestore(
      env,
      [
        {
          update: {
            name: `${docBase}/analyticsEvents/${eventId}`,
            fields: toFirestoreFields(analyticsDoc),
          },
          updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: false },
        },
      ],
      appCheckToken
    );
    if (!resp.ok) {
      res.status(resp.status === 403 ? 403 : 400).json({ error: 'Could not record event.' });
      return;
    }
    res.status(200).json({ id: eventId });
  } catch {
    res.status(502).json({ error: 'Public submission failed.' });
  }
}
