const PROJECT = 'steel-forklift-b7jcg';
const DATABASE = 'ai-studio-invitations-1cfb02b3-8488-4c34-894f-17a67eec8696';
const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyBZxB_p3XY4HJs56D7ccvBD-lLTdSr9paM';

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
    mapValue?: { fields?: Record<string, unknown> };
  };
  if (typeof field.stringValue === 'string') return field.stringValue;
  if (typeof field.timestampValue === 'string') return field.timestampValue;
  if (field.mapValue?.fields) {
    const nested: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(field.mapValue.fields)) {
      nested[key] = decodeValue(child);
    }
    return nested;
  }
  return '';
}

async function readDoc(path: string): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents/${path}?key=${API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) return null;
  const body = await response.json();
  const fields = (body.fields || {}) as Record<string, unknown>;
  const plain: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    plain[key] = decodeValue(value);
  }
  return plain;
}

function htmlPage(options: { title: string; description: string; image: string; noindex: boolean }): string {
  const robots = options.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '';
  return `<!doctype html><html><head><meta charset="utf-8" />${robots}
<title>${escapeHtml(options.title)}</title>
<meta property="og:title" content="${escapeHtml(options.title)}" />
<meta property="og:description" content="${escapeHtml(options.description)}" />
<meta property="og:image" content="${escapeHtml(options.image)}" />
<meta property="og:type" content="website" />
</head><body></body></html>`;
}

export default async function handler(
  req: { query?: { path?: string } },
  res: { setHeader: (name: string, value: string) => void; status: (code: number) => { send: (body: string) => void } }
) {
  const path = String(req.query?.path || '/');
  const origin = 'https://invitations.arbitra.asia';
  const image = `${origin}/assets/aistudio/arbitra-mark.png`;
  let title = 'Invitations By Arbitra';
  let description = 'A digital invitation.';
  let noindex = false;

  try {
    if (path.startsWith('/p/')) {
      noindex = true;
      const token = path.slice(3);
      const preview = await readDoc(`previews/${token}`);
      title = 'Draft invitation · Arbitra';
      description = preview ? 'A family draft. Not indexed.' : 'This draft link has expired.';
    } else {
      const slug = path.replace(/^\//, '').split('/')[0];
      if (/^[a-z0-9-]{2,80}$/.test(slug)) {
        const lookup = await readDoc(`slugs/${slug}`);
        if (lookup && lookup.status === 'active' && typeof lookup.invitationId === 'string') {
          const invitation = await readDoc(`invitations/${lookup.invitationId}`);
          const content = invitation?.content as { en?: { groomName?: string; brideName?: string; weddingDateLabel?: string } } | undefined;
          const groom = content?.en?.groomName || '';
          const bride = content?.en?.brideName || '';
          const date = content?.en?.weddingDateLabel || '';
          if (groom || bride) title = `${groom} & ${bride}`.replace(/^ & | & $/g, '');
          if (date) description = date;
        }
      }
    }
  } catch {
    /* Fall back to the brand card. */
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(htmlPage({ title, description, image, noindex }));
}
