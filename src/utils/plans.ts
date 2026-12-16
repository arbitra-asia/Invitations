import type { CSSProperties } from 'react';
import { normalizePresentation } from './designPresentation';
import {
  BodyFontId,
  BorderRadiusId,
  BorderStyleId,
  BuiltinDesignId,
  DesignId,
  DesignPresentation,
  DesignTemplate,
  DisplayFontId,
  GradientSpec,
  KanoteBorderMode,
  PlanTier,
  RitualStyleId,
  SanitizedSvgData,
  ShadowPresetId,
  VisibleSections,
} from '../types/invitation';
import type { ThemePalette } from '../types/theme';
import { buildBuiltinCatalog, DESIGN_IDS as REGISTRY_DESIGN_IDS } from '../designs/registry';

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMmk: number;
  audience: string;
  photoCap: number;
  allowedDesigns: BuiltinDesignId[];
  maxEvents: number;
  wishingWell: boolean;
  musicAndVideo: boolean;
  personalizedLinks: boolean;
  tableLookup: boolean;
  csvExport: boolean;
  pdfKeepsake: boolean;
  thankYouMode: boolean;
}

export const PLAN_DEFINITIONS: Record<PlanTier, PlanDefinition> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    priceMmk: 45000,
    audience: 'For intimate ceremonies',
    photoCap: 3,
    allowedDesigns: ['shwe-maroon'],
    maxEvents: 1,
    wishingWell: false,
    musicAndVideo: false,
    personalizedLinks: false,
    tableLookup: false,
    csvExport: false,
    pdfKeepsake: false,
    thankYouMode: false,
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    priceMmk: 95000,
    audience: 'For modern local & global celebrations',
    photoCap: 12,
    allowedDesigns: [
      'shwe-maroon',
      'emerald-champagne',
      'midnight-silver',
      'ivory-rosegold',
      'noir-deco',
      'porcelain-toile-floral',
      'applique-lace-ivory',
      'glass-garden-botanical',
    ],
    maxEvents: 3,
    wishingWell: true,
    musicAndVideo: true,
    personalizedLinks: true,
    tableLookup: true,
    csvExport: true,
    pdfKeepsake: false,
    thankYouMode: true,
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    priceMmk: 165000,
    audience: 'For grand multi-event destinations',
    photoCap: 30,
    allowedDesigns: [
      'shwe-maroon',
      'emerald-champagne',
      'midnight-silver',
      'ivory-rosegold',
      'noir-deco',
      'baroque-gold-frame',
      'porcelain-toile-floral',
      'applique-lace-ivory',
      'glass-garden-botanical',
      'royal-editorial-luxury',
    ],
    maxEvents: 6,
    wishingWell: true,
    musicAndVideo: true,
    personalizedLinks: true,
    tableLookup: true,
    csvExport: true,
    pdfKeepsake: true,
    thankYouMode: true,
  },
};

/** @deprecated Prefer ThemePalette from types/theme — alias kept for existing imports. */
export type DesignPalette = ThemePalette;

export interface DesignMeta {
  id: DesignId;
  nameEn: string;
  nameMy: string;
  tagline: string;
  ritualLabel: string;
  motifLabel: string;
  demoSlug: string;
  isCustom?: boolean;
  tierAccess?: 'all' | 'standard' | 'premium';
  palettes: DesignPalette[];
}

