function readFirebaseEnv(): { project: string; database: string; apiKey: string } | null {
  const project = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const database = (process.env.FIREBASE_DATABASE_ID || '').trim();
  const apiKey = (process.env.FIREBASE_API_KEY || '').trim();
  if (!project || !database || !apiKey) return null;
  return { project, database, apiKey };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeValue(value: unknown): unknown {
  if (!value || typeof value !== 'object') return '';
  const field = value as {
    stringValue?: string;
    timestampValue?: string;
    integerValue?: string;
    doubleValue?: number;
    booleanValue?: boolean;
    arrayValue?: { values?: unknown[] };
    mapValue?: { fields?: Record<string, unknown> };
  };
  if (typeof field.stringValue === 'string') return field.stringValue;
  if (typeof field.timestampValue === 'string') return field.timestampValue;
  if (typeof field.integerValue === 'string') return Number(field.integerValue);
  if (typeof field.doubleValue === 'number') return field.doubleValue;
  if (typeof field.booleanValue === 'boolean') return field.booleanValue;
  if (field.arrayValue?.values) {
    return field.arrayValue.values.map((item) => decodeValue(item));
  }
  if (field.mapValue?.fields) {
    const nested: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(field.mapValue.fields)) {
      nested[key] = decodeValue(child);
    }
    return nested;
  }
  return '';
}

function decodeFields(fields: Record<string, unknown> | undefined): Record<string, unknown> {
  const plain: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields || {})) {
    plain[key] = decodeValue(value);
  }
  return plain;
}

async function readDoc(path: string): Promise<Record<string, unknown> | null> {
  const env = readFirebaseEnv();
  if (!env) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.project)}/databases/${encodeURIComponent(env.database)}/documents/${path}?key=${encodeURIComponent(env.apiKey)}`;
  const response = await fetch(url);
  if (!response.ok) return null;
  const body = await response.json();
  return decodeFields(body.fields as Record<string, unknown> | undefined);
}

async function readCollection(path: string): Promise<Array<Record<string, unknown>>> {
  const env = readFirebaseEnv();
  if (!env) return [];
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.project)}/databases/${encodeURIComponent(env.database)}/documents/${path}?pageSize=12&key=${encodeURIComponent(env.apiKey)}`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const body = await response.json();
  const docs = Array.isArray(body.documents) ? body.documents : [];
  return docs.map((d: { fields?: Record<string, unknown> }) => decodeFields(d.fields));
}

function isExpiredTimestamp(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const ms = Date.parse(val);
  return !Number.isNaN(ms) && ms <= Date.now();
}

function resolveOrigin(req: { headers?: Record<string, string | string[] | undefined> }): string {
  const rawHost = req.headers?.['x-forwarded-host'] ?? req.headers?.['host'];
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost || '').split(',')[0].trim();
  if (host) {
    const rawProto = req.headers?.['x-forwarded-proto'];
    const proto = ((Array.isArray(rawProto) ? rawProto[0] : rawProto) || 'https').split(',')[0].trim();
    return `${proto}://${host}`;
  }
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  return appUrl || 'https://invitations.arbitra.asia';
}

interface CopyBlock {
  brideName?: string;
  groomName?: string;
  primaryNames?: string;
  secondaryNames?: string;
  hostNames?: string;
  eventTitle?: string;
  weddingDateLabel?: string;
}

function resolveHeadline(invitation: Record<string, unknown>): { title: string; dateLabel: string } {
  const content = (invitation.content || {}) as { en?: CopyBlock; my?: CopyBlock };
  const en = content.en || {};
  const my = content.my || {};
  const eventType = String(invitation.eventType || 'wedding');
  const first = en.primaryNames || en.groomName || my.primaryNames || my.groomName || '';
  const second = en.secondaryNames || en.brideName || my.secondaryNames || my.brideName || '';
  const eventTitle = en.eventTitle || my.eventTitle || '';
  const hostNames = en.hostNames || my.hostNames || '';

  let title = '';
  if (eventType === 'wedding') {
    if (first && second) title = `${first} & ${second}`;
    else title = first || second || eventTitle;
  } else if (eventType === 'birthday') {
    title = eventTitle || (first ? `${first}'s Celebration` : hostNames);
  } else {
    title = eventTitle || hostNames || (first && second ? `${first} & ${second}` : first || second);
  }

  const dateLabel = en.weddingDateLabel || my.weddingDateLabel || '';
  return { title: title.trim(), dateLabel: dateLabel.trim() };
}

