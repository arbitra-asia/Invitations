import type { BaseLayoutId, BuiltinDesignId, DesignId } from '../types/invitation';
import type { InvitationThemeConfig, ThemePalette } from '../types/theme';
import shweMaroon from './shwe-maroon';
import emeraldChampagne from './emerald-champagne';
import midnightSilver from './midnight-silver';
import ivoryRosegold from './ivory-rosegold';
import noirDeco from './noir-deco';
import baroqueGoldFrame from './baroque-gold-frame';
import porcelainToileFloral from './porcelain-toile-floral';
import appliqueLaceIvory from './applique-lace-ivory';
import glassGardenBotanical from './glass-garden-botanical';
import royalEditorialLuxury from './royal-editorial-luxury';

/** Builtin design registry — add a design by importing one config module here. */
export const DESIGN_REGISTRY: Record<BuiltinDesignId, InvitationThemeConfig> = {
  'shwe-maroon': shweMaroon,
  'emerald-champagne': emeraldChampagne,
  'midnight-silver': midnightSilver,
  'ivory-rosegold': ivoryRosegold,
  'noir-deco': noirDeco,
  'baroque-gold-frame': baroqueGoldFrame,
  'porcelain-toile-floral': porcelainToileFloral,
  'applique-lace-ivory': appliqueLaceIvory,
  'glass-garden-botanical': glassGardenBotanical,
  'royal-editorial-luxury': royalEditorialLuxury,
};

export const DESIGN_IDS: BuiltinDesignId[] = [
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
];

export function getDesign(id: DesignId | undefined | null): InvitationThemeConfig | undefined {
  if (!id) return undefined;
  return DESIGN_REGISTRY[id as BuiltinDesignId];
}

export function isBuiltinDesignId(id: DesignId | undefined | null): id is BuiltinDesignId {
  return Boolean(id && DESIGN_IDS.includes(id as BuiltinDesignId));
}

export function getBuiltinBaseLayout(id: BuiltinDesignId): BaseLayoutId {
  return DESIGN_REGISTRY[id]?.baseLayout || 'editorial';
}

/** Catalog meta shape used by studios / landing (mirrors legacy DesignMeta). */
export interface DesignCatalogMeta {
  id: DesignId;
  nameEn: string;
  nameMy: string;
  tagline: string;
  ritualLabel: string;
  motifLabel: string;
  demoSlug: string;
  isCustom?: boolean;
  tierAccess?: 'all' | 'standard' | 'premium';
  palettes: ThemePalette[];
}

export function themeConfigToCatalogMeta(config: InvitationThemeConfig): DesignCatalogMeta {
  return {
    id: config.id,
    nameEn: config.nameEn,
    nameMy: config.nameMy,
    tagline: config.tagline,
    ritualLabel: config.ritualLabel,
    motifLabel: config.motifLabel,
    demoSlug: config.demoSlug,
    tierAccess: config.tierAccess,
    palettes: config.palettes,
  };
}

export function buildBuiltinCatalog(): Record<BuiltinDesignId, DesignCatalogMeta> {
  const catalog = {} as Record<BuiltinDesignId, DesignCatalogMeta>;
  for (const id of DESIGN_IDS) {
    catalog[id] = themeConfigToCatalogMeta(DESIGN_REGISTRY[id]);
  }
  return catalog;
}
