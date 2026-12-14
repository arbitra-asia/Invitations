import React from 'react';
import { DisplayFontId, HeroStyle, InvitationDoc } from '../../types/invitation';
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
  const paper = invitation.customSurfaceColors?.bg || base.bg;
  const ink = invitation.customSurfaceColors?.text || base.text;
  const font = invitation.displayFont || base.displayFont;
  const hero = invitation.heroStyle || 'overlay';

  const setAccent = (value: string) => onChange({ ...invitation, customAccentColor: value });
  const setPaper = (value: string) => {
    const dark = isHexDark(value);
    onChange(
      withSurface(invitation, {
        bg: value,
        surface: dark ? '#2A2624' : '#FFFBF7',
        text: invitation.customSurfaceColors?.text || (dark ? '#F7F4EF' : base.text),
      })
    );
  };
  const setInk = (value: string) => onChange(withSurface(invitation, { text: value }));
  const setFont = (value: DisplayFontId) => {
    ensureThemeFonts([value]);
    onChange({ ...invitation, displayFont: value });
  };

  return (
    <div className="space-y-6">
      {part !== 'type' && (
        <>
          <Swatches label="Accent" colors={ACCENTS} value={accent} onChange={setAccent} />
          <Swatches label="Paper" colors={PAPERS} value={paper} onChange={setPaper} />
          <Swatches label="Ink" colors={INKS} value={ink} onChange={setInk} />
        </>
      )}
      {part !== 'colors' && (
        <>
          <div>
            <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Type</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {FONTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFont(item.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm cursor-pointer transition-transform duration-200 active:scale-95 ${getDisplayFontClass(item.id)} ${
                    font === item.id ? 'scale-[1.04] bg-[#0F2B5B] text-white' : 'bg-black/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Arrangement</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {HEROES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange({ ...invitation, heroStyle: item.id })}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm cursor-pointer transition-transform duration-200 active:scale-95 ${
                    hero === item.id ? 'scale-[1.04] bg-[#0F2B5B] text-white' : 'bg-black/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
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
      <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">{label}</p>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex gap-2 overflow-x-auto">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              onClick={() => onChange(color)}
              className="h-9 w-9 shrink-0 rounded-full cursor-pointer transition-transform duration-200"
              style={{
                background: color,
                transform: value.toLowerCase() === color.toLowerCase() ? 'scale(1.08)' : undefined,
                boxShadow: value.toLowerCase() === color.toLowerCase() ? '0 0 0 2px white, 0 0 0 4px #8C54A3' : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
              }}
            />
          ))}
        </div>
        <label className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-black/10 cursor-pointer">
          <span className="sr-only">Custom {label}</span>
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#7A2E3A'}
            onChange={(event) => onChange(event.target.value)}
            className="absolute -inset-2 h-14 w-14 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
      </div>
    </div>
  );
}
