import type {
  BaseLayoutId,
  BodyFontId,
  BorderRadiusId,
  BorderStyleId,
  BuiltinDesignId,
  DesignPresentation,
  DisplayFontId,
  GradientSpec,
  KanoteBorderMode,
  MotionLevel,
  RitualStyleId,
  SanitizedSvgData,
  ShadowPresetId,
} from './invitation';

/** CSS 3D opening geometry. Step 1 maps legacy ritualStyle → these presets. */
export type OpeningPresetId = 'envelope' | 'gate' | 'door' | 'veil' | 'ribbon' | 'scroll';

export type LayoutDensityId = 'legacy' | 'compact';

export type CardLayerRole =
  | 'paper'
  | 'foil-frame'
  | 'lace'
  | 'floral'
  | 'ornament'
  | 'seal'
  | 'ribbon';

/** Card-surface ornament layer. Florals/frames live under `public/designs/<id>/`. */
export interface CardLayer {
  id: string;
  role: CardLayerRole;
  src?: string;
  opacity?: number;
  parallaxDepth?: number;
  anchor?: 'full' | 'corners' | 'top' | 'bottom' | 'center';
  /** Corner placement for floral / lace sprays (overrides coarse anchor). */
  corner?: 'tl' | 'tr' | 'bl' | 'br';
  /** Max width as % of the card box (default 42 for sprays; frames ignore). */
  maxWidthPct?: number;
}

export interface ThemeOrnaments {
  patternId: string;
  density: 'none' | 'subtle' | 'rich';
  assets?: string[];
}

export interface LightingTokens {
  contactShadow?: string;
  ambientShadow?: string;
  foilSpecular?: string;
  paperNoiseSrc?: string;
}

export interface CalendarChromeTokens {
  surface?: string;
  accentDay?: string;
  border?: string;
  captionFont?: DisplayFontId;
}

export interface AtmosphereLayer {
  id: string;
  kind: 'gradient' | 'image' | 'particles';
  src?: string;
  opacity?: number;
}

export interface PlacementHint {
  id: string;
  kind: 'text' | 'floral' | 'photo' | 'calendar' | 'ornament' | 'monogram';
  xPct: number;
  yPct: number;
  wPct?: number;
  hPct?: number;
  zIndex?: number;
  themeSlotId?: string;
}

/**
 * Couple-facing / catalog palette row. Kept compatible with legacy DesignPalette
 * (includes ritualStyle for OpeningRitual + admin builder backward compat).
 */
export interface ThemePalette {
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
  presentation?: DesignPresentation;
}

/**
 * One file per design exports this. Shared shells read the resolved theme only.
 * Step 1 focuses on registry + catalog migration; cardLayers / calendar stubs are optional.
 */
export interface InvitationThemeConfig {
  id: BuiltinDesignId;
  nameEn: string;
  nameMy: string;
  tagline: string;
  ritualLabel: string;
  motifLabel: string;
  demoSlug: string;
  tierAccess?: 'all' | 'standard' | 'premium';
  baseLayout: BaseLayoutId;
  /** Default opening for the design (palette ritualStyle may still vary). */
  opening: OpeningPresetId;
  motion: MotionLevel;
  palettes: ThemePalette[];
  cardLayers?: CardLayer[];
  ornaments?: ThemeOrnaments;
  lighting?: LightingTokens;
  calendar?: CalendarChromeTokens;
  layoutDensity?: LayoutDensityId;
  pageAtmosphere?: AtmosphereLayer[];
  presentation?: DesignPresentation;
  defaultPlacements?: PlacementHint[];
}

export interface ResolvedTheme {
  config: InvitationThemeConfig;
  palette: ThemePalette;
  layout: BaseLayoutId;
  opening: OpeningPresetId;
  motion: MotionLevel;
}
