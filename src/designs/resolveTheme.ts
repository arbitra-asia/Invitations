import type {
  BaseLayoutId,
  DesignId,
  DesignTemplate,
  GradientSpec,
  InvitationDoc,
} from '../types/invitation';
import type { InvitationThemeConfig, ResolvedTheme, ThemePalette } from '../types/theme';
import { normalizePresentation } from '../utils/designPresentation';
import { DESIGN_REGISTRY, getDesign, isBuiltinDesignId } from './registry';
import { resolveOpeningPreset } from './opening';

function buildGradientCss(g: GradientSpec): string {
  return `linear-gradient(${g.angle}deg, ${g.bgFrom} 0%, ${g.bgVia} 52%, ${g.bgTo} 100%)`;
}

function isHexDark(hex: string): boolean {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.35;
}

function templateToPalette(t: DesignTemplate): ThemePalette {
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

function templateToConfig(t: DesignTemplate): InvitationThemeConfig {
  const palette = templateToPalette(t);
  return {
    id: t.id as InvitationThemeConfig['id'],
    nameEn: t.nameEn,
    nameMy: t.nameMy || t.nameEn,
    tagline: t.tagline || 'Custom editorial invitation edition',
    ritualLabel: t.ritualLabel || 'Silk Veil Editorial Reveal',
    motifLabel: t.motifLabel || 'Bespoke Gradient & Vector Ornamentation',
    demoSlug: 'shwe-aung-may',
    tierAccess: t.tierAccess,
    baseLayout: t.baseLayout,
    opening: resolveOpeningPreset(undefined, t.ritualStyle),
    motion: t.presentation?.motionLevel || 'soft',
    palettes: [palette],
    ornaments: {
      patternId: t.kanotePatternId,
      density: t.presentation?.ornamentDensity || 'subtle',
    },
    presentation: normalizePresentation(t.presentation, t.baseLayout),
    layoutDensity: 'legacy',
    cardLayers: [],
  };
}

function applyCoupleOverrides(
  base: ThemePalette,
  options: {
    customAccentColor?: string;
    customSurfaceColors?: { bg: string; surface: string; text: string };
    matchedPalette: boolean;
  }
): ThemePalette {
  const { customAccentColor, customSurfaceColors, matchedPalette } = options;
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
  const hasCustomSurface = Boolean(
    customSurfaceColors?.surface || customSurfaceColors?.bg || customSurfaceColors?.text
  );
  const effectiveMuted = hasCustomSurface
    ? isHexDark(effectiveSurface)
      ? '#C8C2BA'
      : '#5C554F'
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

export interface ResolveThemeInput {
  designId: DesignId;
  paletteId?: string;
  customAccentColor?: string;
  customSurfaceColors?: { bg: string; surface: string; text: string };
  displayFont?: ThemePalette['displayFont'];
  customTemplates?: DesignTemplate[];
  invitation?: Pick<
    InvitationDoc,
    'designId' | 'paletteId' | 'customAccentColor' | 'customSurfaceColors' | 'displayFont'
  >;
}

/**
 * Merge catalog config + couple overrides + optional Firestore DesignTemplate.
 * Builtin designs come from `src/designs/*`; custom templates bridge into the same shape.
 */
export function resolveTheme(input: ResolveThemeInput): ResolvedTheme {
  const designId = input.invitation?.designId || input.designId;
  const paletteId = input.invitation?.paletteId || input.paletteId || '';
  const customAccentColor = input.invitation?.customAccentColor ?? input.customAccentColor;
  const customSurfaceColors = input.invitation?.customSurfaceColors ?? input.customSurfaceColors;
  const displayFont = input.invitation?.displayFont || input.displayFont;
  const customTemplates = input.customTemplates || [];

  const custom = customTemplates.find((t) => t.id === designId);
  let config: InvitationThemeConfig;
  let layout: BaseLayoutId;

  if (isBuiltinDesignId(designId)) {
    config = DESIGN_REGISTRY[designId];
    layout = config.baseLayout;
  } else if (custom) {
    config = templateToConfig(custom);
    layout = custom.baseLayout || 'editorial';
  } else {
    config = DESIGN_REGISTRY['shwe-maroon'];
    layout = config.baseLayout;
  }

  const matchedPalette = config.palettes.find((p) => p.id === paletteId);
  const base = matchedPalette || config.palettes[0];
  let palette = applyCoupleOverrides(base, {
    customAccentColor,
    customSurfaceColors,
    matchedPalette: Boolean(matchedPalette),
  });

  if (displayFont) {
    palette = { ...palette, displayFont };
  }

  // Palette ritualStyle drives gate vs flap (prior OpeningRitual behavior).
  // Design-level opening is the default when ritualStyle is non-gate.
  const opening =
    palette.ritualStyle === 'split-curtain'
      ? resolveOpeningPreset(undefined, palette.ritualStyle)
      : resolveOpeningPreset(config.opening, palette.ritualStyle);

  return {
    config: getDesign(designId) || config,
    palette,
    layout,
    opening,
    motion: config.motion,
  };
}
