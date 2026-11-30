export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return null;
  }
  const num = parseInt(cleaned, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const transform = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(rgb.r) + 0.7152 * transform(rgb.g) + 0.0722 * transform(rgb.b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isWcagAaText(fgHex: string, bgHex: string): boolean {
  return getContrastRatio(fgHex, bgHex) >= 4.5;
}

export function isWcagAaLarge(fgHex: string, bgHex: string): boolean {
  return getContrastRatio(fgHex, bgHex) >= 3.0;
}

export function pickReadableTextOn(bgHex: string): string {
  const darkContrast = getContrastRatio('#0F172A', bgHex);
  const lightContrast = getContrastRatio('#FFFFFF', bgHex);
  return darkContrast >= lightContrast ? '#0F172A' : '#FFFFFF';
}
