import React from 'react';
import type { CardPlacement, InvitationDoc, Language } from '../../types/invitation';
import { DesignPalette, getDisplayFontClass, hexToRgba } from '../../utils/plans';
import { resolveEventCopy } from '../../utils/eventCopy';
import { hasText, visibleText } from '../../utils/pageContent';
import { MonogramCrest } from '../invitations/Ornaments';
import { PlacementItem } from './PlacementItem';

export interface CardPlacementOverlayProps {
  placements: CardPlacement[];
  invitation: InvitationDoc;
  palette: DesignPalette;
  language: Language;
  /** Studio drag mode */
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, xPct: number, yPct: number) => void;
}

function FloralSpray({ palette, slot }: { palette: DesignPalette; slot?: string }) {
  const secondary = palette.accentSecondary || palette.accent;
  const flip = slot?.includes('br') || slot?.includes('right');
  return (
    <div
      className="h-full w-full"
      style={{
        transform: flip ? 'scaleX(-1) rotate(8deg)' : 'rotate(-6deg)',
        background: `
          radial-gradient(ellipse at 30% 40%, ${hexToRgba(palette.accent, 0.35)} 0%, transparent 55%),
          radial-gradient(ellipse at 70% 55%, ${hexToRgba(secondary, 0.4)} 0%, transparent 50%),
          radial-gradient(circle at 45% 70%, ${hexToRgba(palette.accent, 0.22)} 0%, transparent 45%)
        `,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 100" className="h-full w-full opacity-80" aria-hidden="true">
        <path
          d="M18 78 C28 52, 48 44, 62 28 C70 40, 78 48, 92 42 C80 58, 68 70, 52 78 C40 84, 28 86, 18 78 Z"
          fill={hexToRgba(secondary, 0.55)}
        />
        <path
          d="M34 22 C42 14, 58 16, 66 28 C54 30, 44 34, 34 22 Z"
          fill={hexToRgba(palette.accent, 0.45)}
        />
        <circle cx="52" cy="48" r="7" fill={hexToRgba(palette.accent, 0.5)} />
        <circle cx="72" cy="36" r="4.5" fill={hexToRgba(secondary, 0.65)} />
      </svg>
    </div>
  );
}

function CalendarChip({ palette, label }: { palette: DesignPalette; label: string }) {
  const secondary = palette.accentSecondary || palette.accent;
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center rounded-md border px-2 text-center"
      style={{
        borderColor: hexToRgba(secondary, 0.45),
        background: hexToRgba(palette.surface, 0.92),
        color: palette.text,
        boxShadow: `0 6px 16px -10px ${hexToRgba(palette.text, 0.35)}`,
      }}
    >
      <span
        className="text-[9px] font-semibold uppercase tracking-[0.18em]"
        style={{ color: palette.accent }}
      >
        Date
      </span>
      <span className={`mt-1 text-[11px] font-medium leading-tight ${getDisplayFontClass(palette.displayFont)}`}>
        {label}
      </span>
    </div>
  );
}

/**
 * Guest + studio overlay pass — absolute children of the stationery card box.
 * Structured RSVP/map are not rendered here.
 */
export const CardPlacementOverlay: React.FC<CardPlacementOverlayProps> = ({
  placements,
  invitation,
  palette,
  language,
  editable = false,
  selectedId = null,
  onSelect,
  onMove,
}) => {
  const copy = resolveEventCopy(invitation, language, {
    monogramMode: palette.presentation?.monogramMode,
  });
  const dateLabel =
    visibleText(copy.dateLabel, language === 'my' ? 'ရက်စွဲ' : 'The date', editable ? 'preview' : 'live') ||
    (language === 'my' ? 'ရက်စွဲ' : 'The date');
  const displayClass = getDisplayFontClass(palette.displayFont);
  const secondary = palette.accentSecondary || palette.accent;

  const sorted = [...placements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className={`absolute inset-0 z-[15] ${editable ? '' : 'pointer-events-none'}`}
      aria-hidden={editable ? undefined : true}
      onClick={
        editable
          ? () => {
              onSelect?.(null);
            }
          : undefined
      }
    >
      {sorted.map((placement) => {
        const label =
          placement.kind === 'floral'
            ? 'Floral'
            : placement.kind === 'monogram'
              ? 'Monogram'
              : placement.kind === 'calendar'
                ? 'Calendar'
                : placement.payload?.textKey === 'date'
                  ? 'Date'
                  : placement.payload?.textKey === 'greeting'
                    ? 'Greeting'
                    : placement.kind === 'text'
                      ? 'Names'
                      : 'Ornament';

        let body: React.ReactNode = null;
        if (placement.kind === 'floral' || placement.kind === 'ornament') {
          if (placement.payload?.assetUrl) {
            body = (
              <img
                src={placement.payload.assetUrl}
                alt=""
                className="h-full w-full object-contain"
                draggable={false}
              />
            );
          } else {
            body = <FloralSpray palette={palette} slot={placement.themeSlotId || placement.id} />;
          }
        } else if (placement.kind === 'monogram') {
          body = (
            <div className="flex h-full w-full items-center justify-center">
              <MonogramCrest
                letters={copy.monogram}
                designId={invitation.designId}
                palette={palette}
                size={52}
              />
            </div>
          );
        } else if (placement.kind === 'calendar') {
          body = <CalendarChip palette={palette} label={dateLabel} />;
        } else if (placement.kind === 'text') {
          const key = placement.payload?.textKey || 'names';
          if (key === 'date') {
            body = (
              <p
                className={`flex h-full items-center justify-center text-center text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] ${
                  hasText(copy.dateLabel) ? '' : 'normal-case tracking-normal italic'
                }`}
                style={{ color: hasText(copy.dateLabel) ? palette.accent : palette.muted }}
              >
                {dateLabel}
              </p>
            );
          } else if (key === 'greeting') {
            const greet = invitation.content[language].heroGreeting;
            body = (
              <p
                className="flex h-full items-center justify-center text-center text-[10px] uppercase tracking-[0.22em]"
                style={{ color: palette.muted }}
              >
                {greet || (language === 'my' ? 'ဖိတ်ကြားအပ်ပါသည်' : 'You are invited')}
              </p>
            );
          } else {
            body = (
              <div
                className={`flex h-full flex-col items-center justify-center text-center ${displayClass}`}
                style={{ color: palette.text }}
              >
                {copy.mode === 'pair' && copy.secondaryName ? (
                  <>
                    <span className="block text-lg sm:text-xl font-light leading-tight">{copy.primaryName}</span>
                    <span className="my-0.5 block text-sm font-editorial-italic" style={{ color: secondary }}>
                      &amp;
                    </span>
                    <span className="block text-lg sm:text-xl font-light leading-tight">{copy.secondaryName}</span>
                  </>
                ) : (
                  <span className="block text-lg sm:text-xl font-light leading-tight">{copy.headline}</span>
                )}
              </div>
            );
          }
        } else if (placement.kind === 'photo' && placement.payload?.assetUrl) {
          body = (
            <img
              src={placement.payload.assetUrl}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          );
        }

        if (!body) return null;

        return (
          <PlacementItem
            key={placement.id}
            placement={placement}
            palette={palette}
            editable={editable}
            selected={selectedId === placement.id}
            label={label}
            onSelect={onSelect}
            onMove={onMove}
          >
            {body}
          </PlacementItem>
        );
      })}
    </div>
  );
};
