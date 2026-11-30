import { DesignId, PlanTier, VisibleSections } from '../types/invitation';

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMmk: number;
  audience: string;
  photoCap: number;
  allowedDesigns: DesignId[];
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
    audience: 'For modern Yangon & Mandalay weddings',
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
    audience: 'For grand multi-event celebrations',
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
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentText: string;
}

export interface DesignMeta {
  id: DesignId;
  nameEn: string;
  nameMy: string;
  ritualLabel: string;
  motifLabel: string;
  demoSlug: string;
  palettes: DesignPalette[];
}

export const DESIGN_CATALOG: Record<DesignId, DesignMeta> = {
  'shwe-maroon': {
    id: 'shwe-maroon',
    nameEn: 'Shwe Maroon & Silk Gold',
    nameMy: 'ရွှေမရွန်းနှင့်ပိုးရွှေ',
    ritualLabel: 'Kanote Lotus Seal & Royal Silk Reveal',
    motifLabel: 'Hand-Drawn Kanote Scrollwork & Padauk Florals',
    demoSlug: 'shwe-aung-may',
    palettes: [
      {
        id: 'silk-garnet',
        name: 'Bridal Silk Cream & Royal Garnet',
        bg: '#FCF8F2',
        surface: '#FFFFFF',
        text: '#4A121D',
        muted: '#7B4E56',
        accent: '#B4832E',
        accentSecondary: '#8A1C33',
        accentText: '#FFFFFF',
      },
      {
        id: 'crimson-ivory',
        name: 'Modern Ruby Velvet & Champagne',
        bg: '#581020',
        surface: '#6A1629',
        text: '#FFF9F0',
        muted: '#F0D7C5',
        accent: '#E5C06E',
        accentSecondary: '#F3D999',
        accentText: '#3B0814',
      },
      {
        id: 'pearl-rose-kanote',
        name: 'Pearl Blush & Antique Gold',
        bg: '#FDF5F2',
        surface: '#FFFFFF',
        text: '#5A1B2A',
        muted: '#855560',
        accent: '#9E2A43',
        accentSecondary: '#C89643',
        accentText: '#FFFFFF',
      },
    ],
  },
  'emerald-champagne': {
    id: 'emerald-champagne',
    nameEn: 'Sage & Champagne Floral',
    nameMy: 'မြစိမ်းနုနှင့်ပန်းဥယျာဉ်',
    ritualLabel: 'Blooming Botanical Orchid & Vine Reveal',
    motifLabel: 'Watercolour-Style Orchid Wreaths & Sage Foil',
    demoSlug: 'emerald-thura-hnin',
    palettes: [
      {
        id: 'botanical-ivory',
        name: 'Porcelain Ivory & Botanical Sage',
        bg: '#F7FAF7',
        surface: '#FFFFFF',
        text: '#173B2D',
        muted: '#527264',
        accent: '#23684E',
        accentSecondary: '#B89146',
        accentText: '#FFFFFF',
      },
      {
        id: 'celadon-champagne',
        name: 'Soft Celadon & Champagne Gold',
        bg: '#EEF4EF',
        surface: '#FBFDFB',
        text: '#163528',
        muted: '#4D6B5D',
        accent: '#9E7B36',
        accentSecondary: '#2A6E53',
        accentText: '#FFFFFF',
      },
      {
        id: 'evening-jade',
        name: 'Velvet Forest & Ivory Pearl',
        bg: '#113428',
        surface: '#174233',
        text: '#FAF8F2',
        muted: '#C8DCD2',
        accent: '#E2C27D',
        accentSecondary: '#9FD1B8',
        accentText: '#0D291F',
      },
    ],
  },
  'midnight-silver': {
    id: 'midnight-silver',
    nameEn: 'Celestial Blue & Pearl',
    nameMy: 'မိုးပြာနှင့်ပုလဲငွေရောင်',
    ritualLabel: 'Starlight Constellation & Crescent Moon',
    motifLabel: 'Moonflower Wreaths & Shimmering Starlight',
    demoSlug: 'midnight-kyaw-su',
    palettes: [
      {
        id: 'moonlight-pearl',
        name: 'Morning Mist & Dusty Blue',
        bg: '#F4F7FC',
        surface: '#FFFFFF',
        text: '#16284C',
        muted: '#526587',
        accent: '#2E5496',
        accentSecondary: '#9BB4DE',
        accentText: '#FFFFFF',
      },
      {
        id: 'sapphire-starlight',
        name: 'Royal Sapphire & Silver Pearl',
        bg: '#101F42',
        surface: '#172A57',
        text: '#F8FAFF',
        muted: '#C6D4F0',
        accent: '#D2E0FA',
        accentSecondary: '#8FB2F0',
        accentText: '#0E1B3B',
      },
      {
        id: 'french-blue',
        name: 'French Blue & Champagne Silk',
        bg: '#EDF2F9',
        surface: '#FFFFFF',
        text: '#1B325E',
        muted: '#576C94',
        accent: '#B68F48',
        accentSecondary: '#365B9D',
        accentText: '#FFFFFF',
      },
    ],
  },
  'ivory-rosegold': {
    id: 'ivory-rosegold',
    nameEn: 'Blush Ivory & Rose Gold',
    nameMy: 'ပန်းဆီနှင့်နှင်းဆီရွှေ',
    ritualLabel: 'Rose-Gold Wax Seal & Garden Blossom Envelope',
    motifLabel: 'Layered Garden Roses & Rose-Gold Silk Foil',
    demoSlug: 'ivory-min-ei',
    palettes: [
      {
        id: 'blush-silk',
        name: 'Bridal Silk & Rose Gold',
        bg: '#FDF8F6',
        surface: '#FFFFFF',
        text: '#47242A',
        muted: '#7E585F',
        accent: '#B36264',
        accentSecondary: '#C8927E',
        accentText: '#FFFFFF',
      },
      {
        id: 'peony-champagne',
        name: 'Soft Peony & Warm Champagne',
        bg: '#FAF1EE',
        surface: '#FFFDFC',
        text: '#442327',
        muted: '#7B5459',
        accent: '#9E4D56',
        accentSecondary: '#C59A6B',
        accentText: '#FFFFFF',
      },
      {
        id: 'dusty-mauve',
        name: 'Dusty Mauve & Pearl Ivory',
        bg: '#F8F2F4',
        surface: '#FFFFFF',
        text: '#3F2130',
        muted: '#765564',
        accent: '#8D4963',
        accentSecondary: '#C48A95',
        accentText: '#FFFFFF',
      },
    ],
  },
  'noir-deco': {
    id: 'noir-deco',
    nameEn: 'Champagne & Editorial Gold',
    nameMy: 'ရှန်ပိန်နှင့်ရွှေဂျီသြမေတြီ',
    ritualLabel: 'Gilded Silk Curtain & Sunburst Reveal',
    motifLabel: 'Stepped Champagne Frames & Floral Fan Crest',
    demoSlug: 'deco-zayar-nwe',
    palettes: [
      {
        id: 'editorial-champagne',
        name: 'Warm Champagne & Onyx Gold',
        bg: '#FAF6EF',
        surface: '#FFFFFF',
        text: '#1D1E26',
        muted: '#5E5B55',
        accent: '#A67C2E',
        accentSecondary: '#2C2F3D',
        accentText: '#FFFFFF',
      },
      {
        id: 'ivory-brass',
        name: 'Alabaster Pearl & Brushed Brass',
        bg: '#F5F2EA',
        surface: '#FFFDF8',
        text: '#1B1D24',
        muted: '#5B5952',
        accent: '#8F6B24',
        accentSecondary: '#C7A355',
        accentText: '#FFFFFF',
      },
      {
        id: 'midnight-gala',
        name: 'Evening Navy & Luminous Gold',
        bg: '#0E1528',
        surface: '#16203B',
        text: '#FCF8EE',
        muted: '#CBD2E3',
        accent: '#E3C16E',
        accentSecondary: '#F2DC9B',
        accentText: '#0E1528',
      },
    ],
  },
};

export const DESIGN_IDS: DesignId[] = [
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
  tableLookup: true,
  music: true,
  video: false,
  lunarDate: true,
};

export function formatMmk(amount: number): string {
  return `${amount.toLocaleString('en-US')} MMK`;
}

export function getEffectivePalette(
  designId: DesignId,
  paletteId: string,
  customAccentColor?: string,
  customSurfaceColors?: { bg: string; surface: string; text: string }
): DesignPalette {
  const catalog = DESIGN_CATALOG[designId] || DESIGN_CATALOG['shwe-maroon'];
  const matchedPalette = catalog.palettes.find((p) => p.id === paletteId);
  const base = matchedPalette || catalog.palettes[0];

  // If paletteId was from a retired legacy preset, fall back cleanly to the modern palette accent
  // unless the user explicitly customized surface colors as well.
  const effectiveAccent = matchedPalette
    ? customAccentColor || base.accent
    : customSurfaceColors?.bg && customAccentColor
      ? customAccentColor
      : base.accent;

  return {
    ...base,
    bg: customSurfaceColors?.bg || base.bg,
    surface: customSurfaceColors?.surface || base.surface,
    text: customSurfaceColors?.text || base.text,
    accent: effectiveAccent,
  };
}
