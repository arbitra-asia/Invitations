import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Layers,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { userFacingError } from '../../utils/userFacingError';
import {
  BaseLayoutId,
  BodyFontId,
  BorderRadiusId,
  BorderStyleId,
  BuiltinDesignId,
  DesignTemplate,
  DisplayFontId,
  EventType,
  KanoteBorderMode,
  RitualStyleId,
  ShadowPresetId,
} from '../../types/invitation';
import {
  DESIGN_CATALOG,
  DESIGN_IDS,
  designTemplateToPalette,
} from '../../utils/plans';
import { getBuiltinBaseLayout } from '../../designs/registry';
import { getContrastRatio } from '../../utils/contrast';
import { KANOTE_PATTERN_LIBRARY, sanitizeCustomSvg } from '../../utils/kanotePatterns';
import { deleteDesignTemplate, saveDesignTemplate } from '../../services/firestoreService';
import { previewInvitationForDesign } from '../../data/sampleEvents';
import { KanotePatternBorder, RenderSanitizedSvg } from '../invitations/KanotePatternBorder';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import {
  AMBIENT_EFFECTS,
  CARD_STYLES,
  HERO_STYLES,
  MONOGRAM_MODES,
  MOTION_LEVELS,
  ORNAMENT_DENSITIES,
  RITUAL_INTENSITIES,
  SECTION_DENSITIES,
  normalizePresentation,
  presentationForLayout,
} from '../../utils/designPresentation';
import { EVENT_TYPES } from '../../utils/eventCopy';

interface DesignBuilderTabProps {
  user: User;
  designs: DesignTemplate[];
  onRefreshDesigns: () => Promise<void>;
  onPreviewLive: (designId: string) => void;
}

const LAYOUT_BY_BUILTIN: Record<BuiltinDesignId, BaseLayoutId> = {
  'shwe-maroon': getBuiltinBaseLayout('shwe-maroon'),
  'emerald-champagne': getBuiltinBaseLayout('emerald-champagne'),
  'midnight-silver': getBuiltinBaseLayout('midnight-silver'),
  'ivory-rosegold': getBuiltinBaseLayout('ivory-rosegold'),
  'noir-deco': getBuiltinBaseLayout('noir-deco'),
  'baroque-gold-frame': getBuiltinBaseLayout('baroque-gold-frame'),
  'porcelain-toile-floral': getBuiltinBaseLayout('porcelain-toile-floral'),
  'applique-lace-ivory': getBuiltinBaseLayout('applique-lace-ivory'),
  'glass-garden-botanical': getBuiltinBaseLayout('glass-garden-botanical'),
  'royal-editorial-luxury': getBuiltinBaseLayout('royal-editorial-luxury'),
};

function createBlankTemplate(uid: string): DesignTemplate {
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    id: `silk-edition-${rand}`,
    nameEn: 'Pearl Silk & Champagne',
    nameMy: 'ပုလဲပိုးသား ဒီဇိုင်းအသစ်',
    tagline: 'Global Luxury Silk Gradient Editorial',
    ritualLabel: 'Silk Veil & Embossed Monogram Reveal',
    motifLabel: 'Soft 3D Silk Gradient · Optional Kanote Frame',
    status: 'draft',
    tierAccess: 'standard',
    baseLayout: 'editorial',
    gradient: {
      bgFrom: '#F7E6CA',
      bgVia: '#EBD0A7',
      bgTo: '#D9B27D',
      angle: 145,
    },
    surface: '#FFF9F0',
    text: '#22170D',
    muted: '#5E462D',
    accent: '#7A2E3A',
    accentSecondary: '#D6A954',
    accentText: '#FFFFFF',
    displayFont: 'plus-jakarta',
    bodyFont: 'dm-sans',
    borderRadius: 'subtle-8',
    shadowPreset: 'elevated-3d',
    borderStyle: 'hairline',
    kanoteBorderMode: 'none',
    kanotePatternId: 'kanote-lotus-scroll',
    ritualStyle: 'silk-veil',
    presentation: presentationForLayout('editorial'),
    createdByUid: uid,
  };
}

