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

export function isHexDark(hex: string): boolean {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.35;
}

/**
 * Multi-layered atmospheric backdrop behind frosted glass cards so rich gradients
 * visibly bloom and refract through every section, ritual, and preview card.
 */
export function getAmbientBackdropStyle(palette: DesignPalette): CSSProperties {
  const sec = palette.accentSecondary || palette.accent;
  const dark = isHexDark(palette.bg);
  const bloomA = hexToRgba(palette.accent, dark ? 0.24 : 0.26);
  const bloomB = hexToRgba(sec, dark ? 0.22 : 0.28);
  const baseGrad = palette.gradientCss || buildGradientCss(palette.gradientSpec);

  return {
    backgroundColor: palette.bg,
    backgroundImage: `radial-gradient(circle at 14% 12%, ${bloomA} 0%, transparent 46%), radial-gradient(circle at 86% 24%, ${bloomB} 0%, transparent 48%), radial-gradient(circle at 50% 82%, ${bloomA} 0%, transparent 52%), ${baseGrad}`,
    color: palette.text,
  };
}

/**
 * Translucent frosted glass surface over rich gradients with glowing metallic
 * borders and optional 3D elevation depth. Never opaque flat white.
 */
export function getCardSurfaceStyle(
  palette: DesignPalette,
  options?: { opacity?: number }
): CSSProperties {
  const dark = isHexDark(palette.surface);
  const alpha = options?.opacity ?? (dark ? 0.58 : 0.48);
  const sec = palette.accentSecondary || palette.accent;

  const topHighlight = dark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.85)';
  const rimInner = hexToRgba(sec, dark ? 0.42 : 0.34);
  const rimGlow = hexToRgba(palette.accent, dark ? 0.38 : 0.28);
  const rimCrisp = hexToRgba(palette.accent, dark ? 0.58 : 0.45);

  let shadowDepth = '';
  if (palette.shadowPreset === 'elevated-3d') {
    shadowDepth = dark
      ? ', 0 20px 44px -12px rgba(4, 8, 18, 0.65), 0 34px 68px -24px rgba(4, 8, 18, 0.48)'
      : ', 0 18px 42px -12px rgba(20, 24, 38, 0.16), 0 32px 64px -24px rgba(20, 24, 38, 0.12)';
  } else if (palette.shadowPreset === 'soft-float') {
    shadowDepth = dark
      ? ', 0 12px 30px -10px rgba(4, 8, 18, 0.52)'
      : ', 0 12px 28px -8px rgba(20, 24, 38, 0.12)';
  }

  return {
    background: `linear-gradient(155deg, ${hexToRgba(palette.surface, Math.min(0.85, alpha + 0.16))} 0%, ${hexToRgba(palette.surface, alpha)} 55%, ${hexToRgba(palette.gradientSpec?.bgTo || palette.bg, Math.max(0.28, alpha - 0.08))} 100%)`,
    backdropFilter: 'blur(18px) saturate(140%)',
    WebkitBackdropFilter: 'blur(18px) saturate(140%)',
    borderColor: palette.borderStyle === 'none' ? hexToRgba(palette.accent, 0.22) : rimCrisp,
    boxShadow: `inset 0 1px 0 ${topHighlight}, inset 0 0 0 1px ${rimInner}, 0 0 26px -4px ${rimGlow}${shadowDepth}`,
    color: palette.text,
  };
}

/**
 * Lighter translucent glass treatment for nested tiles (countdown boxes, FAQs,
 * gift account chips, and landing catalogue info trays).
 */
