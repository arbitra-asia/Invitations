import { SanitizedSvgData, SanitizedSvgElement } from '../types/invitation';

export interface SvgPathPrimitive {
  d: string;
  role: 'fill-primary' | 'fill-secondary' | 'stroke-primary' | 'stroke-secondary';
  opacity?: number;
  strokeWidth?: number;
}

export interface KanotePatternSpec {
  id: string;
  name: string;
  origin: 'Myanmar Heritage' | 'Global Botanical' | 'Editorial Minimal';
  cornerViewBox: string;
  cornerPaths: SvgPathPrimitive[];
  crestViewBox: string;
  crestPaths: SvgPathPrimitive[];
}

/**
 * Returns sculpted SVG paths using tapered Swe-Nge-Kyin curves, S-curve/C-curve Kanote
 * floral arabesques, and international luxury botanical/editorial border motifs.
 */
export const KANOTE_PATTERN_LIBRARY: Record<string, KanotePatternSpec> = {
  'kanote-lotus-scroll': {
    id: 'kanote-lotus-scroll',
    name: 'Myanmar Padonma Kanote Scroll',
    origin: 'Myanmar Heritage',
    cornerViewBox: '0 0 160 160',
    cornerPaths: [
      // Outer sculpted tapered L-scroll (Swe-Nge-Kyin flame curve)
      {
        d: 'M12 146 C10 96, 16 54, 42 28 C66 8, 102 8, 146 12 C110 17, 74 20, 50 40 C26 62, 20 98, 12 146 Z',
        role: 'fill-primary',
        opacity: 0.78,
      },
      // Inner C-curve floral tendril
      {
        d: 'M24 120 C24 84, 38 56, 60 38 C76 26, 98 24, 122 24 C98 30, 78 34, 62 48 C44 64, 34 88, 24 120 Z',
        role: 'fill-secondary',
        opacity: 0.55,
      },
      // Curled Myo-Gyo flame leaf sprouting outward
      {
        d: 'M46 44 C32 38, 22 24, 28 14 C34 4, 50 10, 48 24 C47 31, 40 31, 39 25 C38 20, 44 19, 43 24',
        role: 'stroke-primary',
        strokeWidth: 1.5,
        opacity: 0.85,
      },
      // Tapered Padonma lotus petal cluster at corner vertex
      {
        d: 'M14 14 C24 14, 34 20, 38 30 C28 32, 18 24, 14 14 Z',
        role: 'fill-primary',
        opacity: 0.9,
      },
      {
        d: 'M14 14 C14 26, 20 36, 30 40 C32 30, 24 20, 14 14 Z',
        role: 'fill-secondary',
        opacity: 0.7,
      },
      // Fine rhythmic inner vine line
      {
        d: 'M18 134 C20 88, 30 58, 52 38 C72 22, 100 18, 136 16',
        role: 'stroke-secondary',
        strokeWidth: 1.0,
        opacity: 0.55,
      },
      // Secondary spiral curl on horizontal edge
      {
        d: 'M78 26 C88 18, 102 20, 104 29 C105 36, 96 40, 91 34 C88 30, 93 26, 96 29',
        role: 'stroke-primary',
        strokeWidth: 1.3,
        opacity: 0.72,
      },
      // Secondary spiral curl on vertical edge
      {
        d: 'M26 78 C18 88, 20 102, 29 104 C36 105, 40 96, 34 91 C30 88, 26 93, 29 96',
        role: 'stroke-primary',
        strokeWidth: 1.3,
        opacity: 0.72,
      },
    ],
    crestViewBox: '0 0 440 72',
    crestPaths: [
      // Central Padonma lotus blossom silhouette
      {
        d: 'M220 8 C227 19, 236 24, 229 36 C241 31, 248 41, 235 48 C225 53, 220 58, 220 58 C220 58, 215 53, 205 48 C192 41, 199 31, 211 36 C204 24, 213 19, 220 8 Z',
        role: 'fill-primary',
        opacity: 0.25,
      },
      {
        d: 'M220 8 C227 19, 236 24, 229 36 C241 31, 248 41, 235 48 C225 53, 220 58, 220 58 C220 58, 215 53, 205 48 C192 41, 199 31, 211 36 C204 24, 213 19, 220 8 Z',
        role: 'stroke-primary',
        strokeWidth: 1.4,
        opacity: 0.9,
      },
      // Left sweeping tapered Kanote arabesque
      {
        d: 'M200 40 C172 22, 134 22, 108 38 C90 49, 68 46, 58 34 C50 24, 62 16, 70 24 C76 30, 64 40, 48 34 C30 28, 16 34, 8 42',
        role: 'stroke-primary',
        strokeWidth: 1.5,
        opacity: 0.85,
      },
      // Right mirrored sweeping Kanote arabesque
      {
        d: 'M240 40 C268 22, 306 22, 332 38 C350 49, 372 46, 382 34 C390 24, 378 16, 370 24 C364 30, 376 40, 392 34 C410 28, 424 34, 432 42',
        role: 'stroke-primary',
        strokeWidth: 1.5,
        opacity: 0.85,
      },
      // Tapered secondary S-curve leaves
      {
        d: 'M180 34 C162 46, 140 46, 126 36 C142 39, 162 38, 180 34 Z',
        role: 'fill-secondary',
        opacity: 0.55,
      },
      {
        d: 'M260 34 C278 46, 300 46, 314 36 C298 39, 278 38, 260 34 Z',
        role: 'fill-secondary',
        opacity: 0.55,
      },
    ],
  },

  'kanote-padauk-garland': {
    id: 'kanote-padauk-garland',
    name: 'Myanmar Padauk & Vine Filigree',
    origin: 'Myanmar Heritage',
    cornerViewBox: '0 0 160 160',
    cornerPaths: [
      {
        d: 'M12 140 C14 82, 42 40, 140 12',
        role: 'stroke-primary',
        strokeWidth: 1.4,
        opacity: 0.75,
      },
      {
        d: 'M20 128 C26 78, 52 46, 128 20',
        role: 'stroke-secondary',
        strokeWidth: 0.9,
        opacity: 0.5,
      },
      // 5-petal Padauk blossom cluster at corner
      {
        d: 'M32 22 C36 12, 46 14, 42 24 C52 24, 52 34, 42 32 C46 42, 36 46, 32 36 C24 44, 16 38, 24 30 C14 28, 16 18, 26 22 Z',
        role: 'fill-secondary',
        opacity: 0.45,
      },
      {
        d: 'M32 22 C36 12, 46 14, 42 24 C52 24, 52 34, 42 32 C46 42, 36 46, 32 36 C24 44, 16 38, 24 30 C14 28, 16 18, 26 22 Z',
        role: 'stroke-primary',
        strokeWidth: 1.1,
        opacity: 0.8,
      },
      // Tapered Padauk leaves
      {
        d: 'M62 28 C72 16, 90 16, 98 22 C84 26, 72 28, 62 28 Z',
        role: 'fill-primary',
        opacity: 0.55,
      },
      {
        d: 'M28 62 C16 72, 16 90, 22 98 C26 84, 28 72, 28 62 Z',
        role: 'fill-primary',
        opacity: 0.55,
      },
    ],
    crestViewBox: '0 0 440 60',
    crestPaths: [
      {
        d: 'M18 32 C94 12, 152 44, 220 30 C288 44, 346 12, 422 32',
        role: 'stroke-primary',
        strokeWidth: 1.3,
        opacity: 0.78,
      },
      {
        d: 'M220 18 C226 24, 226 36, 220 42 C214 36, 214 24, 220 18 Z',
        role: 'fill-secondary',
        opacity: 0.7,
      },
      {
        d: 'M188 30 C198 20, 212 22, 214 30 C204 34, 194 34, 188 30 Z',
        role: 'fill-primary',
        opacity: 0.5,
      },
      {
        d: 'M252 30 C242 20, 228 22, 226 30 C236 34, 246 34, 252 30 Z',
        role: 'fill-primary',
        opacity: 0.5,
      },
    ],
  },

  'botanical-orchid-vine': {
    id: 'botanical-orchid-vine',
    name: 'Botanical Eucalyptus & Orchid Sprig',
    origin: 'Global Botanical',
    cornerViewBox: '0 0 160 160',
    cornerPaths: [
      {
        d: 'M16 144 C18 90, 36 44, 144 16',
        role: 'stroke-primary',
        strokeWidth: 1.2,
        opacity: 0.65,
      },
      {
        d: 'M32 76 C22 64, 24 46, 36 42 C42 54, 40 68, 32 76 Z',
        role: 'fill-primary',
        opacity: 0.35,
      },
      {
        d: 'M76 32 C64 22, 46 24, 42 36 C54 42, 68 40, 76 32 Z',
        role: 'fill-primary',
        opacity: 0.35,
      },
      {
        d: 'M52 52 C42 34, 52 20, 64 22 C66 36, 60 46, 52 52 Z',
        role: 'fill-secondary',
        opacity: 0.45,
      },
      {
        d: 'M102 22 C110 14, 124 14, 130 20 C120 25, 110 26, 102 22 Z',
        role: 'fill-primary',
        opacity: 0.3,
      },
    ],
    crestViewBox: '0 0 440 56',
    crestPaths: [
      {
        d: 'M40 28 L194 28 M246 28 L400 28',
        role: 'stroke-primary',
        strokeWidth: 1,
        opacity: 0.4,
      },
      {
        d: 'M220 12 C228 20, 228 36, 220 44 C212 36, 212 20, 220 12 Z',
        role: 'fill-primary',
        opacity: 0.3,
      },
      {
        d: 'M200 28 C208 20, 218 22, 220 28 C212 32, 204 32, 200 28 Z',
        role: 'fill-secondary',
        opacity: 0.55,
      },
      {
        d: 'M240 28 C232 20, 222 22, 220 28 C228 32, 236 32, 240 28 Z',
        role: 'fill-secondary',
        opacity: 0.55,
      },
    ],
  },

  'rose-petal-scroll': {
    id: 'rose-petal-scroll',
    name: 'Atelier Garden Rose Flourish',
    origin: 'Global Botanical',
    cornerViewBox: '0 0 160 160',
    cornerPaths: [
      {
        d: 'M14 136 C16 74, 48 34, 136 14',
        role: 'stroke-primary',
        strokeWidth: 1.2,
        opacity: 0.65,
      },
      {
        d: 'M34 34 C24 26, 26 14, 38 14 C48 14, 52 26, 42 36 C38 40, 30 38, 34 34 Z',
        role: 'fill-secondary',
        opacity: 0.4,
      },
      {
        d: 'M34 34 C24 26, 26 14, 38 14 C48 14, 52 26, 42 36',
        role: 'stroke-primary',
        strokeWidth: 1.1,
        opacity: 0.75,
      },
      {
        d: 'M58 26 C68 18, 80 18, 86 24 C74 28, 64 28, 58 26 Z',
        role: 'fill-primary',
        opacity: 0.4,
      },
      {
        d: 'M26 58 C18 68, 18 80, 24 86 C28 74, 28 64, 26 58 Z',
        role: 'fill-primary',
        opacity: 0.4,
      },
    ],
    crestViewBox: '0 0 440 56',
    crestPaths: [
      {
        d: 'M36 28 C110 18, 160 36, 200 28 M240 28 C280 36, 330 18, 404 28',
        role: 'stroke-primary',
        strokeWidth: 1.1,
        opacity: 0.55,
      },
      {
        d: 'M220 16 C228 16, 234 22, 230 30 C226 36, 214 36, 210 30 C206 22, 212 16, 220 16 Z',
        role: 'fill-secondary',
        opacity: 0.42,
      },
      {
        d: 'M220 21 C224 21, 226 25, 223 28 C220 31, 216 28, 218 24',
        role: 'stroke-primary',
        strokeWidth: 1.1,
        opacity: 0.8,
      },
    ],
  },

  'celestial-horizon': {
    id: 'celestial-horizon',
    name: 'Celestial Hairline & Compass',
    origin: 'Editorial Minimal',
    cornerViewBox: '0 0 140 140',
    cornerPaths: [
      { d: 'M14 116 L14 14 L116 14', role: 'stroke-primary', strokeWidth: 1.1, opacity: 0.45 },
      { d: 'M22 84 L22 22 L84 22', role: 'stroke-secondary', strokeWidth: 0.8, opacity: 0.35 },
      {
        d: 'M22 14 L24 20 L30 22 L24 24 L22 30 L20 24 L14 22 L20 20 Z',
        role: 'fill-primary',
        opacity: 0.65,
      },
    ],
    crestViewBox: '0 0 440 48',
    crestPaths: [
      { d: 'M32 24 L196 24 M244 24 L408 24', role: 'stroke-primary', strokeWidth: 0.9, opacity: 0.38 },
      {
        d: 'M220 10 L223 21 L234 24 L223 27 L220 38 L217 27 L206 24 L217 21 Z',
        role: 'fill-primary',
        opacity: 0.65,
      },
    ],
  },

  'editorial-arch-corner': {
    id: 'editorial-arch-corner',
    name: 'Architectural Gallery Miter',
    origin: 'Editorial Minimal',
    cornerViewBox: '0 0 140 140',
    cornerPaths: [
      { d: 'M12 112 L12 24 L24 12 L112 12', role: 'stroke-primary', strokeWidth: 1.2, opacity: 0.55 },
      { d: 'M20 88 L20 28 L28 20 L88 20', role: 'stroke-secondary', strokeWidth: 0.9, opacity: 0.35 },
      { d: 'M12 12 L24 24', role: 'stroke-primary', strokeWidth: 1, opacity: 0.45 },
    ],
    crestViewBox: '0 0 440 48',
    crestPaths: [
      { d: 'M24 24 L192 24 M248 24 L416 24', role: 'stroke-primary', strokeWidth: 1, opacity: 0.35 },
      { d: 'M220 14 L230 24 L220 34 L210 24 Z', role: 'stroke-primary', strokeWidth: 1.2, opacity: 0.7 },
    ],
  },
};