function cloneFromBuiltin(builtinId: BuiltinDesignId, uid: string): DesignTemplate {
  const meta = DESIGN_CATALOG[builtinId];
  const p = meta.palettes[0];
  const rand = Math.random().toString(36).slice(2, 5);
  return {
    id: `${builtinId}-${rand}`,
    nameEn: `${meta.nameEn} Custom`,
    nameMy: meta.nameMy,
    tagline: meta.tagline,
    ritualLabel: meta.ritualLabel,
    motifLabel: meta.motifLabel,
    status: 'draft',
    tierAccess: builtinId === 'shwe-maroon' ? 'all' : 'standard',
    baseLayout: LAYOUT_BY_BUILTIN[builtinId],
    gradient: { ...p.gradientSpec },
    surface: p.surface,
    text: p.text,
    muted: p.muted,
    accent: p.accent,
    accentSecondary: p.accentSecondary,
    accentText: p.accentText,
    displayFont: p.displayFont,
    bodyFont: p.bodyFont,
    borderRadius: p.borderRadius,
    shadowPreset: p.shadowPreset,
    borderStyle: p.borderStyle,
    kanoteBorderMode: p.kanoteBorderMode,
    kanotePatternId: p.kanotePatternId,
    ritualStyle: p.ritualStyle,
    presentation: presentationForLayout(LAYOUT_BY_BUILTIN[builtinId]),
    createdByUid: uid,
  };
}

