const BURMESE_SCRIPT_RE = /[\u1000-\u109F\uAA60-\uAA7F\uA9E0-\uA9FF]/;
const ZAWGYI_MARKER_RE =
  /[\u1060-\u1097\u1033\u1034\u107E-\u1084\u108F\u1094\u1095]|(?:\u1031[\u1000-\u1021])|(?:^|[\s\u1000-\u1021])[\u103B\u103C]\u1031/u;

export function containsBurmese(text: string | undefined | null): boolean {
  if (!text) return false;
  return BURMESE_SCRIPT_RE.test(text);
}

export function isLikelyZawgyi(text: string | undefined | null): boolean {
  if (!text || !BURMESE_SCRIPT_RE.test(text)) return false;
  return ZAWGYI_MARKER_RE.test(text);
}

export function findZawgyiFields(fields: Record<string, unknown>): string[] {
  const flagged: string[] = [];
  for (const [key, val] of Object.entries(fields)) {
    if (typeof val === 'string' && isLikelyZawgyi(val)) {
      flagged.push(key);
    }
  }
  return flagged;
}

export function burmeseAttr(text: string | undefined | null, isMyLang = false): 'true' | undefined {
  return isMyLang || containsBurmese(text) ? 'true' : undefined;
}