export function getGlassTileStyle(palette: DesignPalette): CSSProperties {
  const dark = isHexDark(palette.surface);
  const alpha = dark ? 0.52 : 0.42;
  const sec = palette.accentSecondary || palette.accent;

  return {
    background: `linear-gradient(150deg, ${hexToRgba(palette.surface, alpha + 0.14)} 0%, ${hexToRgba(palette.surface, alpha)} 100%)`,
    backdropFilter: 'blur(14px) saturate(135%)',
    WebkitBackdropFilter: 'blur(14px) saturate(135%)',
    borderColor: hexToRgba(palette.accent, dark ? 0.50 : 0.38),
    boxShadow: `inset 0 1px 0 ${dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.78)'}, inset 0 0 0 1px ${hexToRgba(sec, 0.24)}, 0 0 16px -4px ${hexToRgba(palette.accent, 0.22)}`,
    color: palette.text,
  };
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
    nameEn: 'Warm Champagne & Amber Gold',
    nameMy: 'ရှန်ပိန်ရွှေနှင့် ပိုးသားအလင်း',
    tagline: 'Luminous Frosted Glass over Rich Champagne Silk Gradient',
    ritualLabel: 'Silk Veil & Embossed Monogram Reveal',
    motifLabel: 'Rich Champagne Gradient · Glowing Gold Metallic Rim',
    demoSlug: 'shwe-aung-may',
    palettes: [
      {
        id: 'silk-pearl-champagne',
        name: 'Warm Champagne & Burnished Gold',
        bg: '#EAD0A7',
        gradientSpec: { bgFrom: '#F7E6CA', bgVia: '#EBD0A7', bgTo: '#D9B27D', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #F7E6CA 0%, #EBD0A7 52%, #D9B27D 100%)',
        surface: '#FFF9F0',
        text: '#22170D',
        muted: '#5E462D',
        accent: '#946218',
        accentSecondary: '#D6A954',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Satin Rose-Amber & Deep Garnet',
        bg: '#ECC0B7',
        gradientSpec: { bgFrom: '#FBE6E1', bgVia: '#F0C4BC', bgTo: '#DC9A90', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #FBE6E1 0%, #F0C4BC 52%, #DC9A90 100%)',
        surface: '#FFF6F4',
        text: '#2D1116',
        muted: '#663B42',
        accent: '#851F33',
        accentSecondary: '#C88E46',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Velvet Claret & Molten Gold',
        bg: '#3B0F1A',
        gradientSpec: { bgFrom: '#2C0A13', bgVia: '#541727', bgTo: '#240810', angle: 140 },
        gradientCss: 'linear-gradient(140deg, #2C0A13 0%, #541727 52%, #240810 100%)',
        surface: '#451421',
        text: '#FCF7EE',
        muted: '#E8CFC6',
        accent: '#E9C474',
        accentSecondary: '#F6E1AE',
        accentText: '#240810',
        displayFont: 'plus-jakarta',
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
    nameEn: 'Eucalyptus Sage & Jade Silk',
    nameMy: 'ယူကလစ်စိမ်းမြနှင့် ရွှေအိုရောင်',
    tagline: 'Frosted Botanical Glass over Rich Eucalyptus & Jade Gradient',
    ritualLabel: 'Botanical Veil & Pressed Seal Reveal',
    motifLabel: 'Rich Sage Gradient · Glowing Brass & Jade Rim',
    demoSlug: 'emerald-thura-hnin',
    palettes: [
      {
        id: 'eucalyptus-silk',
        name: 'Eucalyptus Sage & Brushed Brass',
        bg: '#BDDAC8',
        gradientSpec: { bgFrom: '#DCECE1', bgVia: '#BDDAC8', bgTo: '#96C0A8', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #DCECE1 0%, #BDDAC8 52%, #96C0A8 100%)',
        surface: '#F4FBF7',
        text: '#10261C',
        muted: '#385747',
        accent: '#185D43',
        accentSecondary: '#B69148',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Celadon Jade & Burnished Brass',
        bg: '#C3DCCB',
        gradientSpec: { bgFrom: '#E3EFE6', bgVia: '#C3DCCB', bgTo: '#99C2AA', angle: 160 },
        gradientCss: 'linear-gradient(160deg, #E3EFE6 0%, #C3DCCB 52%, #99C2AA 100%)',
        surface: '#F6FBF8',
        text: '#132A1F',
        muted: '#3E5A4C',
        accent: '#7E5E21',
        accentSecondary: '#22654A',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Deep Forest Satin & Champagne',
        bg: '#0D2A20',
        gradientSpec: { bgFrom: '#0A2118', bgVia: '#154232', bgTo: '#081B14', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #0A2118 0%, #154232 52%, #081B14 100%)',
        surface: '#143C2D',
        text: '#FAF8F2',
        muted: '#C7DFD3',
        accent: '#E4C37D',
        accentSecondary: '#9AD4B7',
        accentText: '#0A2118',
        displayFont: 'plus-jakarta',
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
    nameEn: 'Coastal Sapphire & Pearl Silk',
    nameMy: 'နီလာမိုးပြာနှင့် ပုလဲရောင်',
    tagline: 'Translucent Glass over Luminous Sapphire & Sky Silk Gradient',
    ritualLabel: 'Frosted Horizon & Pearl Crest Reveal',
    motifLabel: 'Rich Sapphire Gradient · Glowing Silver-Blue Rim',
    demoSlug: 'midnight-kyaw-su',
    palettes: [
      {
        id: 'coastal-mist-pearl',
        name: 'Coastal Sapphire & Pearl Mist',
        bg: '#B3CEF3',
        gradientSpec: { bgFrom: '#DBE8FC', bgVia: '#B3CEF3', bgTo: '#84ACE2', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #DBE8FC 0%, #B3CEF3 52%, #84ACE2 100%)',
        surface: '#F6FAFF',
        text: '#0F1F3D',
        muted: '#3B5175',
        accent: '#1E468A',
        accentSecondary: '#7EA5E0',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'French Lapis & Warm Gold',
        bg: '#BBD2F6',
        gradientSpec: { bgFrom: '#E1ECFD', bgVia: '#BBD2F6', bgTo: '#8FB3E8', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #E1ECFD 0%, #BBD2F6 52%, #8FB3E8 100%)',
        surface: '#F7FAFF',
        text: '#122446',
        muted: '#3F557D',
        accent: '#8C6726',
        accentSecondary: '#2C559A',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Royal Sapphire & Silver Glow',
        bg: '#0E1B3B',
        gradientSpec: { bgFrom: '#09122B', bgVia: '#182D61', bgTo: '#081024', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #09122B 0%, #182D61 52%, #081024 100%)',
        surface: '#152754',
        text: '#F7FAFF',
        muted: '#C3D3F0',
        accent: '#D8E5FD',
        accentSecondary: '#90B5F2',
        accentText: '#09122B',
        displayFont: 'plus-jakarta',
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
    tagline: 'Romantic Frosted Glass over Satin Rose Blush Gradient',
    ritualLabel: 'Pressed Wax Seal & Silk Envelope Reveal',
    motifLabel: 'Rich Rose Blush Gradient · Glowing Rose-Gold Rim',
    demoSlug: 'ivory-min-ei',
    palettes: [
      {
        id: 'dusk-rose-silk',
        name: 'Rose Blush & Antique Rose-Gold',
        bg: '#F4C8C4',
        gradientSpec: { bgFrom: '#FCE7E5', bgVia: '#F4C8C4', bgTo: '#E4A29F', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #FCE7E5 0%, #F4C8C4 52%, #E4A29F 100%)',
        surface: '#FFF6F5',
        text: '#331820',
        muted: '#6B424C',
        accent: '#993F4D',
        accentSecondary: '#D4947A',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Peony Silk & Warm Champagne',
        bg: '#F0CBC2',
        gradientSpec: { bgFrom: '#FCEAE5', bgVia: '#F0CBC2', bgTo: '#DEA89E', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #FCEAE5 0%, #F0CBC2 52%, #DEA89E 100%)',
        surface: '#FFF7F5',
        text: '#361A20',
        muted: '#6D444C',
        accent: '#8B414D',
        accentSecondary: '#C69258',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Dusty Mauve & Satin Rose',
        bg: '#E6C6D6',
        gradientSpec: { bgFrom: '#F7E7EF', bgVia: '#E6C6D6', bgTo: '#D1A0B9', angle: 155 },
        gradientCss: 'linear-gradient(155deg, #F7E7EF 0%, #E6C6D6 52%, #D1A0B9 100%)',
        surface: '#FDF6FA',
        text: '#301624',
        muted: '#654054',
        accent: '#7F3958',
        accentSecondary: '#C8859A',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
    nameEn: 'Obsidian Velvet & Champagne Gold',
    nameMy: 'အနက်ရောင်ကတ္တီပါနှင့် ရှန်ပိန်ရွှေ',
    tagline: 'Smoked Glass over Deep Obsidian Gradient with Glowing Gold Rim',
    ritualLabel: 'Silk Curtain Parting Reveal',
    motifLabel: 'Deep Obsidian Gradient · Glowing Gold Metallic Rim',
    demoSlug: 'deco-zayar-nwe',
    palettes: [
      {
        id: 'obsidian-velvet-gold',
        name: 'Obsidian Velvet & Champagne Gold',
        bg: '#121622',
        gradientSpec: { bgFrom: '#101420', bgVia: '#1F263D', bgTo: '#0B0E17', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #101420 0%, #1F263D 52%, #0B0E17 100%)',
        surface: '#192036',
        text: '#FAF7F0',
        muted: '#CBD3E6',
        accent: '#E5C579',
        accentSecondary: '#F5DFAA',
        accentText: '#0B0E17',
        displayFont: 'outfit',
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
        name: 'Warm Honey Silk & Brushed Brass',
        bg: '#E4CEAD',
        gradientSpec: { bgFrom: '#F5E8D5', bgVia: '#E4CEAD', bgTo: '#D1B183', angle: 150 },
        gradientCss: 'linear-gradient(150deg, #F5E8D5 0%, #E4CEAD 52%, #D1B183 100%)',
        surface: '#FDF8F0',
        text: '#1C1712',
        muted: '#594E40',
        accent: '#88601A',
        accentSecondary: '#C8A052',
        accentText: '#FFFFFF',
        displayFont: 'plus-jakarta',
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
        name: 'Champagne Gold & Obsidian Ink',
        bg: '#E8D2B1',
        gradientSpec: { bgFrom: '#F7EAD7', bgVia: '#E8D2B1', bgTo: '#D7B687', angle: 145 },
        gradientCss: 'linear-gradient(145deg, #F7EAD7 0%, #E8D2B1 52%, #D7B687 100%)',
        surface: '#FDF8F0',
        text: '#181A22',
        muted: '#575045',
        accent: '#92671D',
        accentSecondary: '#2C3245',
        accentText: '#FFFFFF',
        displayFont: 'outfit',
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
    tagline: t.tagline || 'Custom Editorial Wedding Edition',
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
  const effectiveGradient = customSurfaceColors?.bg
    ? `linear-gradient(145deg, ${customSurfaceColors.bg} 0%, ${customSurfaceColors.bg} 100%)`
    : base.gradientCss;

  return {
    ...base,
    bg: effectiveBg,
    gradientCss: effectiveGradient,
    surface: customSurfaceColors?.surface || base.surface,
    text: customSurfaceColors?.text || base.text,
    accent: effectiveAccent,
  };
}