export const DesignBuilderTab: React.FC<DesignBuilderTabProps> = ({
  user,
  designs,
  onRefreshDesigns,
  onPreviewLive,
}) => {
  const [draft, setDraft] = useState<DesignTemplate>(() =>
    designs[0] ? { ...designs[0] } : createBlankTemplate(user.uid)
  );
  const [rawSvgInput, setRawSvgInput] = useState('');
  const [svgFeedback, setSvgFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [previewEvent, setPreviewEvent] = useState<EventType>('wedding');
  const [replayKey, setReplayKey] = useState(0);

  const presentation = normalizePresentation(draft.presentation, draft.baseLayout);
  const previewTemplate = { ...draft, id: `preview-${draft.id || 'design'}`, presentation };
  const samplePreview = previewInvitationForDesign(previewEvent, previewTemplate);

  const textSurfaceContrast = useMemo(
    () => getContrastRatio(draft.text, draft.surface),
    [draft.text, draft.surface]
  );
  const accentSurfaceContrast = useMemo(
    () => getContrastRatio(draft.accent, draft.surface),
    [draft.accent, draft.surface]
  );

  const handleApplyRawSvg = (markup: string) => {
    setRawSvgInput(markup);
    const res = sanitizeCustomSvg(markup);
    if (res.ok && res.data) {
      setDraft((prev) => ({
        ...prev,
        customSvg: res.data,
        kanoteBorderMode: 'custom-svg',
      }));
      setSvgFeedback({
        ok: true,
        msg: `Sanitized ${res.data.elements.length} vector element(s) safely. Border mode switched to Custom SVG.`,
      });
    } else {
      setSvgFeedback({
        ok: false,
        msg: res.error || 'Could not sanitize SVG.',
      });
    }
  };

  const handleSvgFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    handleApplyRawSvg(text);
  };

  const handleSave = async (overrideStatus?: 'published' | 'draft') => {
    const cleanId = draft.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!cleanId) {
      setStatusNotice('Please enter a valid Design Slug ID.');
      return;
    }
    setSaving(true);
    setStatusNotice('');
    try {
      const next: DesignTemplate = {
        ...draft,
        id: cleanId,
        status: overrideStatus || draft.status,
        createdByUid: draft.createdByUid || user.uid,
      };
      await saveDesignTemplate(next);
      setDraft(next);
      await onRefreshDesigns();
      setStatusNotice(
        next.status === 'published'
          ? `Published "${next.nameEn}" — now live on the Landing Catalogue & Invitation Studio!`
          : `Saved draft "${next.nameEn}" to Firestore.`
      );
    } catch (err) {
      setStatusNotice(userFacingError(err, 'Failed to save design template.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteDesignTemplate(id);
    await onRefreshDesigns();
    if (draft.id === id) {
      setDraft(createBlankTemplate(user.uid));
    }
    setStatusNotice(`Deleted custom design "${id}".`);
  };

  return (
    <div className="space-y-6">
      {statusNotice && (
        <div className="rounded-lg border border-[#0F2B5B]/20 bg-white px-4 py-3 text-sm text-[#0F2B5B] flex items-center justify-between gap-4">
          <span>{statusNotice}</span>
          {draft.status === 'published' && (
            <button
              type="button"
              onClick={() => onPreviewLive(draft.id)}
              className="px-3 py-1 rounded bg-[#0F2B5B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live Demo</span>
            </button>
          )}
        </div>
      )}

      {/* Top Row: Built-in Preset Cloners + Saved Custom Designs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F2B5B]">Custom Editions ({designs.length})</h2>
              <p className="text-xs text-slate-500">Create new designs or publish bespoke client editions.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraft(createBlankTemplate(user.uid));
                setSvgFeedback(null);
                setRawSvgInput('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Blank</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const rand = Math.random().toString(36).slice(2, 5);
                setDraft({
                  ...draft,
                  id: `${draft.id}-copy-${rand}`.replace(/[^a-z0-9-_]/g, '-').slice(0, 48),
                  nameEn: `${draft.nameEn} Copy`,
                  status: 'draft',
                });
                setStatusNotice('Duplicated into a new draft. Publish when it is ready.');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {designs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                No custom editions saved yet. Clone a built-in silk edition or click New Blank.
              </p>
            ) : (
              designs.map((d) => {
                const active = draft.id === d.id;
                return (
                  <div
                    key={d.id}
                    className={`rounded-lg border p-3 flex items-center justify-between gap-3 transition-colors ${
                      active ? 'border-[#0F2B5B] bg-slate-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({ ...d });
                        setSvgFeedback(null);
                      }}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className="w-8 h-8 rounded border border-black/10 shrink-0"
                        style={{ background: designTemplateToPalette(d).gradientCss }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{d.nameEn}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          /{d.id} · {d.status === 'published' ? 'Published' : 'Draft'} · {d.tierAccess}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPreviewLive(d.id)}
                        className="p-1.5 rounded border border-slate-200 text-slate-600 hover:text-[#0F2B5B] cursor-pointer"
                        title="Preview Live Card"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id)}
                        className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Delete Design"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F2B5B]">Clone From Flagship Silk Editions</h2>
              <p className="text-xs text-slate-500">Start from any global editorial starter and customize gradients, SVGs, or 3D shadows.</p>
            </div>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {DESIGN_IDS.map((id) => {
              const meta = DESIGN_CATALOG[id];
              const p = meta.palettes[0];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setDraft(cloneFromBuiltin(id, user.uid));
                    setSvgFeedback(null);
                    setRawSvgInput('');
                  }}
                  className="text-left rounded-lg border border-slate-200 p-3 hover:border-[#0F2B5B] transition-colors cursor-pointer group"
                >
                  <div
                    className="h-8 rounded mb-2 border border-black/10 flex items-center justify-end px-2"
                    style={{ background: p.gradientCss }}
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.accent }} />
                  </div>
                  <p className="text-xs font-semibold text-slate-900 truncate">{meta.nameEn}</p>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#0F2B5B] group-hover:underline">
                    <Copy className="w-3 h-3" /> Clone Preset
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split Builder: Form Controls (7 cols) + Live 3D Silk Preview (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Identity & Publishing */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#0F2B5B]">1. Design Identity &amp; Plan Gate</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('draft')}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('published')}
                  className="px-4 py-2 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold hover:bg-[#173A78] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Publish Live'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Design ID Slug</label>
                <input
                  type="text"
                  value={draft.id}
                  onChange={(e) =>
                    setDraft({ ...draft, id: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-') })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Base Layout</label>
                <select
                  value={draft.baseLayout}
                  onChange={(e) => {
                    const baseLayout = e.target.value as BaseLayoutId;
                    setDraft({
                      ...draft,
                      baseLayout,
                      presentation: presentationForLayout(baseLayout),
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="editorial">Centered Luxury Editorial</option>
                  <option value="botanical">Split Photo &amp; Botanical Grid</option>
                  <option value="silk-card">Coastal Silk &amp; Minimalist</option>
                  <option value="archival">Romantic Archival Stationery</option>
                  <option value="evening">Architectural Evening Split</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Edition Title (English)</label>
                <input
                  type="text"
                  value={draft.nameEn}
                  onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Edition Title (Burmese)</label>
                <input
                  type="text"
                  value={draft.nameMy}
                  onChange={(e) => setDraft({ ...draft, nameMy: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm my-prose"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tagline / Subtitle</label>
                <input
                  type="text"
                  value={draft.tagline || ''}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Plan Gate</label>
                  <select
                    value={draft.tierAccess}
                    onChange={(e) =>
                      setDraft({ ...draft, tierAccess: e.target.value as DesignTemplate['tierAccess'] })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="all">All Plans</option>
                    <option value="standard">Standard+</option>
                    <option value="premium">Premium Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Visibility</label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as 'published' | 'draft' })}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F2B5B]">1b. Layout tokens (no new component)</h3>
              <p className="text-xs text-slate-500">
                These values are stored on the design document. Publishing makes them available in Invitation Studio. Changing them changes the preview without a code deploy.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['Hero', 'heroStyle', HERO_STYLES],
                  ['Density', 'sectionDensity', SECTION_DENSITIES],
                  ['Card', 'cardStyle', CARD_STYLES],
                  ['Ornament', 'ornamentDensity', ORNAMENT_DENSITIES],
                  ['Ritual', 'ritualIntensity', RITUAL_INTENSITIES],
                  ['Ambient', 'ambientEffect', AMBIENT_EFFECTS],
                  ['Motion', 'motionLevel', MOTION_LEVELS],
                  ['Monogram', 'monogramMode', MONOGRAM_MODES],
                ] as const
              ).map(([label, key, options]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
                  <select
                    value={presentation[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        presentation: normalizePresentation(
                          { ...presentation, [key]: e.target.value },
                          draft.baseLayout
                        ),
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white capitalize"
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Countdown title (English)</label>
                <input
                  type="text"
                  value={presentation.titles?.countdownEn || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      presentation: normalizePresentation(
                        { ...presentation, titles: { ...presentation.titles, countdownEn: e.target.value } },
                        draft.baseLayout
                      ),
                    })
                  }
                  placeholder="Leave blank to use the event default"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Schedule title (English)</label>
                <input
                  type="text"
                  value={presentation.titles?.scheduleEn || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      presentation: normalizePresentation(
                        { ...presentation, titles: { ...presentation.titles, scheduleEn: e.target.value } },
                        draft.baseLayout
                      ),
                    })
                  }
                  placeholder="Leave blank to use the event default"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 2. Silk Gradient & Surface Colors */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F2B5B]">2. Multi-Stop Silk Gradient &amp; Colors</h3>
              <div className="flex items-center gap-3 text-xs font-medium tabular-nums">
                <span className={textSurfaceContrast >= 4.5 ? 'text-emerald-700' : 'text-amber-700'}>
                  Text {textSurfaceContrast}:1
                </span>
                <span className={accentSurfaceContrast >= 3 ? 'text-emerald-700' : 'text-rose-700'}>
                  Accent {accentSurfaceContrast}:1
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Silk Start', val: draft.gradient.bgFrom, onChange: (v: string) => setDraft({ ...draft, gradient: { ...draft.gradient, bgFrom: v } }) },
                { label: 'Silk Mid', val: draft.gradient.bgVia, onChange: (v: string) => setDraft({ ...draft, gradient: { ...draft.gradient, bgVia: v } }) },
                { label: 'Silk End', val: draft.gradient.bgTo, onChange: (v: string) => setDraft({ ...draft, gradient: { ...draft.gradient, bgTo: v } }) },
              ].map((stop) => (
                <div key={stop.label} className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">{stop.label}</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2 py-1">
                    <input
                      type="color"
                      value={stop.val}
                      onChange={(e) => stop.onChange(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={stop.val}
                      onChange={(e) => stop.onChange(e.target.value)}
                      className="w-full text-xs font-mono-tabular focus:outline-none"
                    />
                  </div>
                </div>
              ))}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 tabular-nums">
                  Angle ({draft.gradient.angle}°)
                </label>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={draft.gradient.angle}
                  onChange={(e) =>
                    setDraft({ ...draft, gradient: { ...draft.gradient, angle: Number(e.target.value) } })
                  }
                  className="w-full mt-2 accent-[#0F2B5B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              {(
                [
                  ['surface', 'Card Surface'],
                  ['text', 'Main Ink Text'],
                  ['muted', 'Muted Caption'],
                  ['accent', 'Primary Accent'],
                  ['accentSecondary', 'Secondary Filigree'],
                  ['accentText', 'Button Text'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">{label}</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2 py-1">
                    <input
                      type="color"
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      className="w-full text-xs font-mono-tabular focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Typography, Subtle Corners & 3D Elevation */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0F2B5B]">3. Typography, Subtle Corners &amp; 3D Depth</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Display name font</label>
                <select
                  value={draft.displayFont}
                  onChange={(e) => setDraft({ ...draft, displayFont: e.target.value as DisplayFontId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="plus-jakarta">Plus Jakarta Sans (Recommended)</option>
                  <option value="outfit">Outfit Modern Sans</option>
                  <option value="manrope">Manrope Geometric Sans</option>
                  <option value="playfair">Playfair Editorial Serif</option>
                  <option value="cormorant">Cormorant Garamond</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Body Copy Font</label>
                <select
                  value={draft.bodyFont}
                  onChange={(e) => setDraft({ ...draft, bodyFont: e.target.value as BodyFontId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="dm-sans">DM Sans</option>
                  <option value="plus-jakarta">Plus Jakarta Sans</option>
                  <option value="manrope">Manrope</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Opening Ritual</label>
                <select
                  value={draft.ritualStyle}
                  onChange={(e) => setDraft({ ...draft, ritualStyle: e.target.value as RitualStyleId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="silk-veil">Silk Veil Reveal</option>
                  <option value="wax-seal">Embossed Wax Seal</option>
                  <option value="editorial-fade">Editorial Botanical Fade</option>
                  <option value="split-curtain">Silk Curtain Parting</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subtle Border Radius</label>
                <select
                  value={draft.borderRadius}
                  onChange={(e) => setDraft({ ...draft, borderRadius: e.target.value as BorderRadiusId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="crisp-4">Crisp Editorial (4px)</option>
                  <option value="subtle-8">Subtle Rounded (8px)</option>
                  <option value="soft-12">Soft Satin (12px)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">3D Card Elevation</label>
                <select
                  value={draft.shadowPreset}
                  onChange={(e) => setDraft({ ...draft, shadowPreset: e.target.value as ShadowPresetId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="none">Flat Architectural</option>
                  <option value="soft-float">Soft 3D Float</option>
                  <option value="elevated-3d">Sculpted 3D Stationery</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Card Border Rule</label>
                <select
                  value={draft.borderStyle}
                  onChange={(e) => setDraft({ ...draft, borderStyle: e.target.value as BorderStyleId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="none">Borderless Clean</option>
                  <option value="hairline">Subtle Hairline</option>
                  <option value="double-line">Double Stationery Rule</option>
                </select>
              </div>
            </div>
          </section>

          {/* 4. Optional Kanote Borders & Custom SVG Upload / Paste */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0F2B5B]">4. Optional Myanmar Kanote &amp; Custom SVG Studio</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Decorative Border Mode</label>
                <select
                  value={draft.kanoteBorderMode}
                  onChange={(e) =>
                    setDraft({ ...draft, kanoteBorderMode: e.target.value as KanoteBorderMode })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="none">None (Pure Modern Global)</option>
                  <option value="corners">Corner Flourishes Only</option>
                  <option value="header-footer">Top &amp; Bottom Crests</option>
                  <option value="full-frame">Full Kanote Floral Frame</option>
                  <option value="custom-svg">Custom Uploaded / Pasted SVG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vector Motif Library</label>
                <select
                  value={draft.kanotePatternId}
                  onChange={(e) => setDraft({ ...draft, kanotePatternId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {Object.values(KANOTE_PATTERN_LIBRARY).map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.name} ({pat.origin})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Upload .svg File or Paste Raw &lt;svg&gt; Code (Auto-Sanitized)
                </label>
                <label className="px-3 py-1.5 rounded-lg border border-[#0F2B5B]/30 text-xs font-semibold text-[#0F2B5B] hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .svg</span>
                  <input
                    type="file"
                    accept=".svg,image/svg+xml"
                    className="hidden"
                    onChange={(e) => handleSvgFileUpload(e.target.files?.[0])}
                  />
                </label>
              </div>

              <textarea
                rows={3}
                value={rawSvgInput}
                onChange={(e) => setRawSvgInput(e.target.value)}
                placeholder='<svg viewBox="0 0 120 120"><path d="M10 110 C20 40, 40 20, 110 10" stroke="currentColor" fill="none" stroke-width="2" /></svg>'
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyRawSvg(rawSvgInput)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Sanitize &amp; Apply SVG</span>
                  </button>
                  {draft.customSvg && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({ ...draft, customSvg: undefined, kanoteBorderMode: 'none' });
                        setRawSvgInput('');
                        setSvgFeedback(null);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 hover:text-rose-600 cursor-pointer"
                    >
                      Clear Custom SVG
                    </button>
                  )}
                </div>

                {draft.customSvg && (
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <div className="w-9 h-9 rounded border border-slate-200 p-1 bg-slate-50">
                      <RenderSanitizedSvg
                        svg={draft.customSvg}
                        accent={draft.accent}
                        secondary={draft.accentSecondary}
                      />
                    </div>
                    <span className="tabular-nums">{draft.customSvg.elements.length} vector nodes</span>
                  </div>
                )}
              </div>

              {svgFeedback && (
                <p className={`text-xs ${svgFeedback.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {svgFeedback.msg}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="text-xs font-semibold text-[#0F2B5B]">Live preview</span>
              <div className="flex items-center gap-2">
                <select
                  value={previewEvent}
                  onChange={(e) => setPreviewEvent(e.target.value as EventType)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white capitalize"
                >
                  {EVENT_TYPES.map((kind) => (
                    <option key={kind} value={kind}>
                      {kind}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setReplayKey((n) => n + 1)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Replay ritual
                </button>
              </div>
            </div>
            <div className="max-h-[78vh] overflow-y-auto bg-slate-100">
              <GuestInvitationView
                key={`${draft.id}-${previewEvent}-${replayKey}-${draft.accent}-${draft.surface}-${draft.baseLayout}-${draft.ritualStyle}-${presentation.heroStyle}-${presentation.cardStyle}`}
                previewInvitation={samplePreview}
                previewDesignId={previewTemplate.id}
                previewDesignTemplates={[previewTemplate]}
                skipRitual={replayKey === 0}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
