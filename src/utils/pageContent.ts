/** What a guest sees versus what the host sees while editing. */
export type FieldSurface = 'preview' | 'live';

export function hasText(value: string | undefined | null): boolean {
  return Boolean(value && value.trim());
}

/**
 * A filled field is shown everywhere.
 * A blank field stays visible only in the editor preview, as a quiet placeholder.
 */
export function visibleText(
  value: string | undefined | null,
  placeholder: string,
  surface: FieldSurface
): string | null {
  if (hasText(value)) return value!.trim();
  return surface === 'preview' ? placeholder : null;
}

/** A switched-off section stays off. An empty section stays on only in the preview. */
export function sectionVisible(enabled: boolean, filled: boolean, surface: FieldSurface): boolean {
  if (!enabled) return false;
  return surface === 'preview' || filled;
}

export type GalleryPresentation = 'photos' | 'stock' | 'placeholder' | 'hidden';

/**
 * Uploaded photos always show.
 * Stock frames and the empty-gallery note are for the editor preview and catalogue demos.
 * A published page with no uploads omits the gallery.
 */
export function galleryPresentation(options: {
  enabled: boolean;
  photoCount: number;
  weddingStock: boolean;
  demo: boolean;
  surface: FieldSurface;
}): GalleryPresentation {
  if (!options.enabled) return 'hidden';
  if (options.photoCount > 0) return 'photos';
  if (options.weddingStock && (options.demo || options.surface === 'preview')) return 'stock';
  if (options.surface === 'preview') return 'placeholder';
  return 'hidden';
}

/** Catalogue demos and the editor preview may use edition photos. A published page uses only uploads. */
export function allowEditionPhotos(surface: FieldSurface, demo: boolean): boolean {
  return surface === 'preview' || demo;
}

const STOCK_GIFT_NOTES = new Set([
  'Your presence is the gift that matters most.',
  'လူကြီးမင်းတို့ ကြွရောက်ခြင်းသည်ပင် အမွန်မြတ်ဆုံး လက်ဆောင်ဖြစ်ပါသည်။',
]);

/** The draft starts with this sentence. It is a sample until the host rewrites it. */
export function isStockGiftNote(value: string | undefined | null): boolean {
  return STOCK_GIFT_NOTES.has((value || '').trim());
}