export function buildGradientCss(g: GradientSpec): string {
  return `linear-gradient(${g.angle}deg, ${g.bgFrom} 0%, ${g.bgVia} 52%, ${g.bgTo} 100%)`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').trim().replace(/^#/, '');
  let r = 255;
  let g = 250;
  let b = 242;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean) && !/^[0-9a-fA-F]{3}$/.test(clean)) return 1;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const r = channelLuminance(parseInt(full.slice(0, 2), 16));
  const g = channelLuminance(parseInt(full.slice(2, 4), 16));
  const b = channelLuminance(parseInt(full.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

/** WCAG AA for normal text is 4.5:1. */
export function meetsTextContrast(foreground: string, background: string, minimum = 4.5): boolean {
  return contrastRatio(foreground, background) >= minimum;
}

export function isHexDark(hex: string): boolean {
  return relativeLuminance(hex) < 0.35;
}

/**
 * Soft atmospheric page backdrop — gradient field without forcing frosted cards on top.
 */
export function getAmbientBackdropStyle(palette: DesignPalette): CSSProperties {
  const sec = palette.accentSecondary || palette.accent;
  const dark = isHexDark(palette.bg);
  const bloomA = hexToRgba(palette.accent, dark ? 0.18 : 0.14);
  const bloomB = hexToRgba(sec, dark ? 0.14 : 0.12);
  const baseGrad = palette.gradientCss || buildGradientCss(palette.gradientSpec);

  return {
    backgroundColor: palette.bg,
    backgroundImage: `radial-gradient(ellipse at 20% 0%, ${bloomA} 0%, transparent 55%), radial-gradient(ellipse at 90% 20%, ${bloomB} 0%, transparent 50%), ${baseGrad}`,
    color: palette.text,
  };
}

/**
 * Solid modern section surface — opaque stationery, hairline border, soft depth.
 * No frosted glass / backdrop blur.
 */
export function getCardSurfaceStyle(
  palette: DesignPalette,
  _options?: { opacity?: number }
): CSSProperties {
  const dark = isHexDark(palette.surface);
  const border = hexToRgba(palette.accent, dark ? 0.28 : 0.16);

  let shadow = 'none';
  if (palette.shadowPreset === 'elevated-3d') {
    shadow = dark
      ? '0 18px 40px -20px rgba(0,0,0,0.55)'
      : '0 16px 36px -22px rgba(28,24,38,0.18)';
  } else if (palette.shadowPreset === 'soft-float') {
    shadow = dark
      ? '0 10px 28px -16px rgba(0,0,0,0.45)'
      : '0 10px 28px -18px rgba(28,24,38,0.12)';
  }

  return {
    background: palette.surface,
    borderColor: palette.borderStyle === 'none' ? 'transparent' : border,
    boxShadow: shadow,
    color: palette.text,
  };
}

/**
 * Nested interactive tiles (countdown, FAQ rows) — solid, hoverable, no glass blur.
 */
export function getGlassTileStyle(palette: DesignPalette): CSSProperties {
  const dark = isHexDark(palette.surface);
  return {
    background: dark ? hexToRgba(palette.accent, 0.12) : hexToRgba(palette.accent, 0.06),
    borderColor: hexToRgba(palette.accent, dark ? 0.28 : 0.14),
    boxShadow: dark ? '0 8px 20px -16px rgba(0,0,0,0.5)' : '0 8px 20px -16px rgba(42,38,35,0.14)',
    color: palette.text,
  };
}

/** Inner schedule/gift/wish/RSVP panels — warm fill + soft elevation (not flat wireframes). */
export function getInnerCardStyle(palette: DesignPalette): CSSProperties {
  const dark = isHexDark(palette.surface);
  const wash = dark ? mixHex(palette.surface, '#ffffff', 0.06) : mixHex(palette.surface, '#fff8ef', 0.55);
  return {
    background: wash || palette.surface,
    borderColor: hexToRgba(palette.accent, dark ? 0.3 : 0.18),
    boxShadow: dark
      ? '0 10px 28px -18px rgba(0,0,0,0.55)'
      : '0 12px 28px -18px rgba(42,38,35,0.16)',
    color: palette.text,
  };
}

function mixHex(a: string, b: string, amount: number): string {
  const parse = (hex: string) => {
    const clean = hex.trim().replace(/^#/, '');
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  };
  const left = parse(a);
  const right = parse(b);
  if (!left || !right) return a;
  const t = Math.max(0, Math.min(1, amount));
  const channel = (x: number, y: number) => Math.round(x + (y - x) * t);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(channel(left.r, right.r))}${toHex(channel(left.g, right.g))}${toHex(channel(left.b, right.b))}`;
}

export function getRadiusClass(radius: BorderRadiusId): string {
  switch (radius) {
    case 'crisp-4':
      return 'rounded';
    case 'soft-12':
      return 'rounded-xl';
    case 'subtle-8':
    default:
      return 'rounded-lg';
  }
}

export function getShadowClass(shadow: ShadowPresetId): string {
  switch (shadow) {
    case 'none':
      return 'card-3d-none';
    case 'elevated-3d':
      return 'card-3d-sculpted';
    case 'soft-float':
    default:
      return 'card-3d-soft';
  }
}

export function getDisplayFontClass(font: DisplayFontId): string {
  switch (font) {
    case 'outfit':
      return 'font-design-outfit';
    case 'manrope':
      return 'font-design-manrope';
    case 'playfair':
      return 'font-design-playfair';
    case 'cormorant':
      return 'font-design-cormorant';
    case 'plus-jakarta':
    default:
      return 'font-design-plus-jakarta';
  }
}

export function getBodyFontClass(font: BodyFontId): string {
  switch (font) {
    case 'plus-jakarta':
      return 'font-body-plus-jakarta';
    case 'manrope':
      return 'font-body-manrope';
    case 'dm-sans':
    default:
      return 'font-body-dm-sans';
  }
}

/** Built from `src/designs/*` — one config file per edition. */
export const DESIGN_CATALOG: Record<BuiltinDesignId, DesignMeta> = buildBuiltinCatalog();

export const DESIGN_IDS: BuiltinDesignId[] = [...REGISTRY_DESIGN_IDS];

/** Guest-card defaults: FAQ/travel off; attire shown only when content exists. */
export const DEFAULT_VISIBLE_SECTIONS: VisibleSections = {
  countdown: true,
  ourStory: true,
  gallery: true,
  dressCode: true,
  travelInfo: false,
  faq: false,
  liveStream: false,
  gifts: true,
  wishingWell: true,
  tableLookup: false,
  music: true,
  video: false,
  lunarDate: true,
};

export function formatMmk(amount: number): string {
  return `${amount.toLocaleString('en-US')} MMK`;
}

/** Single upgrades offered around the event. Prices sit beside the tiers until the paywall is connected. */
export const PRE_EVENT_PACK_MMK = 25000;
export const KEEPSAKE_PACK_MMK = 35000;

export function designTemplateToPalette(t: DesignTemplate): DesignPalette {
  const gradientCss = buildGradientCss(t.gradient);
  return {
    id: `${t.id}-primary`,
    name: t.nameEn,
    bg: t.gradient.bgVia || t.gradient.bgFrom,
    gradientSpec: t.gradient,
    gradientCss,
    surface: t.surface,
    text: t.text,
    muted: t.muted,
    accent: t.accent,
    accentSecondary: t.accentSecondary,
    accentText: t.accentText,
    displayFont: t.displayFont,
    bodyFont: t.bodyFont,
    borderRadius: t.borderRadius,
    shadowPreset: t.shadowPreset,
    borderStyle: t.borderStyle,
    kanoteBorderMode: t.kanoteBorderMode,
    kanotePatternId: t.kanotePatternId,
    ritualStyle: t.ritualStyle,
    customSvg: t.customSvg,
    presentation: normalizePresentation(t.presentation, t.baseLayout),
  };
}

export function designTemplateToMeta(t: DesignTemplate): DesignMeta {
  return {
    id: t.id,
    nameEn: t.nameEn,
    nameMy: t.nameMy || t.nameEn,
    tagline: t.tagline || 'Custom editorial invitation edition',
    ritualLabel: t.ritualLabel || 'Silk Veil Editorial Reveal',
    motifLabel: t.motifLabel || 'Bespoke Gradient & Vector Ornamentation',
    demoSlug: 'shwe-aung-may',
    isCustom: true,
    tierAccess: t.tierAccess,
    palettes: [designTemplateToPalette(t)],
  };
}

export function mergeDesignCatalog(customTemplates: DesignTemplate[]): Record<string, DesignMeta> {
  const merged: Record<string, DesignMeta> = { ...DESIGN_CATALOG };
  // Include every template the caller passes — live Design Builder previews are often drafts.
  // Published-only filtering belongs at the fetch boundary (e.g. fetchPublishedDesigns).
  for (const t of customTemplates) {
    if (!t?.id) continue;
    merged[t.id] = designTemplateToMeta(t);
  }
  return merged;
}

export function getEffectivePalette(
  designId: DesignId,
  paletteId: string,
  customAccentColor?: string,
  customSurfaceColors?: { bg: string; surface: string; text: string },
  customTemplates: DesignTemplate[] = []
): DesignPalette {
  const merged = mergeDesignCatalog(customTemplates);
  const catalog = merged[designId] || DESIGN_CATALOG['shwe-maroon'];
  const matchedPalette = catalog.palettes.find((p) => p.id === paletteId);
  const base = matchedPalette || catalog.palettes[0];

  const effectiveAccent = matchedPalette
    ? customAccentColor || base.accent
    : customSurfaceColors?.bg && customAccentColor
      ? customAccentColor
      : base.accent;

  const effectiveBg = customSurfaceColors?.bg || base.bg;
  const effectiveSurface = customSurfaceColors?.surface || customSurfaceColors?.bg || base.surface;
  const effectiveGradient = customSurfaceColors?.bg
    ? `linear-gradient(145deg, ${customSurfaceColors.bg} 0%, ${customSurfaceColors.bg} 100%)`
    : base.gradientCss;
  const hasCustomSurface = Boolean(customSurfaceColors?.surface || customSurfaceColors?.bg || customSurfaceColors?.text);
  const effectiveMuted = hasCustomSurface
    ? (isHexDark(effectiveSurface) ? '#C8C2BA' : '#5C554F')
    : base.muted;

  return {
    ...base,
    bg: effectiveBg,
    gradientCss: effectiveGradient,
    surface: effectiveSurface,
    text: customSurfaceColors?.text || base.text,
    muted: effectiveMuted,
    accent: effectiveAccent,
  };
}
