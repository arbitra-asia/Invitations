const FONT_HREFS: Record<string, string> = {
  outfit: 'family=Outfit:wght@400;500;600;700',
  manrope: 'family=Manrope:wght@400;500;600;700',
  'dm-sans': 'family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600',
  playfair: 'family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500',
  cormorant: 'family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600',
  'noto-serif-myanmar': 'family=Noto+Serif+Myanmar:wght@400;600;700',
  'jetbrains-mono': 'family=JetBrains+Mono:wght@400;600',
};

const loaded = new Set<string>();

/** Theme display and pairing faces load on demand when an edition or editor requests them. */
export function ensureThemeFonts(fonts: string[]): void {
  const expanded = new Set<string>();
  fonts.forEach((font) => {
    if (!font) return;
    expanded.add(font);
    if (font === 'playfair' || font === 'cormorant') {
      expanded.add('noto-serif-myanmar');
    }
  });
  const pending = Array.from(expanded).filter((font) => FONT_HREFS[font] && !loaded.has(font));
  if (pending.length === 0 || typeof document === 'undefined') return;
  pending.forEach((font) => loaded.add(font));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${pending.map((font) => FONT_HREFS[font]).join('&')}&display=swap`;
  document.head.appendChild(link);
}
