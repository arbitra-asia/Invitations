import React, { useCallback, useMemo, useState } from 'react';
import { Move, RotateCcw, Undo2 } from 'lucide-react';
import type { CardPlacement, InvitationDoc } from '../../types/invitation';
import {
  DesignPalette,
  getEffectivePalette,
  hexToRgba,
} from '../../utils/plans';
import {
  defaultPlacementsForDesign,
  movePlacement,
  normalizeCardPlacements,
  resolveCardPlacements,
  serializeCardPlacements,
} from '../../utils/cardPlacements';
import { CardPlacementOverlay } from './CardPlacementOverlay';

export interface CardCanvasEditorProps {
  invitation: InvitationDoc;
  onChange: (next: InvitationDoc) => void;
  customDesigns?: Parameters<typeof getEffectivePalette>[4];
  /** Compact embed under Look controls */
  compact?: boolean;
}

/**
 * v1 freeform studio canvas: drag whitelist overlays within card bounds.
 * Persists x/y/%/z via invitation.cardPlacements. Resize/rotate deferred.
 */
export const CardCanvasEditor: React.FC<CardCanvasEditorProps> = ({
  invitation,
  onChange,
  customDesigns = [],
  compact = false,
}) => {
  const [editMode, setEditMode] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<CardPlacement[] | null>(null);

  const palette: DesignPalette = useMemo(
    () =>
      getEffectivePalette(
        invitation.designId,
        invitation.paletteId,
        invitation.customAccentColor,
        invitation.customSurfaceColors,
        customDesigns
      ),
    [
      invitation.designId,
      invitation.paletteId,
      invitation.customAccentColor,
      invitation.customSurfaceColors,
      customDesigns,
    ]
  );

  const placements = useMemo(
    () => resolveCardPlacements(invitation.cardPlacements, invitation.designId),
    [invitation.cardPlacements, invitation.designId]
  );

  const commit = useCallback(
    (next: CardPlacement[], recordUndo = true) => {
      if (recordUndo) {
        setUndoSnapshot(normalizeCardPlacements(placements));
      }
      onChange({
        ...invitation,
        cardPlacements: serializeCardPlacements(next),
      });
    },
    [invitation, onChange, placements]
  );

  const handleMove = useCallback(
    (id: string, xPct: number, yPct: number) => {
      if (!editMode) return;
      // Persist resolved list on first edit so guest view matches the canvas.
      const next = movePlacement(placements, id, xPct, yPct);
      onChange({
        ...invitation,
        cardPlacements: serializeCardPlacements(next),
      });
    },
    [editMode, invitation, onChange, placements]
  );

  const handleSelect = useCallback(
    (id: string | null) => {
      if (id && id !== selectedId) {
        setUndoSnapshot(normalizeCardPlacements(placements));
      }
      setSelectedId(id);
    },
    [placements, selectedId]
  );

  const handleUndo = useCallback(() => {
    if (!undoSnapshot) return;
    onChange({
      ...invitation,
      cardPlacements: serializeCardPlacements(undoSnapshot),
    });
    setUndoSnapshot(null);
  }, [invitation, onChange, undoSnapshot]);

  const handleReset = useCallback(() => {
    const defaults = serializeCardPlacements(defaultPlacementsForDesign(invitation.designId));
    commit(defaults, true);
    setSelectedId(null);
  }, [commit, invitation.designId]);

  const secondary = palette.accentSecondary || palette.accent;
  const selected = placements.find((p) => p.id === selectedId);

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#0F2B5B] sm:text-base">Card placement</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Drag florals, monogram, and names within the card. RSVP and map stay fixed sections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
              editMode
                ? 'border-[#0F2B5B] bg-[#0F2B5B] text-white'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
            aria-pressed={editMode}
          >
            <Move className="h-3.5 w-3.5" />
            {editMode ? 'Editing' : 'Edit mode'}
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={!undoSnapshot}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div
        className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-sm border shadow-[0_16px_40px_-24px_rgba(42,38,35,0.35)]"
        style={{
          aspectRatio: '5 / 7',
          background: palette.surface,
          color: palette.text,
          borderColor: hexToRgba(secondary, 0.35),
        }}
        role="application"
        aria-label="Invitation card canvas"
      >
        <div
          className="pointer-events-none absolute inset-2 border"
          style={{ borderColor: hexToRgba(secondary, 0.35) }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: `radial-gradient(${hexToRgba(palette.text, 0.04)} 0.6px, transparent 0.6px)`,
            backgroundSize: '3px 3px',
          }}
          aria-hidden="true"
        />
        <CardPlacementOverlay
          placements={placements}
          invitation={invitation}
          palette={palette}
          language="en"
          editable={editMode}
          selectedId={selectedId}
          onSelect={handleSelect}
          onMove={handleMove}
        />
      </div>

      {selected && editMode && (
        <p className="text-center text-[11px] text-slate-500" role="status">
          {selected.kind} · {Math.round(selected.xPct)}%, {Math.round(selected.yPct)}%
          {selected.locked ? ' · locked to theme slot' : ''}
        </p>
      )}
    </div>
  );
};

export default CardCanvasEditor;
