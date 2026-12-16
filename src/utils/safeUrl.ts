/** Allow only http(s) URLs for guest-facing hrefs. */
export function sanitizeHttpUrl(raw: string | undefined | null): string {
  const value = (raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/** Turn a Google Maps share/place URL into an embeddable maps URL when possible. */
export function mapsEmbedUrl(raw: string | undefined | null): string {
  const safe = sanitizeHttpUrl(raw);
  if (!safe) return '';
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('google.') && host !== 'maps.app.goo.gl' && host !== 'goo.gl') return '';
    if (parsed.pathname.includes('/embed')) return safe;
    const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
    if (q) return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
    const at = parsed.pathname.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (at) return `https://www.google.com/maps?q=${at[1]},${at[2]}&output=embed`;
    return `https://www.google.com/maps?q=${encodeURIComponent(safe)}&output=embed`;
  } catch {
    return '';
  }
}