export function getKanotePatternPaths(patternId: string): KanotePatternSpec {
  return KANOTE_PATTERN_LIBRARY[patternId] || KANOTE_PATTERN_LIBRARY['kanote-lotus-scroll'];
}

export const KANOTE_PATTERN_OPTIONS = Object.values(KANOTE_PATTERN_LIBRARY);

const ALLOWED_TAGS = new Set<SanitizedSvgElement['tag']>([
  'path',
  'circle',
  'ellipse',
  'rect',
  'polygon',
  'polyline',
  'line',
]);

const ALLOWED_ATTRS = new Set([
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'width',
  'height',
  'points',
  'x1',
  'y1',
  'x2',
  'y2',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'opacity',
  'transform',
]);

/**
 * Safely parses uploaded or pasted SVG markup using DOMParser (`image/svg+xml`) and strips
 * scripts, event handlers, foreignObject, external URLs, and unsafe attributes.
 * Returns structured primitive elements ready for native React SVG rendering.
 */
export function sanitizeCustomSvg(rawSvg: string): {
  ok: boolean;
  data?: SanitizedSvgData;
  error?: string;
} {
  const trimmed = rawSvg.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please paste SVG markup or upload a .svg file.' };
  }
  if (trimmed.length > 64000) {
    return { ok: false, error: 'SVG file is too large (maximum 64 KB raw input).' };
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      return { ok: false, error: 'Invalid SVG XML syntax.' };
    }

    const svgEl = doc.querySelector('svg');
    if (!svgEl) {
      return { ok: false, error: 'No <svg> root element found.' };
    }

    const rawViewBox = svgEl.getAttribute('viewBox') || '';
    const viewBoxParts = rawViewBox.trim().split(/[\s,]+/).map(Number);
    const validViewBox =
      viewBoxParts.length === 4 && viewBoxParts.every((n) => Number.isFinite(n))
        ? viewBoxParts.join(' ')
        : '0 0 160 160';

    const elements: SanitizedSvgElement[] = [];

    const walk = (node: Element) => {
      if (elements.length >= 80) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'script' || tag === 'foreignobject' || tag === 'iframe' || tag === 'image') {
        return;
      }

      if (ALLOWED_TAGS.has(tag as SanitizedSvgElement['tag'])) {
        const attrs: Record<string, string> = {};
        for (const attr of Array.from(node.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) continue;
          const val = attr.value.trim();
          if (/javascript:|data:|url\(/i.test(val)) continue;
          if (val.length <= 4000) {
            attrs[name] = val;
          }
        }
        elements.push({
          tag: tag as SanitizedSvgElement['tag'],
          attrs,
        });
      }

      for (const child of Array.from(node.children)) {
        walk(child);
      }
    };

    walk(svgEl);

    if (elements.length === 0) {
      return {
        ok: false,
        error: 'SVG contains no supported vector geometry (<path>, <circle>, <rect>, <polygon>, <line>).',
      };
    }

    return {
      ok: true,
      data: {
        viewBox: validViewBox,
        elements,
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse SVG markup.' };
  }
}