function safeHttpsImage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function htmlPage(options: {
  title: string;
  description: string;
  image: string;
  url: string;
  noindex: boolean;
}): string {
  const robots = options.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '';
  return `<!doctype html><html><head><meta charset="utf-8" />${robots}
<title>${escapeHtml(options.title)}</title>
<meta name="description" content="${escapeHtml(options.description)}" />
<link rel="canonical" href="${escapeHtml(options.url)}" />
<meta property="og:url" content="${escapeHtml(options.url)}" />
<meta property="og:title" content="${escapeHtml(options.title)}" />
<meta property="og:description" content="${escapeHtml(options.description)}" />
<meta property="og:image" content="${escapeHtml(options.image)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:type" content="website" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(options.title)}" />
<meta name="twitter:description" content="${escapeHtml(options.description)}" />
<meta name="twitter:image" content="${escapeHtml(options.image)}" />
</head><body></body></html>`;
}

export default async function handler(
  req: { query?: { path?: string }; headers?: Record<string, string | string[] | undefined> },
  res: { setHeader: (name: string, value: string) => void; status: (code: number) => { send: (body: string) => void } }
) {
  const reqPath = String(req.query?.path || '/');
  const origin = resolveOrigin(req);
  const fullUrl = `${origin}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`;
  let image = `${origin}/assets/aistudio/arbitra-mark.png`;
  let title = 'Invitations By Arbitra';
  let description = 'Bilingual Myanmar & English digital invitations.';
  let noindex = false;

  try {
    if (reqPath.startsWith('/p/')) {
      noindex = true;
      const token = reqPath.slice(3).split('/')[0];
      const preview = /^[a-zA-Z0-9_-]{4,128}$/.test(token) ? await readDoc(`previews/${token}`) : null;
      if (preview && !isExpiredTimestamp(preview.expiresAt)) {
        const resolved = resolveHeadline(preview);
        title = resolved.title ? `${resolved.title} · Draft Preview` : 'Draft Invitation · Arbitra';
        description = resolved.dateLabel || 'A private family draft preview on Arbitra.';
      } else {
        title = 'Draft Link Expired · Arbitra';
        description = 'This temporary family preview link has expired.';
      }
    } else {
      const slug = reqPath.replace(/^\//, '').split('/')[0];
      if (/^[a-z0-9-]{2,80}$/.test(slug)) {
        const lookup = await readDoc(`slugs/${slug}`);
        if (lookup && isExpiredTimestamp(lookup.expiresAt)) {
          noindex = true;
          title = 'Invitation Link Removed · Arbitra';
          description = 'This invitation link has completed its post-event window and been removed.';
        } else if (lookup && lookup.status === 'active' && typeof lookup.invitationId === 'string') {
          const invitation = await readDoc(`invitations/${lookup.invitationId}`);
          if (invitation && isExpiredTimestamp(invitation.expiresAt)) {
            noindex = true;
            title = 'Invitation Link Removed · Arbitra';
            description = 'This invitation link has completed its post-event window and been removed.';
          } else if (invitation && invitation.status === 'active') {
            const resolved = resolveHeadline(invitation);
            if (resolved.title) title = `${resolved.title} · Arbitra`;
            if (resolved.dateLabel) description = resolved.dateLabel;
            const mediaList = await readCollection(`invitations/${lookup.invitationId}/media`);
            const hero =
              mediaList.find((m) => m.kind === 'hero' && safeHttpsImage(m.dataUrl)) ||
              mediaList.find((m) => safeHttpsImage(m.dataUrl));
            const heroUrl = hero ? safeHttpsImage(hero.dataUrl) : '';
            if (heroUrl) image = heroUrl;
          }
        }
      }
    }
  } catch {
    /* Fall back to the brand card. */
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(htmlPage({ title, description, image, url: fullUrl, noindex }));
}
