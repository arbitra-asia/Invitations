const FONT_HREFS: Record<string, string> = {
  outfit: 'family=Outfit:wght@400;500;600;700',
  manrope: 'family=Manrope:wght@400;500;600;700',
  playfair: 'family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400',
  cormorant: 'family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500',
};

const loaded = new Set<string>();

/** Latin display faces load with the invitation, not on the first landing paint. */
export function ensureThemeFonts(fonts: string[]): void {
  const pending = fonts.filter((font) => FONT_HREFS[font] && !loaded.has(font));
  if (pending.length === 0 || typeof document === 'undefined') return;
  pending.forEach((font) => loaded.add(font));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${pending.map((font) => FONT_HREFS[font]).join('&')}&display=swap`;
  document.head.appendChild(link);
}
