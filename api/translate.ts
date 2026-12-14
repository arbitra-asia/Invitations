import { GoogleGenAI } from '@google/genai';

interface TranslateBody {
  sourceLang?: 'en' | 'my';
  targetLang?: 'en' | 'my';
  text?: string;
}

export default async function handler(req: { method?: string; body?: TranslateBody }, res: {
  status: (code: number) => { json: (body: unknown) => void };
}) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(503).json({ error: 'Translation is not configured yet.' });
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
