import { GoogleGenAI } from '@google/genai';

interface TranslateBody {
  sourceLang?: 'en' | 'my';
  targetLang?: 'en' | 'my';
  text?: string;
}

interface ReqLike {
  method?: string;
  body?: TranslateBody;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const ipHits = new Map<string, number[]>();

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
  const host = (readHeader(req.headers, 'x-forwarded-host') || readHeader(req.headers, 'host')).split(',')[0].trim().toLowerCase();
  if (!host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

async function verifyFirebaseIdToken(idToken: string, apiKey: string): Promise<boolean> {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!response.ok) return false;
  const body = (await response.json().catch(() => null)) as { users?: unknown[] } | null;
  return Boolean(body?.users && body.users.length > 0);
}

export default async function handler(req: ReqLike, res: {
  status: (code: number) => { json: (body: unknown) => void };
}) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin.' });
    return;
  }
  if (isRateLimited(clientIp(req))) {
    res.status(429).json({ error: 'Too many translation requests. Please wait a few minutes.' });
    return;
  }
  const firebaseApiKey = process.env.FIREBASE_API_KEY;
  const key = process.env.GEMINI_API_KEY;
  if (!key || !firebaseApiKey) {
    res.status(503).json({ error: 'Translation is not configured yet.' });
    return;
  }
  const authHeader = readHeader(req.headers, 'authorization');
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    res.status(401).json({ error: 'Sign in required to translate.' });
    return;
  }
  const validUser = await verifyFirebaseIdToken(idToken, firebaseApiKey).catch(() => false);
  if (!validUser) {
    res.status(401).json({ error: 'Invalid or expired sign-in token.' });
    return;
  }
  const text = String(req.body?.text || '').trim().slice(0, 1200);
  const target = req.body?.targetLang === 'en' ? 'English' : 'Myanmar (Burmese)';
  if (!text) {
    res.status(400).json({ error: 'Nothing to translate.' });
    return;
  }
  try {
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `Translate the following invitation text into ${target}. Return only the translation, preserving names that should stay as names.\n\n${text}`,
    });
    res.status(200).json({ text: (response.text || '').trim() });
  } catch {
    res.status(502).json({ error: 'Translation failed.' });
  }
}
