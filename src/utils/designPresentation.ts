import {
  AmbientEffect,
  BaseLayoutId,
  CardStyle,
  DesignPresentation,
  DesignSectionTitles,
  HeroStyle,
  MonogramMode,
  MotionLevel,
  OrnamentDensity,
  RitualIntensity,
  SectionDensity,
} from '../types/invitation';

export const HERO_STYLES: HeroStyle[] = ['centered', 'split', 'overlay', 'stacked'];
export const SECTION_DENSITIES: SectionDensity[] = ['airy', 'balanced', 'compact'];
export const CARD_STYLES: CardStyle[] = ['glass', 'solid', 'outline'];
export const ORNAMENT_DENSITIES: OrnamentDensity[] = ['none', 'subtle', 'rich'];
export const RITUAL_INTENSITIES: RitualIntensity[] = ['gentle', 'standard', 'dramatic'];
export const AMBIENT_EFFECTS: AmbientEffect[] = ['none', 'starfield', 'sunburst', 'confetti'];
export const MOTION_LEVELS: MotionLevel[] = ['still', 'soft', 'lively'];
export const MONOGRAM_MODES: MonogramMode[] = ['initials', 'single', 'age', 'mark'];

export const DEFAULT_SECTION_ORDER = [
  'thanks',
  'guest',
  'countdown',
  'story',
  'schedule',
  'gallery',
  'video',
  'details',
  'faq',
  'table',
  'gifts',
  'wishes',
  'rsvp',
];

const asEnum = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
};

/**
 * Layout defaults match the five builtin shells:
 * petals always, silk-card adds a starfield, evening adds a sunburst, split heroes only for botanical and evening.
 */
export function presentationForLayout(layout: BaseLayoutId): DesignPresentation {
  const heroStyle: HeroStyle = layout === 'botanical' || layout === 'evening' ? 'split' : 'centered';
  const ambientEffect: AmbientEffect =
    layout === 'silk-card' ? 'starfield' : layout === 'evening' ? 'sunburst' : 'none';
  return {
    heroStyle,
    sectionDensity: 'balanced',
    cardStyle: 'solid',
    ornamentDensity: 'subtle',
    ritualIntensity: 'standard',
    ambientEffect,
    motionLevel: 'soft',
    monogramMode: 'initials',
  };
}

export function normalizePresentation(
  raw: Partial<DesignPresentation> | undefined,
  layout: BaseLayoutId
): DesignPresentation {
  const base = presentationForLayout(layout);
  if (!raw) return base;
  const titles = raw.titles;
  const cleanTitles: DesignSectionTitles | undefined = titles
    ? {
        countdownEn: titles.countdownEn?.slice(0, 80),
        countdownMy: titles.countdownMy?.slice(0, 80),
        scheduleEn: titles.scheduleEn?.slice(0, 80),
        scheduleMy: titles.scheduleMy?.slice(0, 80),
      }
    : undefined;
  return {
    heroStyle: asEnum(raw.heroStyle, HERO_STYLES, base.heroStyle),
    sectionDensity: asEnum(raw.sectionDensity, SECTION_DENSITIES, base.sectionDensity),
    cardStyle: asEnum(raw.cardStyle, CARD_STYLES, base.cardStyle),
    ornamentDensity: asEnum(raw.ornamentDensity, ORNAMENT_DENSITIES, base.ornamentDensity),
    ritualIntensity: asEnum(raw.ritualIntensity, RITUAL_INTENSITIES, base.ritualIntensity),
    ambientEffect: asEnum(raw.ambientEffect, AMBIENT_EFFECTS, base.ambientEffect),
    motionLevel: asEnum(raw.motionLevel, MOTION_LEVELS, base.motionLevel),
    monogramMode: asEnum(raw.monogramMode, MONOGRAM_MODES, base.monogramMode),
    sectionOrder: Array.isArray(raw.sectionOrder)
      ? raw.sectionOrder.filter((id) => typeof id === 'string').slice(0, 16)
      : undefined,
    titles: cleanTitles,
  };
}

export function sectionOrderIndex(order: string[] | undefined, id: string): number | undefined {
  if (!order || order.length === 0) return undefined;
  const index = order.indexOf(id);
  return index === -1 ? 80 : index;
}

export function displayMonogram(letters: string, mode: MonogramMode | undefined, eventTitle: string): string {
  const source = (letters || '').trim();
  if (!mode || mode === 'initials') return source;
  if (mode === 'single') {
    const compact = source.replace(/[^A-Za-z0-9]/g, '');
    return (compact[0] || source || '•').slice(0, 2);
  }
  if (mode === 'age') {
    const digits = source.match(/\d+/)?.[0];
    return digits || source || '1';
  }
  const mark = (eventTitle || source).trim();
  return (mark[0] || '•').toUpperCase();
}

export function motionDuration(level: MotionLevel | undefined, standard: number): number {
  if (!level || level === 'soft') return standard;
  if (level === 'still') return 0;
  return Math.min(1.4, standard * 1.45);
}

export function densityPadding(density: SectionDensity | undefined, fallback: string): string {
  if (!density || density === 'balanced') return fallback;
  if (density === 'compact') return 'px-5 sm:px-8 py-7 sm:py-8';
  return 'px-6 sm:px-14 py-14 sm:py-16';
}

export function cardOpacity(style: CardStyle | undefined): number | undefined {
  // Legacy 'glass' now renders as solid stationery (no translucent blur).
  if (!style || style === 'glass' || style === 'solid') return 1;
  return 0.18;
}
