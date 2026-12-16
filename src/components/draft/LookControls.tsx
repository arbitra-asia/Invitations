import React from 'react';
import { DisplayFontId, HeroStyle, InvitationDoc } from '../../types/invitation';
import { isWcagAaText } from '../../utils/contrast';
import { DESIGN_CATALOG, DESIGN_IDS, getDisplayFontClass, isHexDark } from '../../utils/plans';
import { ensureThemeFonts } from '../../utils/themeFonts';

const ACCENTS = ['#7A2E3A', '#1F6B4A', '#1E3A5F', '#8C54A3', '#C45C26', '#111111'];
const PAPERS = ['#FBF4EC', '#F3F6F1', '#F4F7FB', '#FFFBF7', '#F8F1F4', '#1C1A22'];
const INKS = ['#2A1A16', '#1C241C', '#1A2740', '#F7F4EF'];

const FONTS: Array<{ id: DisplayFontId; label: string }> = [
  { id: 'playfair', label: 'Playfair' },
  { id: 'cormorant', label: 'Cormorant' },
  { id: 'plus-jakarta', label: 'Jakarta' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'manrope', label: 'Manrope' },
];

const HEROES: Array<{ id: HeroStyle; label: string }> = [
  { id: 'overlay', label: 'Stacked' },
  { id: 'centered', label: 'Names first' },
  { id: 'split', label: 'Side by side' },
];

function basePalette(invitation: InvitationDoc) {
  const id = DESIGN_IDS.includes(invitation.designId as (typeof DESIGN_IDS)[number])
    ? (invitation.designId as (typeof DESIGN_IDS)[number])
    : 'shwe-maroon';
  return DESIGN_CATALOG[id].palettes[0];
}

function withSurface(
  invitation: InvitationDoc,
  patch: Partial<NonNullable<InvitationDoc['customSurfaceColors']>>
): InvitationDoc {
  const base = basePalette(invitation);
  const current = invitation.customSurfaceColors;
  return {
    ...invitation,
    customSurfaceColors: {
      bg: current?.bg || base.bg,
      surface: current?.surface || base.surface,
      text: current?.text || base.text,
      ...patch,
    },
  };
}

export function LookControls({
  invitation,
  onChange,
  part = 'all',
}: {
  invitation: InvitationDoc;
  onChange: (next: InvitationDoc) => void;
  part?: 'all' | 'colors' | 'type';
}) {
  const base = basePalette(invitation);
  const accent = invitation.customAccentColor || base.accent;
  const paper = invitation.customSurfaceColors?.surface || invitation.customSurfaceColors?.bg || base.surface;
  const ink = invitation.customSurfaceColors?.text || base.text;
  const font = invitation.displayFont || base.displayFont;
  const hero = invitation.heroStyle || 'overlay';

  const accentOk = isWcagAaText(accent, paper);
  const setAccent = (value: string) => onChange({ ...invitation, customAccentColor: value });
  const setPaper = (value: string) => {
    const dark = isHexDark(value);
    const currentInk = invitation.customSurfaceColors?.text;
    const currentInkIsDark = currentInk ? isHexDark(currentInk) : !isHexDark(base.text);
    const nextText = dark
      ? (currentInk && !currentInkIsDark ? currentInk : '#F7F4EF')
      : (currentInk && currentInkIsDark ? currentInk : '#2A1A16');
    onChange(
      withSurface(invitation, {
        bg: value,
        surface: value,
        text: nextText,
      })
    );
  };
  const setInk = (value: string) => onChange(withSurface(invitation, { text: value }));
  const setFont = (value: DisplayFontId) => {
    ensureThemeFonts([value]);
    onChange({ ...invitation, displayFont: value });
  };

  return (
    <div className="space-y-5">
      {part !== 'type' && (
        <>
          <Swatches label="Accent" colors={ACCENTS} value={accent} onChange={setAccent} />
          {!accentOk && (
            <p className="text-xs text-amber-800" role="status" aria-live="polite">
              That accent is hard to read on this paper. Pick a stronger color for small text (needs 4.5:1 contrast).
            </p>
          )}
          <Swatches label="Paper" colors={PAPERS} value={paper} onChange={setPaper} />
          <Swatches label="Ink" colors={INKS} value={ink} onChange={setInk} />
        </>
      )}
      {part !== 'colors' && (
        <>
          <div>
            <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Typeface</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {FONTS.map((item) => {
                const active = font === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFont(item.id)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium cursor-pointer transition-all duration-150 active:scale-[0.98] ${getDisplayFontClass(item.id)} ${
                      active
                        ? 'bg-[#1C1826] text-white shadow-sm ring-2 ring-[#8C54A3]/35'
                        : 'border border-black/10 bg-white text-[#1C1826] hover:border-[#8C54A3]/45'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Arrangement</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {HEROES.map((item) => {
                const active = hero === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChange({ ...invitation, heroStyle: item.id })}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium cursor-pointer transition-all duration-150 active:scale-[0.98] ${
                      active
                        ? 'bg-[#1C1826] text-white shadow-sm ring-2 ring-[#8C54A3]/35'
                        : 'border border-black/10 bg-white text-[#1C1826] hover:border-[#8C54A3]/45'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Swatches({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">{label}</p>
        <span className="font-mono-tabular text-[11px] uppercase text-[rgb(var(--muted))]">{value}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex items-center gap-2.5 overflow-x-auto px-2 py-2 -mx-2">
          {colors.map((color) => {
            const active = value.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                title={color}
                aria-label={`${label} ${color}`}
                aria-pressed={active}
                onClick={() => onChange(color)}
                className="h-9 w-9 shrink-0 rounded-full cursor-pointer transition-transform duration-150 focus-visible:outline-none"
                style={{
                  background: color,
                  transform: active ? 'scale(1.08)' : undefined,
                  boxShadow: active
                    ? '0 0 0 2px #FAF8FC, 0 0 0 4px #8C54A3'
                    : 'inset 0 0 0 1px rgba(28,24,38,0.2)',
                }}
              />
            );
          })}
        </div>
        <label
          title={`Custom ${label.toLowerCase()}`}
          className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-black/20 bg-white cursor-pointer hover:border-[#8C54A3]"
        >
          <span className="sr-only">Custom {label}</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-semibold text-[#1C1826]/70"
            style={{
              background: /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#FAF8FC',
              color: isHexDark(value) ? '#FFFFFF' : '#1C1826',
            }}
          >
            +
          </span>
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#8C54A3'}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </div>
  );
}
