export {
  DESIGN_REGISTRY,
  DESIGN_IDS,
  getDesign,
  isBuiltinDesignId,
  getBuiltinBaseLayout,
  themeConfigToCatalogMeta,
  buildBuiltinCatalog,
} from './registry';
export type { DesignCatalogMeta } from './registry';
export { openingFromRitualStyle, isGateOpening, resolveOpeningPreset } from './opening';
export { resolveTheme } from './resolveTheme';
export type { ResolveThemeInput } from './resolveTheme';
