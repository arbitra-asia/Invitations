import React, { useCallback, useRef } from 'react';
import type { CardPlacement } from '../../types/invitation';
import { DesignPalette, hexToRgba } from '../../utils/plans';

export interface PlacementItemProps {
  placement: CardPlacement;
  palette: DesignPalette;
  editable?: boolean;
  selected?: boolean;
  label: string;
  children: React.ReactNode;
  onSelect?: (id: string) => void;
  onMove?: (id: string, xPct: number, yPct: number) => void;
}

/**
 * Absolute overlay chrome for one card placement.
 * Drag uses pointer capture + percent of parent card bounds (v1: move only).
 */
export const PlacementItem: React.FC<PlacementItemProps> = ({
  placement,
  palette,
  editable = false,
  selected = false,
  label,
  children,
  onSelect,
  onMove,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    cardW: number;
    cardH: number;
  } | null>(null);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!editable || placement.locked || !onMove) return;
      if (event.button !== 0) return;
      const card = rootRef.current?.offsetParent as HTMLElement | null;
      if (!card) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect?.(placement.id);
      rootRef.current?.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origX: placement.xPct,
        origY: placement.yPct,
        cardW: card.clientWidth || 1,
        cardH: card.clientHeight || 1,
      };
    },
    [editable, placement.locked, placement.id, placement.xPct, placement.yPct, onMove, onSelect]
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId || !onMove) return;
      const dxPct = ((event.clientX - drag.startX) / drag.cardW) * 100;
      const dyPct = ((event.clientY - drag.startY) / drag.cardH) * 100;
      onMove(placement.id, drag.origX + dxPct, drag.origY + dyPct);
    },
    [onMove, placement.id]
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      rootRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }, []);

  const w = placement.wPct ?? 20;
  const h = placement.hPct ?? 12;
  const accent = palette.accent;
  const showChrome = editable;

  return (
    <div
      ref={rootRef}
      role={editable ? 'button' : undefined}
      tabIndex={editable && !placement.locked ? 0 : undefined}
      aria-label={editable ? `${label}. Drag to reposition.` : label}
      aria-grabbed={editable ? Boolean(dragRef.current) : undefined}
      data-placement-id={placement.id}
      data-placement-kind={placement.kind}
      className={`absolute select-none ${
        editable && !placement.locked ? 'touch-none cursor-grab active:cursor-grabbing' : ''
      } ${selected && editable ? 'outline outline-2 outline-offset-1' : ''}`}
      style={{
        left: `${placement.xPct}%`,
        top: `${placement.yPct}%`,
        width: `${w}%`,
        height: `${h}%`,
        zIndex: placement.zIndex,
        outlineColor: selected ? accent : undefined,
        pointerEvents: editable ? 'auto' : 'none',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={(e) => {
        if (!editable) return;
        e.stopPropagation();
        onSelect?.(placement.id);
      }}
    >
      {showChrome && (
        <span
          className="pointer-events-none absolute -top-5 left-0 max-w-full truncate rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
          style={{
            background: hexToRgba(accent, 0.92),
            color: palette.accentText || '#fff',
          }}
        >
          {label}
          {placement.locked ? ' · locked' : ''}
        </span>
      )}
      <div className="relative h-full w-full overflow-hidden">{children}</div>
      {showChrome && selected && !placement.locked && (
        <span
          className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 rounded-sm border"
          style={{ borderColor: accent, background: hexToRgba(accent, 0.25) }}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
