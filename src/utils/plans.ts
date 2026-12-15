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

export interface DesignPalette {
  id: string;
  name: string;
  bg: string;
  gradientCss: string;
  gradientSpec: GradientSpec;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentText: string;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  borderRadius: BorderRadiusId;
  shadowPreset: ShadowPresetId;
  borderStyle: BorderStyleId;
  kanoteBorderMode: KanoteBorderMode;
  kanotePatternId: string;
  ritualStyle: RitualStyleId;
  customSvg?: SanitizedSvgData;
  /** Set only for data-driven custom designs. Builtin palettes omit this. */
  presentation?: DesignPresentation;
}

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

export const DESIGN_CATALOG: Record<BuiltinDesignId, DesignMeta> = {
  'shwe-maroon': {
    id: 'shwe-maroon',
    nameEn: 'Ivory Paper & Garnet Rose-Gold',
    nameMy: 'ဆင်စွယ်နှင့် ကျောက်နီ ရွှေပန်းရောင်',
    tagline: 'Ivory stationery with garnet ink and soft rose-gold',
    ritualLabel: 'Sealed Envelope & Rose-Gold Wax Reveal',
    motifLabel: 'Ivory paper · Garnet ink · Rose-gold seal',
    demoSlug: 'shwe-aung-may',
    palettes: [
      {
        id: 'silk-pearl-champagne',
        name: 'Ivory Paper & Rose-Gold',
        bg: '#F3E6D8',
        gradientSpec: { bgFrom: '#FBF4EC', bgVia: '#F3E6D8', bgTo: '#E5D0BC', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #FBF4EC 0%, #F3E6D8 52%, #E5D0BC 100%)',
        surface: '#FFFBF7',
        text: '#2A1A16',
        muted: '#6B5048',
        accent: '#7A2E3A',
        accentSecondary: '#C98A7B',
        accentText: '#FFFFFF',
        displayFont: 'playfair',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'kanote-lotus-scroll',
        ritualStyle: 'silk-veil',
      },
      {
        id: 'ivory-garnet-silk',
        name: 'Blush Satin & Deep Garnet',
        bg: '#F2D5CF',
        gradientSpec: { bgFrom: '#FBEAE6', bgVia: '#F2D5CF', bgTo: '#E3B5AE', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #FBEAE6 0%, #F2D5CF 52%, #E3B5AE 100%)',
        surface: '#FFF8F6',
        text: '#2D1116',
        muted: '#6A4248',
        accent: '#851F33',
        accentSecondary: '#D4A08C',
        accentText: '#FFFFFF',
        displayFont: 'playfair',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'kanote-lotus-scroll',
        ritualStyle: 'wax-seal',
      },
      {
        id: 'velvet-claret-evening',
        name: 'Claret Evening & Soft Rose-Gold',
        bg: '#4A1C28',
        gradientSpec: { bgFrom: '#3A1520', bgVia: '#5C2434', bgTo: '#2F121B', angle: 140 },
        gradientCss: 'linear-gradient(140deg, #3A1520 0%, #5C2434 52%, #2F121B 100%)',
        surface: '#5A2836',
        text: '#FBF5F1',
        muted: '#E8C9C0',
        accent: '#D4A08C',
        accentSecondary: '#E8C4B5',
        accentText: '#2F121B',
        displayFont: 'playfair',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'kanote-lotus-scroll',
        ritualStyle: 'silk-veil',
      },
    ],
  },
  'emerald-champagne': {
    id: 'emerald-champagne',
    nameEn: 'Eucalyptus Sage & Rose-Gold',
    nameMy: 'ယူကလစ်စိမ်းမြနှင့် ရွှေပန်းရောင်',
    tagline: 'Botanical sage silk with soft rose-gold accents',
    ritualLabel: 'Botanical Envelope & Pressed Seal Reveal',
    motifLabel: 'Sage paper · Forest ink · Rose-gold seal',
    demoSlug: 'emerald-thura-hnin',
    palettes: [
      {
        id: 'eucalyptus-silk',
        name: 'Eucalyptus Sage & Rose-Gold',
        bg: '#D4E6DB',
        gradientSpec: { bgFrom: '#EAF4EE', bgVia: '#D4E6DB', bgTo: '#B5D0C2', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #EAF4EE 0%, #D4E6DB 52%, #B5D0C2 100%)',
        surface: '#F7FBF8',
        text: '#13261C',
        muted: '#3E5A4C',
        accent: '#1B5C44',
        accentSecondary: '#C98A7B',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'header-footer',
        kanotePatternId: 'botanical-orchid-vine',
        ritualStyle: 'editorial-fade',
      },
      {
        id: 'celadon-stone',
        name: 'Celadon Jade & Soft Copper-Rose',
        bg: '#D7E8DC',
        gradientSpec: { bgFrom: '#ECF5EF', bgVia: '#D7E8DC', bgTo: '#B6D2C2', angle: 160 },
        gradientCss: 'linear-gradient(160deg, #ECF5EF 0%, #D7E8DC 52%, #B6D2C2 100%)',
        surface: '#F8FCF9',
        text: '#132A1F',
        muted: '#3E5A4C',
        accent: '#22654A',
        accentSecondary: '#D4A08C',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'soft-12',
        shadowPreset: 'soft-float',
        borderStyle: 'hairline',
        kanoteBorderMode: 'header-footer',
        kanotePatternId: 'botanical-orchid-vine',
        ritualStyle: 'editorial-fade',
      },
      {
        id: 'forest-satin',
        name: 'Forest Silk & Champagne-Rose',
        bg: '#16372C',
        gradientSpec: { bgFrom: '#122C24', bgVia: '#1E4A3A', bgTo: '#0F241D', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #122C24 0%, #1E4A3A 52%, #0F241D 100%)',
        surface: '#214F3F',
        text: '#F7F4EE',
        muted: '#C9DFD4',
        accent: '#D4A08C',
        accentSecondary: '#9AD4B7',
        accentText: '#0F241D',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'header-footer',
        kanotePatternId: 'botanical-orchid-vine',
        ritualStyle: 'silk-veil',
      },
    ],
  },
  'midnight-silver': {
    id: 'midnight-silver',
    nameEn: 'Coastal Sapphire & Pearl',
    nameMy: 'နီလာမိုးပြာနှင့် ပုလဲရောင်',
    tagline: 'Soft sapphire silk with pearl and rose-gold pinpoints',
    ritualLabel: 'Horizon Envelope & Pearl Seal Reveal',
    motifLabel: 'Sapphire mist · Pearl ink · Soft rose-gold',
    demoSlug: 'midnight-kyaw-su',
    palettes: [
      {
        id: 'coastal-mist-pearl',
        name: 'Coastal Sapphire & Pearl Mist',
        bg: '#C9DBF2',
        gradientSpec: { bgFrom: '#E6EEF9', bgVia: '#C9DBF2', bgTo: '#A4BFE6', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #E6EEF9 0%, #C9DBF2 52%, #A4BFE6 100%)',
        surface: '#F7FAFF',
        text: '#14233F',
        muted: '#4A5F80',
        accent: '#1E468A',
        accentSecondary: '#C9A090',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'manrope',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'celestial-horizon',
        ritualStyle: 'editorial-fade',
      },
      {
        id: 'french-blue-silk',
        name: 'French Lapis & Rose-Gold',
        bg: '#CDDCF4',
        gradientSpec: { bgFrom: '#E8F0FB', bgVia: '#CDDCF4', bgTo: '#A8C1E8', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #E8F0FB 0%, #CDDCF4 52%, #A8C1E8 100%)',
        surface: '#F8FAFF',
        text: '#122446',
        muted: '#455A7C',
        accent: '#2C559A',
        accentSecondary: '#D4A08C',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'manrope',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'celestial-horizon',
        ritualStyle: 'silk-veil',
      },
      {
        id: 'evening-sapphire',
        name: 'Night Sapphire & Pearl Rose',
        bg: '#152447',
        gradientSpec: { bgFrom: '#101B38', bgVia: '#1D3160', bgTo: '#0D1730', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #101B38 0%, #1D3160 52%, #0D1730 100%)',
        surface: '#223868',
        text: '#F5F8FF',
        muted: '#C5D4F0',
        accent: '#E8C4B5',
        accentSecondary: '#B7CBF0',
        accentText: '#0D1730',
        displayFont: 'cormorant',
        bodyFont: 'manrope',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'celestial-horizon',
        ritualStyle: 'editorial-fade',
      },
    ],
  },
  'ivory-rosegold': {
    id: 'ivory-rosegold',
    nameEn: 'Rose Blush & Antique Rose-Gold',
    nameMy: 'နှင်းဆီပိုးသားနှင့် ရွှေပန်းရောင်',
    tagline: 'Romantic blush satin led by antique rose-gold',
    ritualLabel: 'Pressed Wax Seal & Silk Envelope Reveal',
    motifLabel: 'Blush paper · Rose ink · Antique rose-gold',
    demoSlug: 'ivory-min-ei',
    palettes: [
      {
        id: 'dusk-rose-silk',
        name: 'Rose Blush & Antique Rose-Gold',
        bg: '#F6D2CE',
        gradientSpec: { bgFrom: '#FCEBE8', bgVia: '#F6D2CE', bgTo: '#E8B0AB', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #FCEBE8 0%, #F6D2CE 52%, #E8B0AB 100%)',
        surface: '#FFF7F6',
        text: '#331820',
        muted: '#6B424C',
        accent: '#9A4554',
        accentSecondary: '#D4A08C',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'soft-12',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'rose-petal-scroll',
        ritualStyle: 'wax-seal',
      },
      {
        id: 'peony-porcelain',
        name: 'Peony Silk & Soft Rose-Gold',
        bg: '#F3D0C8',
        gradientSpec: { bgFrom: '#FCEAE5', bgVia: '#F3D0C8', bgTo: '#E2B0A5', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #FCEAE5 0%, #F3D0C8 52%, #E2B0A5 100%)',
        surface: '#FFF8F6',
        text: '#361A20',
        muted: '#6D444C',
        accent: '#8B414D',
        accentSecondary: '#C98A7B',
        accentText: '#FFFFFF',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'subtle-8',
        shadowPreset: 'soft-float',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'rose-petal-scroll',
        ritualStyle: 'wax-seal',
      },
      {
        id: 'mauve-velvet-mist',
        name: 'Mauve Evening & Rose-Gold',
        bg: '#4A2A3A',
        gradientSpec: { bgFrom: '#3B2130', bgVia: '#5A3346', bgTo: '#2F1A26', angle: 155 },
        gradientCss: 'linear-gradient(155deg, #3B2130 0%, #5A3346 52%, #2F1A26 100%)',
        surface: '#5C3548',
        text: '#FBF4F7',
        muted: '#E5C5D2',
        accent: '#D4A08C',
        accentSecondary: '#E8C4B5',
        accentText: '#2F1A26',
        displayFont: 'cormorant',
        bodyFont: 'dm-sans',
        borderRadius: 'soft-12',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'corners',
        kanotePatternId: 'rose-petal-scroll',
        ritualStyle: 'wax-seal',
      },
    ],
  },
  'noir-deco': {
    id: 'noir-deco',
    nameEn: 'Obsidian Silk & Rose-Gold',
    nameMy: 'အနက်ရောင်ပိုးသားနှင့် ရွှေပန်းရောင်',
    tagline: 'Evening obsidian stationery with restrained rose-gold',
    ritualLabel: 'Gate-Fold Envelope Reveal',
    motifLabel: 'Obsidian silk · Ivory line · Rose-gold seal',
    demoSlug: 'deco-zayar-nwe',
    palettes: [
      {
        id: 'obsidian-velvet-gold',
        name: 'Obsidian Silk & Rose-Gold',
        bg: '#171B28',
        gradientSpec: { bgFrom: '#12161F', bgVia: '#232A3C', bgTo: '#0E1118', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #12161F 0%, #232A3C 52%, #0E1118 100%)',
        surface: '#222836',
        text: '#F8F4EF',
        muted: '#C9CFDC',
        accent: '#D4A08C',
        accentSecondary: '#E8C4B5',
        accentText: '#0E1118',
        displayFont: 'playfair',
        bodyFont: 'manrope',
        borderRadius: 'subtle-8',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'editorial-arch-corner',
        ritualStyle: 'split-curtain',
      },
      {
        id: 'alabaster-brass',
        name: 'Ivory Paper & Charcoal Rose-Gold',
        bg: '#EFE4D6',
        gradientSpec: { bgFrom: '#F8F1E7', bgVia: '#EFE4D6', bgTo: '#DCCBB6', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #F8F1E7 0%, #EFE4D6 52%, #DCCBB6 100%)',
        surface: '#FDF9F3',
        text: '#1C1712',
        muted: '#5C5248',
        accent: '#2C3245',
        accentSecondary: '#C98A7B',
        accentText: '#FFFFFF',
        displayFont: 'playfair',
        bodyFont: 'manrope',
        borderRadius: 'subtle-8',
        shadowPreset: 'soft-float',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'editorial-arch-corner',
        ritualStyle: 'split-curtain',
      },
      {
        id: 'champagne-obsidian',
        name: 'Warm Ivory & Obsidian Ink',
        bg: '#EDE0CF',
        gradientSpec: { bgFrom: '#F7EEE3', bgVia: '#EDE0CF', bgTo: '#D9C5AE', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #F7EEE3 0%, #EDE0CF 52%, #D9C5AE 100%)',
        surface: '#FDF8F0',
        text: '#181A22',
        muted: '#5A5348',
        accent: '#3A4054',
        accentSecondary: '#D4A08C',
        accentText: '#FFFFFF',
        displayFont: 'playfair',
        bodyFont: 'manrope',
        borderRadius: 'crisp-4',
        shadowPreset: 'elevated-3d',
        borderStyle: 'hairline',
        kanoteBorderMode: 'none',
        kanotePatternId: 'editorial-arch-corner',
        ritualStyle: 'split-curtain',
      },
    ],
  },
};

export const DESIGN_IDS: BuiltinDesignId[] = [
  'shwe-maroon',
  'emerald-champagne',
  'midnight-silver',
  'ivory-rosegold',
  'noir-deco',
];

export const DEFAULT_VISIBLE_SECTIONS: VisibleSections = {
  countdown: true,
  ourStory: true,
  gallery: true,
  dressCode: true,
  travelInfo: true,
  faq: true,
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
