import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Monitor,
  Plus,
  Printer,
  Save,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  BuiltinDesignId,
  DesignId,
  DesignTemplate,
  GuestGroup,
  GuestRecord,
  EventType,
  InvitationDoc,
  MediaAsset,
  RsvpSubmission,
  VisibleSections,
  WishEntry,
} from '../../types/invitation';
import {
  DESIGN_CATALOG,
  DESIGN_IDS,
  PLAN_DEFINITIONS,
  getEffectivePalette,
  mergeDesignCatalog,
} from '../../utils/plans';
import { getContrastRatio } from '../../utils/contrast';
import {
  compressImageToWebP,
  downloadCsv,
} from '../../utils/media';
import { ShareInviteCard } from './ShareInviteCard';
import { DEMO_INVITATIONS } from '../../data/demoInvitations';
import { sampleInvitationFor } from '../../data/sampleEvents';
import {
  defaultSectionsFor,
  eventTypeOf,
  resolveEventCopy,
  studioFieldLabels,
  withMirroredNames,
} from '../../utils/eventCopy';
import { userFacingError } from '../../utils/userFacingError';
import {
  addGuestsBatch,
  deleteGuestRecord,
  deleteInvitation,
  fetchPublishedDesigns,
  fetchStudioSubcollections,
  findCoupleInvitations,
  removeMediaAsset,
  removeWishEntry,
  saveCoupleInvitation,
  saveMediaAsset,
  updateWishApproval,
} from '../../services/firestoreService';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import { LifecyclePrompts } from '../studio/LifecyclePrompts';

type StudioTab = 'overview' | 'edit' | 'design' | 'guests' | 'wishes';

interface CoupleStudioProps {
  user: User;
  isAdmin: boolean;
  initialInvitationId?: string | null;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}

const SECTION_TOGGLE_LABELS: Array<{ key: keyof VisibleSections; label: string; planFeature?: 'wishingWell' | 'musicAndVideo' | 'tableLookup' }> = [
  { key: 'countdown', label: 'Live Countdown' },
  { key: 'lunarDate', label: 'Myanmar Lunar Date Line' },
  { key: 'ourStory', label: 'Our Story' },
  { key: 'gallery', label: 'Photo Gallery' },
  { key: 'dressCode', label: 'Dress Code' },
  { key: 'travelInfo', label: 'Parking, Hotel & Travel Info' },
  { key: 'faq', label: 'Guest FAQ' },
  { key: 'liveStream', label: 'Live Stream Link' },
  { key: 'gifts', label: 'Gifts & KBZPay / Wave QR' },
  { key: 'wishingWell', label: 'Wishing Well', planFeature: 'wishingWell' },
  { key: 'music', label: 'Background Music', planFeature: 'musicAndVideo' },
  { key: 'video', label: 'Event video', planFeature: 'musicAndVideo' },
];

export const CoupleStudio: React.FC<CoupleStudioProps> = ({
  user,
  isAdmin,
  initialInvitationId,
  onNavigate,
  onSignOut,
}) => {
  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialInvitationId || '');
  const [draft, setDraft] = useState<InvitationDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [guests, setGuests] = useState<GuestRecord[]>([]);
  const [rsvps, setRsvps] = useState<RsvpSubmission[]>([]);
  const [wishes, setWishes] = useState<WishEntry[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [customDesigns, setCustomDesigns] = useState<DesignTemplate[]>([]);

  const [activeTab, setActiveTab] = useState<StudioTab>('overview');
  const [openAccordion, setOpenAccordion] = useState<string>('couple');
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [deletingInvite, setDeletingInvite] = useState(false);
  const [correctingNames, setCorrectingNames] = useState(false);

  // Overview filters
  const [rsvpSearch, setRsvpSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'attending' | 'declined'>('all');

  // Guest bulk import
  const [bulkGuestText, setBulkGuestText] = useState('');
  const [addingGuests, setAddingGuests] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const [list, publishedDesigns] = await Promise.all([
        findCoupleInvitations(user, isAdmin),
        fetchPublishedDesigns(),
      ]);
      if (cancelled) return;
      setCustomDesigns(publishedDesigns);
      setInvitations(list);
      const target =
        (initialInvitationId && list.find((i) => i.id === initialInvitationId)) ||
        list[0] ||
        null;
      if (target) {
        setSelectedId(target.id);
        setDraft(target);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin, initialInvitationId]);

  useEffect(() => {
    if (!draft?.id) return;
    let cancelled = false;
    (async () => {
      const data = await fetchStudioSubcollections(draft.id, draft.ownerUid || user.uid, isAdmin);
      if (cancelled) return;
      setGuests(data.guests);
      setRsvps(data.rsvps);
      setWishes(data.wishes);
      setMedia(data.media);
    })();
    return () => {
      cancelled = true;
    };
  }, [draft?.id, draft?.ownerUid, user.uid, isAdmin]);

  const handleSelectInvitation = (id: string) => {
    const found = invitations.find((i) => i.id === id);
    if (found) {
      setSelectedId(found.id);
      setDraft(found);
      setSaveNotice('');
    }
  };

  const plan = draft ? PLAN_DEFINITIONS[draft.plan] : PLAN_DEFINITIONS.basic;

  const mergedCatalog = useMemo(() => mergeDesignCatalog(customDesigns), [customDesigns]);
  const availableDesignIds = useMemo(() => Object.keys(mergedCatalog), [mergedCatalog]);

  // Contrast validation for custom accent
  const contrastCheck = useMemo(() => {
    if (!draft) return { ratio: 7, ok: true };
    const pal = getEffectivePalette(
      draft.designId,
      draft.paletteId,
      draft.customAccentColor,
      draft.customSurfaceColors,
      customDesigns
    );
    const ratio = getContrastRatio(pal.accent, pal.bg);
    return { ratio, ok: ratio >= 3.0 };
  }, [draft, customDesigns]);

  const handleSave = async () => {
    if (!draft) return;
    if (!contrastCheck.ok) {
      setSaveNotice(`Contrast ratio (${contrastCheck.ratio}:1) is below 3.0:1. Choose a clearer accent color before saving.`);
      return;
    }
    setSaving(true);
    setSaveNotice('');
    try {
      const saved = invitations.find((item) => item.id === draft.id);
      const namesChanged = Boolean(
        saved &&
          (saved.content.en.brideName !== draft.content.en.brideName ||
            saved.content.en.groomName !== draft.content.en.groomName ||
            saved.content.my.brideName !== draft.content.my.brideName ||
            saved.content.my.groomName !== draft.content.my.groomName)
      );
      const previousDate = saved?.events[0]?.dateTimeIso ? new Date(saved.events[0].dateTimeIso).getTime() : 0;
      const nextDate = draft.events[0]?.dateTimeIso ? new Date(draft.events[0].dateTimeIso).getTime() : 0;
      const dateShifted = previousDate > 0 && Math.abs(nextDate - previousDate) > 48 * 60 * 60 * 1000;
      const nextDraft =
        saved?.verifiedBadge && (namesChanged || dateShifted)
          ? {
              ...draft,
              verifiedBadge: false,
              needsReview: true,
              reviewReasons: [namesChanged ? 'names' : 'event_date'],
            }
          : draft;
      await saveCoupleInvitation(nextDraft, customDesigns);
      setDraft(nextDraft);
      setCorrectingNames(false);
      setInvitations((prev) => prev.map((i) => (i.id === nextDraft.id ? nextDraft : i)));
      setSaveNotice('Changes saved to live invitation.');
      window.setTimeout(() => setSaveNotice(''), 3500);
    } catch (err) {
      setSaveNotice(userFacingError(err, 'Failed to save changes.'));
    } finally {
      setSaving(false);
    }
  };

  const fillSampleMyanmarCopy = () => {
    if (!draft) return;
    const kind = eventTypeOf(draft);
    const sample =
      kind === 'wedding'
        ? DEMO_INVITATIONS[draft.designId as BuiltinDesignId] || DEMO_INVITATIONS['shwe-maroon']
        : sampleInvitationFor(kind);
    setDraft({
      ...draft,
      content: sample.content,
      events: kind === 'wedding' ? draft.events : sample.events,
      visibleSections: defaultSectionsFor(kind),
    });
    setSaveNotice('Sample bilingual copy filled for this event type. Click Save to publish.');
  };

  const handleUploadMedia = async (kind: MediaAsset['kind'], file: File | undefined) => {
    if (!draft || !file) return;
    const isCardPhoto = kind === 'hero' || kind === 'groom' || kind === 'bride' || kind === 'gallery';
    const photoCount = media.filter(
      (m) => m.kind === 'hero' || m.kind === 'groom' || m.kind === 'bride' || m.kind === 'gallery'
    ).length;
    if (isCardPhoto && photoCount >= plan.photoCap) {
      setSaveNotice(`Your ${plan.name} plan allows up to ${plan.photoCap} photos. Remove an existing photo or upgrade.`);
      return;
    }
    try {
      const dataUrl = await compressImageToWebP(file);
      const flagReview = Boolean(draft.verifiedBadge) && (kind === 'kbzqr' || kind === 'waveqr');
      const saved = await saveMediaAsset(
        draft.id,
        draft.ownerUid || user.uid,
        {
          kind,
          dataUrl,
          caption: '',
          sortOrder: media.length,
        },
        { flagReview }
      );
      if (flagReview) {
        setDraft((current) =>
          current
            ? { ...current, verifiedBadge: false, needsReview: true, reviewReasons: ['gift_qr'] }
            : current
        );
        setSaveNotice('Gift QR queued for a quiet review. The page stays online.');
      }
      setMedia((prev) => [...prev, saved]);
    } catch (err) {
      setSaveNotice(userFacingError(err, 'Photo compression failed.'));
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!draft) return;
    await removeMediaAsset(draft.id, mediaId);
    setMedia((prev) => prev.filter((m) => m.id !== mediaId));
  };

  const handleDeleteInvitation = async () => {
    if (!draft || deletingInvite) return;
    const confirmed = window.confirm(
      `Permanently remove /${draft.slug}?\n\nThis deletes the invitation, guest list, RSVPs, wishes, media, and share link. This cannot be undone.`
    );
    if (!confirmed) return;
    const typed = window.prompt(`Type the slug "${draft.slug}" to confirm deletion:`);
    if (typed?.trim().toLowerCase() !== draft.slug.toLowerCase()) {
      setSaveNotice('Deletion cancelled — slug did not match.');
      return;
    }

    setDeletingInvite(true);
    setSaveNotice('');
    try {
      await deleteInvitation({ invitationId: draft.id, slug: draft.slug });
      const remaining = invitations.filter((inv) => inv.id !== draft.id);
      setInvitations(remaining);
      if (remaining[0]) {
        setSelectedId(remaining[0].id);
        setDraft(remaining[0]);
        setSaveNotice(`Removed /${draft.slug}. Switched to /${remaining[0].slug}.`);
      } else {
        setSelectedId('');
        setDraft(null);
        setSaveNotice('Invitation removed. No invitations left on this account.');
        onNavigate('/');
      }
    } catch (err) {
      setSaveNotice(userFacingError(err, 'Could not delete invitation.'));
    } finally {
      setDeletingInvite(false);
    }
  };

  const handleBulkImportGuests = async () => {
    if (!draft || !bulkGuestText.trim()) return;
    setAddingGuests(true);
    try {
      const lines = bulkGuestText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed = lines.map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        const groupRaw = (parts[2] || 'all').toLowerCase();
        const validGroup: GuestGroup = ['all', 'family', 'friends', 'vip', 'colleagues'].includes(groupRaw)
          ? (groupRaw as GuestGroup)
          : 'all';
        return {
          name: parts[0] || 'Honored Guest',
          maxSeats: Number(parts[1]) || 2,
          group: validGroup,
          tableNumber: parts[3] || '',
        };
      });
      const added = await addGuestsBatch(draft.id, draft.ownerUid || user.uid, parsed);
      setGuests((prev) => [...added, ...prev]);
      setBulkGuestText('');
    } finally {
      setAddingGuests(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 2000);
  };

  // Overview stats
  const stats = useMemo(() => {
    const attending = rsvps.filter((r) => r.attending);
    const declined = rsvps.filter((r) => !r.attending);
    const totalSeats = attending.reduce((sum, r) => sum + (r.seats || 1), 0);
    const pendingGuests = Math.max(0, guests.length - rsvps.length);
    const meals: Record<string, number> = {};
    attending.forEach((r) => {
      const key = r.mealChoice || 'Standard';
      meals[key] = (meals[key] || 0) + (r.seats || 1);
    });
    return {
      attendingCount: attending.length,
      declinedCount: declined.length,
      pendingCount: pendingGuests,
      totalSeats,
      meals,
    };
  }, [rsvps, guests]);

  const filteredRsvps = useMemo(() => {
    return rsvps.filter((r) => {
      if (rsvpFilter === 'attending' && !r.attending) return false;
      if (rsvpFilter === 'declined' && r.attending) return false;
      if (rsvpSearch.trim()) {
        const q = rsvpSearch.toLowerCase();
        return r.guestName.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q);
      }
      return true;
    });
  }, [rsvps, rsvpFilter, rsvpSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center">
        <p className="text-sm text-slate-600">Loading Invitation Studio...</p>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-10 h-10 mx-auto object-contain" />
          <h1 className="text-xl font-bold text-[#0F2B5B]">No Invitation Assigned Yet</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>. Ask your Arbitra administrator to provision an invitation slug for this email address, or return to the showcase catalogue.
          </p>
          {!user.emailVerified && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Your email is not verified yet. Please verify via the link sent to your inbox, then reload.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-lg bg-[#0F2B5B] text-white text-sm font-medium cursor-pointer"
            >
              View Showcase
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const liveInviteUrl = `${window.location.origin}/${draft.slug}`;
  const officialInviteUrl = `https://invitations.arbitra.asia/${draft.slug}`;
  const fieldLabels = studioFieldLabels(eventTypeOf(draft));
  const namesLocked = Boolean(draft.verifiedBadge) && !correctingNames;
  const headlineEn = resolveEventCopy(draft, 'en');
  const headlineMy = resolveEventCopy(draft, 'my');

  return (
    <div className="min-h-screen bg-[#F7F8FB] text-slate-900 font-arbitra-body">
      {/* Print-Only Keepsake Book View */}
      <div className="hidden print-only p-10 space-y-8">
        <div className="text-center border-b border-slate-300 pb-6">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Wishes Keepsake</p>
          <h1 className="mt-2 text-3xl font-bold text-[#0F2B5B]">
            {headlineEn.headline}
          </h1>
          <p className="mt-1 text-lg my-prose text-slate-700">
            {headlineMy.headline}
          </p>
          <p className="mt-2 text-sm text-slate-500">{draft.content.en.weddingDateLabel}</p>
        </div>
        <div className="space-y-4">
          {wishes.filter((w) => w.approved).map((w) => (
            <div key={w.id} className="border-b border-slate-200 pb-4">
              <p className="text-base my-prose">“{w.message}”</p>
              <p className="mt-1 text-xs font-semibold text-[#0F2B5B]">
                — {w.guestName} {w.relationship ? `(${w.relationship})` : ''}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Studio Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2 font-bold text-[#0F2B5B] shrink-0 cursor-pointer"
            >
              <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-7 h-7 object-contain" />
              <span className="hidden sm:inline">Invitation Studio</span>
            </button>
            <span className="text-slate-300">/</span>
            {invitations.length > 1 ? (
              <select
                value={selectedId}
                onChange={(e) => handleSelectInvitation(e.target.value)}
                className="text-sm font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white max-w-[180px] truncate"
              >
                {invitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    /{inv.slug}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-sm font-medium text-slate-700 truncate">/{draft.slug}</span>
            )}
            <span className="hidden md:inline text-xs text-slate-500">
              · {plan.name} Plan
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-3 py-2 text-xs font-semibold text-[#0F2B5B] border border-[#0F2B5B]/25 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Admin Console
              </button>
            )}
            <a
              href={`/${draft.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/${draft.slug}`);
              }}
              className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Live</span>
            </a>
            <button
              type="button"
              onClick={handleDeleteInvitation}
              disabled={deletingInvite || saving}
              className="px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              title="Permanently remove this invitation"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{deletingInvite ? 'Removing…' : 'Remove'}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || deletingInvite}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F2B5B] rounded-lg hover:bg-[#173A78] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>

        {/* 5-Tab Bar */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-slate-100">
          {(
            [
              { id: 'overview', label: '1. Overview & RSVPs' },
              { id: 'edit', label: '2. Edit Card & Toggles' },
              { id: 'design', label: '3. Design & Colors' },
              { id: 'guests', label: '4. Guests & Share' },
              { id: 'wishes', label: '5. Wishes & Keepsake' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'border-[#0F2B5B] text-[#0F2B5B]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {saveNotice && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 no-print">
          <div className="rounded-xl border border-[#0F2B5B]/20 bg-white px-4 py-3 text-sm text-[#0F2B5B]">
            {saveNotice}
          </div>
        </div>
      )}

      {draft.verifiedBadge && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3">
            <p className="text-sm text-emerald-800">Verified & Polished. Names stay locked unless you submit a correction. The page stays online.</p>
            <button
              type="button"
              onClick={() => setCorrectingNames(true)}
              className="min-h-[40px] rounded-full border border-emerald-300 px-3 text-xs font-semibold text-emerald-800 cursor-pointer"
            >
              Submit correction
            </button>
          </div>
        </div>
      )}
      {draft.needsReview && !draft.verifiedBadge && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 no-print">
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            A quiet review is queued. Guests can still open the page.
          </p>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 no-print">
        {/* TAB 1: OVERVIEW & RSVPS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <LifecyclePrompts invitation={draft} loginEmail={user.email || ''} />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Attending', value: stats.attendingCount },
                { label: 'Declined', value: stats.declinedCount },
                { label: 'Pending Invited', value: stats.pendingCount },
                { label: 'Total Confirmed Seats', value: stats.totalSeats },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <p className="mt-2 text-3xl font-bold text-[#0F2B5B] tabular-nums">{kpi.value}</p>
                </div>
              ))}
            </div>

            {draft.rsvpConfig.askMeal && Object.keys(stats.meals).length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center gap-6">
                <span className="text-xs font-semibold text-slate-500">Meal Breakdown:</span>
                {Object.entries(stats.meals).map(([meal, count]) => (
                  <span key={meal} className="text-sm font-medium text-slate-800 tabular-nums">
                    {meal}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={rsvpSearch}
                    onChange={(e) => setRsvpSearch(e.target.value)}
                    placeholder="Search guest name or phone..."
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2B5B]"
                  />
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['all', 'attending', 'declined'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setRsvpFilter(f)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                          rsvpFilter === f ? 'bg-white text-[#0F2B5B] shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {plan.csvExport ? (
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `${draft.slug}-rsvps.csv`,
                        ['Guest Name', 'Phone', 'Attending', 'Seats', 'Meal Choice', 'Notes'],
                        rsvps.map((r) => [
                          r.guestName,
                          r.phone,
                          r.attending ? 'Attending' : 'Declined',
                          r.seats,
                          r.mealChoice,
                          r.notes,
                        ])
                      )
                    }
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">CSV export unlocks on Standard plan</span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-3 px-4 font-medium">Guest Name</th>
                      <th className="py-3 px-4 font-medium">Phone / Viber</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Seats</th>
                      <th className="py-3 px-4 font-medium">Meal</th>
                      <th className="py-3 px-4 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRsvps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                          No RSVPs matching your filter yet. Share your link from Tab 4 to start collecting responses.
                        </td>
                      </tr>
                    ) : (
                      filteredRsvps.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-medium text-slate-900">{r.guestName}</td>
                          <td className="py-3 px-4 text-slate-600 tabular-nums">{r.phone || '—'}</td>
                          <td className="py-3 px-4">
                            <span className={r.attending ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                              {r.attending ? 'Attending' : 'Declined'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">{r.seats}</td>
                          <td className="py-3 px-4 text-slate-600">{r.mealChoice || '—'}</td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{r.notes || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EDIT CARD & TOGGLES */}
        {activeTab === 'edit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F2B5B]">Bilingual Editor &amp; Section Visibility</h2>
                  <p className="text-xs text-slate-500">Edit English and Burmese side-by-side, or toggle any section ON/OFF.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fillSampleMyanmarCopy}
                    className="px-3 py-2 rounded-lg border border-[#0F2B5B]/30 text-xs font-semibold text-[#0F2B5B] hover:bg-slate-50 cursor-pointer"
                  >
                    Fill Sample Myanmar Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMobilePreview((v) => !v)}
                    className="lg:hidden px-3 py-2 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold cursor-pointer"
                  >
                    {showMobilePreview ? 'Back to Editor' : 'Live Preview'}
                  </button>
                </div>
              </div>

              {/* Accordion 1: Couple, Titles & Parents */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'couple' ? '' : 'couple')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>{fieldLabels.section}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'couple' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'couple' && (
                  <div className="p-5 border-t border-slate-100 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Event type</label>
                        <select
                          value={eventTypeOf(draft)}
                          onChange={(e) => {
                            const eventType = e.target.value as EventType;
                            setDraft({
                              ...draft,
                              eventType,
                              visibleSections: defaultSectionsFor(eventType),
                            });
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="wedding">Wedding</option>
                          <option value="birthday">Birthday</option>
                          <option value="party">Party</option>
                          <option value="corporate">Corporate</option>
                          <option value="general">General</option>
                        </select>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Switching type updates section defaults. Use “Fill Sample” to load matching copy. The live preview on the right uses this invitation.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.titleEn}</label>
                        <input
                          type="text"
                          value={draft.content.en.eventTitle || ''}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                en: { ...draft.content.en, eventTitle: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.hostEn}</label>
                        <input
                          type="text"
                          value={draft.content.en.hostNames || ''}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                en: withMirroredNames(draft.content.en, { hostNames: e.target.value }),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.primaryEn}</label>
                        <input
                          type="text"
                          value={draft.content.en.primaryNames || draft.content.en.groomName}
                          disabled={namesLocked}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                en: withMirroredNames(draft.content.en, { primaryNames: e.target.value }),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.primaryMy}</label>
                        <input
                          type="text"
                          value={draft.content.my.primaryNames || draft.content.my.groomName}
                          disabled={namesLocked}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                my: withMirroredNames(draft.content.my, { primaryNames: e.target.value }),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Groom Title / Degree (EN)' : 'Role line (EN)'}</label>
                        <input
                          type="text"
                          value={draft.content.en.groomTitle}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, groomTitle: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သား ရာထူး/ဘွဲ့ (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.groomTitle}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, groomTitle: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Groom Description Paragraph (EN)' : 'About (EN)'}</label>
                        <textarea
                          rows={2}
                          value={draft.content.en.groomBio}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, groomBio: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သား မိတ်ဆက်စာပိုဒ် (မြန်မာ)</label>
                        <textarea
                          rows={2}
                          value={draft.content.my.groomBio}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, groomBio: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Groom Parents (EN)' : 'Host detail (EN)'}</label>
                        <input
                          type="text"
                          value={draft.content.en.groomParents}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, groomParents: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သား မိဘနှစ်ပါးအမည် (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.groomParents}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, groomParents: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    <hr className="border-slate-100" />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.secondaryEn}</label>
                        <input
                          type="text"
                          value={draft.content.en.secondaryNames || draft.content.en.brideName}
                          disabled={namesLocked}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                en: withMirroredNames(draft.content.en, { secondaryNames: e.target.value }),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.secondaryMy}</label>
                        <input
                          type="text"
                          value={draft.content.my.secondaryNames || draft.content.my.brideName}
                          disabled={namesLocked}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                ...draft.content,
                                my: withMirroredNames(draft.content.my, { secondaryNames: e.target.value }),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Bride Title / Degree (EN)' : 'Second role (EN)'}</label>
                        <input
                          type="text"
                          value={draft.content.en.brideTitle}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, brideTitle: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သမီး ရာထူး/ဘွဲ့ (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.brideTitle}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, brideTitle: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Bride Description Paragraph (EN)' : 'Second about (EN)'}</label>
                        <textarea
                          rows={2}
                          value={draft.content.en.brideBio}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, brideBio: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သမီး မိတ်ဆက်စာပိုဒ် (မြန်မာ)</label>
                        <textarea
                          rows={2}
                          value={draft.content.my.brideBio}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, brideBio: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Bride Parents (EN)' : 'Second host detail (EN)'}</label>
                        <input
                          type="text"
                          value={draft.content.en.brideParents}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, brideParents: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">သတို့သမီး မိဘနှစ်ပါးအမည် (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.brideParents}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, brideParents: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.monogram}</label>
                        <input
                          type="text"
                          maxLength={8}
                          value={draft.content.en.monogramLetters}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              content: {
                                en: { ...draft.content.en, monogramLetters: e.target.value },
                                my: { ...draft.content.my, monogramLetters: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{eventTypeOf(draft) === 'wedding' ? 'Wedding Date (EN)' : 'Date line (EN)'}</label>
                        <input
                          type="text"
                          value={draft.content.en.weddingDateLabel}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, weddingDateLabel: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">မင်္ဂလာရက်စွဲ (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.weddingDateLabel}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, weddingDateLabel: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Lunar Date (EN)</label>
                        <input
                          type="text"
                          value={draft.content.en.lunarDateLabel}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, lunarDateLabel: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">မြန်မာသက္ကရာဇ် လဆန်း/လဆုတ် (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.lunarDateLabel}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, lunarDateLabel: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 2: Visible Sections Toggles */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'toggles' ? '' : 'toggles')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>02. Visible Sections Toggles (ON / OFF)</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'toggles' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'toggles' && (
                  <div className="p-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SECTION_TOGGLE_LABELS.map((item) => {
                      const lockedByPlan = item.planFeature ? !plan[item.planFeature] : false;
                      const enabled = !lockedByPlan && draft.visibleSections[item.key];
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                            lockedByPlan ? 'opacity-50 bg-slate-50 border-slate-200' : 'border-slate-200 cursor-pointer hover:border-[#0F2B5B]/40'
                          }`}
                        >
                          <div>
                            <span className="text-sm font-medium text-slate-800">
                              {item.key === 'ourStory' ? fieldLabels.story : item.key === 'video' ? fieldLabels.video : item.label}
                            </span>
                            {lockedByPlan && (
                              <span className="block text-xs text-slate-500">Requires Standard+</span>
                            )}
                          </div>
                          <input
                            type="checkbox"
                            disabled={lockedByPlan}
                            checked={enabled}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                visibleSections: {
                                  ...draft.visibleSections,
                                  [item.key]: e.target.checked,
                                },
                              })
                            }
                            className="w-5 h-5 accent-[#0F2B5B]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Accordion 3: Story & Photos */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'story' ? '' : 'story')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>
                    03. Our Story, Portraits &amp; Gallery Photos (
                    {media.filter((m) => m.kind === 'hero' || m.kind === 'groom' || m.kind === 'bride' || m.kind === 'gallery').length}
                    /{plan.photoCap})
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'story' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'story' && (
                  <div className="p-5 border-t border-slate-100 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{fieldLabels.story} (English)</label>
                        <textarea
                          rows={3}
                          value={draft.content.en.storyText}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, storyText: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">မေတ္တာခရီး (မြန်မာ)</label>
                        <textarea
                          rows={3}
                          value={draft.content.my.storyText}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, storyText: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-slate-500">
                      {eventTypeOf(draft) === 'wedding'
                        ? 'Built-in editorial couple, bride, groom, ceremony, and reception portraits appear automatically. Upload custom photos below (compressed to WebP) to personalize any slot.'
                        : 'Upload photos below (compressed in-browser to lightweight WebP) to personalize the invitation. Built-in wedding stock is not used for this event type.'}
                    </p>

                    <div className="flex flex-wrap gap-2.5">
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>{eventTypeOf(draft) === 'wedding' ? 'Couple hero photo' : 'Hero photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('hero', e.target.files?.[0])}
                        />
                      </label>
                      {eventTypeOf(draft) === 'wedding' && (
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Groom Portrait</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('groom', e.target.files?.[0])}
                        />
                      </label>
                      )}
                      {eventTypeOf(draft) === 'wedding' && (
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Bride Portrait</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('bride', e.target.files?.[0])}
                        />
                      </label>
                      )}
                      {(eventTypeOf(draft) === 'birthday' || eventTypeOf(draft) === 'general') && (
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Celebrant portrait</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('groom', e.target.files?.[0])}
                        />
                      </label>
                      )}
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Add Gallery Photo (WebP)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('gallery', e.target.files?.[0])}
                        />
                      </label>
                    </div>

                    {media.filter((m) => m.kind === 'hero' || m.kind === 'groom' || m.kind === 'bride' || m.kind === 'gallery').length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                        {media
                          .filter((m) => m.kind === 'hero' || m.kind === 'groom' || m.kind === 'bride' || m.kind === 'gallery')
                          .map((m) => (
                            <div key={m.id} className="relative rounded-xl overflow-hidden border border-slate-200 group">
                              <img src={m.dataUrl} alt={m.kind} className="w-full h-28 object-cover" />
                              <span className="absolute top-1.5 left-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded uppercase">
                                {m.kind}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteMedia(m.id)}
                                className="absolute top-1.5 right-1.5 p-1.5 rounded bg-rose-600 text-white cursor-pointer"
                                aria-label="Remove image"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Accordion 4: Events & Maps */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'events' ? '' : 'events')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>04. Events &amp; Google Maps ({draft.events.length}/{plan.maxEvents})</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'events' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'events' && (
                  <div className="p-5 border-t border-slate-100 space-y-4">
                    {draft.events.map((ev, idx) => (
                      <div key={ev.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F2B5B]">Event {idx + 1}</span>
                          {draft.events.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, events: draft.events.filter((item) => item.id !== ev.id) })
                              }
                              className="text-xs text-rose-600 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Event Title (EN)"
                            value={ev.titleEn}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, titleEn: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="ပွဲအမည် (မြန်မာ)"
                            value={ev.titleMy}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, titleMy: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Time Label (EN)"
                            value={ev.timeLabelEn}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, timeLabelEn: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="အချိန် (မြန်မာ)"
                            value={ev.timeLabelMy}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, timeLabelMy: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Venue Name (EN)"
                            value={ev.venueEn}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, venueEn: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="ခန်းမအမည် (မြန်မာ)"
                            value={ev.venueMy}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, venueMy: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                          <input
                            type="url"
                            placeholder="Google Maps Link"
                            value={ev.googleMapsUrl}
                            onChange={(e) => {
                              const next = [...draft.events];
                              next[idx] = { ...ev, googleMapsUrl: e.target.value };
                              setDraft({ ...draft, events: next });
                            }}
                            className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      </div>
                    ))}
                    {draft.events.length < plan.maxEvents && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            events: [
                              ...draft.events,
                              {
                                id: `ev-${Date.now()}`,
                                titleEn: 'Evening Dinner Reception',
                                titleMy: 'ညစာစားပွဲ အခမ်းအနား',
                                dateTimeIso: '2026-12-20T18:00:00+06:30',
                                timeLabelEn: '6:00 PM – 9:30 PM',
                                timeLabelMy: 'ညနေ ၆:၀၀ နာရီ မှ ၉:၃၀ နာရီ',
                                venueEn: 'Grand Ballroom',
                                venueMy: 'Grand Ballroom ခန်းမ',
                                addressEn: 'Yangon, Myanmar',
                                addressMy: 'ရန်ကုန်မြို့',
                                googleMapsUrl: 'https://maps.google.com/?q=Yangon',
                                targetGroups: ['all'],
                              },
                            ],
                          })
                        }
                        className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add schedule event</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Accordion 5: Gifts & QR */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'gifts' ? '' : 'gifts')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>05. Gifts, KBZPay / Wave QR &amp; Account Numbers</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'gifts' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'gifts' && (
                  <div className="p-5 border-t border-slate-100 space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <label className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Upload KBZPay QR</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('kbzqr', e.target.files?.[0])}
                        />
                      </label>
                      <label className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Upload WavePay QR</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia('waveqr', e.target.files?.[0])}
                        />
                      </label>
                    </div>

                    {draft.giftAccounts.map((acc, idx) => (
                      <div key={acc.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                        <select
                          value={acc.provider}
                          onChange={(e) => {
                            const next = [...draft.giftAccounts];
                            next[idx] = { ...acc, provider: e.target.value as typeof acc.provider };
                            setDraft({ ...draft, giftAccounts: next });
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="KBZPay">KBZPay</option>
                          <option value="WavePay">WavePay</option>
                          <option value="CBPay">CBPay</option>
                          <option value="AYAPay">AYAPay</option>
                          <option value="Bank">Bank</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Account Name"
                          value={acc.accountName}
                          onChange={(e) => {
                            const next = [...draft.giftAccounts];
                            next[idx] = { ...acc, accountName: e.target.value };
                            setDraft({ ...draft, giftAccounts: next });
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="09 ..."
                          value={acc.accountNumber}
                          onChange={(e) => {
                            const next = [...draft.giftAccounts];
                            next[idx] = { ...acc, accountNumber: e.target.value };
                            setDraft({ ...draft, giftAccounts: next });
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, giftAccounts: draft.giftAccounts.filter((a) => a.id !== acc.id) })
                          }
                          className="px-3 py-2 rounded-lg text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          giftAccounts: [
                            ...draft.giftAccounts,
                            { id: `ga-${Date.now()}`, provider: 'KBZPay', accountName: '', accountNumber: '' },
                          ],
                        })
                      }
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Blessing Account</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Accordion 6: Music, Video, Dress Code, Travel, RSVP & Thank You */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'extras' ? '' : 'extras')}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0F2B5B] cursor-pointer"
                >
                  <span>06. Music, Video, Dress Code, RSVP &amp; Thank-You Mode</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openAccordion === 'extras' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'extras' && (
                  <div className="p-5 border-t border-slate-100 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Music Mode</label>
                        <select
                          value={draft.musicConfig?.mode || 'chime'}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              musicConfig: {
                                mode: e.target.value as 'chime' | 'url',
                                title: draft.musicConfig?.title || 'Myanmar Saung Chime',
                                audioUrl: draft.musicConfig?.audioUrl || '',
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="chime">Built-in Myanmar Saung Chime</option>
                          <option value="url">Custom MP3 Audio URL</option>
                        </select>
                      </div>
                      {draft.musicConfig?.mode === 'url' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">MP3 URL</label>
                          <input
                            type="url"
                            value={draft.musicConfig.audioUrl}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                musicConfig: { ...draft.musicConfig!, audioUrl: e.target.value },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Dress Code (EN)</label>
                        <input
                          type="text"
                          value={draft.content.en.dressCodeText}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, en: { ...draft.content.en, dressCodeText: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">ဝတ်စားဆင်ယင်မှု (မြန်မာ)</label>
                        <input
                          type="text"
                          value={draft.content.my.dressCodeText}
                          onChange={(e) =>
                            setDraft({ ...draft, content: { ...draft.content, my: { ...draft.content.my, dressCodeText: e.target.value } } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">RSVP Deadline (YYYY-MM-DD)</label>
                        <input
                          type="date"
                          value={draft.rsvpConfig.deadlineIso}
                          onChange={(e) =>
                            setDraft({ ...draft, rsvpConfig: { ...draft.rsvpConfig, deadlineIso: e.target.value } })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Max Party Size</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={draft.rsvpConfig.maxPartySize}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              rsvpConfig: { ...draft.rsvpConfig, maxPartySize: Number(e.target.value) || 4 },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    {plan.thankYouMode && (
                      <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 cursor-pointer">
                        <div>
                          <span className="text-sm font-medium text-slate-800">Post-event thank-you mode</span>
                          <span className="block text-xs text-slate-500">Displays a gratitude banner at the top of the card after the ceremony.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={draft.thankYouMode}
                          onChange={(e) => setDraft({ ...draft, thankYouMode: e.target.checked })}
                          className="w-5 h-5 accent-[#0F2B5B]"
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Inline Live Preview Column */}
            <div className={`lg:col-span-5 ${showMobilePreview ? 'block' : 'hidden lg:block'}`}>
              <div className="sticky top-32 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F2B5B]">Live Card Preview</span>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`p-1.5 rounded cursor-pointer ${previewMode === 'mobile' ? 'bg-white shadow-xs text-[#0F2B5B]' : 'text-slate-500'}`}
                      aria-label="Mobile preview"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`p-1.5 rounded cursor-pointer ${previewMode === 'desktop' ? 'bg-white shadow-xs text-[#0F2B5B]' : 'text-slate-500'}`}
                      aria-label="Desktop preview"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="bg-slate-100 p-4 flex justify-center max-h-[72vh] overflow-y-auto">
                  <div
                    className={`rounded-xl overflow-hidden border border-slate-300 bg-white transition-all ${
                      previewMode === 'mobile' ? 'w-[360px]' : 'w-full'
                    }`}
                  >
                    <GuestInvitationView
                      key={`edit-${draft.designId}-${draft.paletteId}-${draft.customAccentColor || 'accent'}`}
                      previewInvitation={draft}
                      previewDesignId={draft.designId}
                      previewMedia={media}
                      previewDesignTemplates={customDesigns}
                      skipRitual={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DESIGN & COLORS */}
        {activeTab === 'design' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0F2B5B]">Select Signature Design</h2>
                <p className="text-xs text-slate-500">Switching a design keeps this invitation&apos;s copy and updates the live preview immediately.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {availableDesignIds.map((id) => {
                    const meta = mergedCatalog[id];
                    const allowed = DESIGN_IDS.includes(id as BuiltinDesignId)
                      ? plan.allowedDesigns.includes(id as BuiltinDesignId)
                      : meta.tierAccess === 'all' ||
                        draft.plan === 'premium' ||
                        (meta.tierAccess === 'standard' && draft.plan === 'standard');
                    const active = draft.designId === id;
                    const p = meta.palettes[0];
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={!allowed}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            designId: id,
                            paletteId: meta.palettes[0].id,
                            customAccentColor: meta.palettes[0].accent,
                            customSurfaceColors: undefined,
                          })
                        }
                        className={`group text-left overflow-hidden rounded-2xl border transition-all ${
                          active ? 'border-[#8C54A3] shadow-[0_12px_32px_-18px_rgba(140,84,163,0.55)]' : 'border-slate-200'
                        } ${allowed ? 'cursor-pointer hover:-translate-y-0.5' : 'opacity-50 cursor-not-allowed'}`}
                      >
                        <div
                          className="h-20 w-full"
                          style={{ background: p.gradientCss || p.bg }}
                        />
                        <div className="p-4 bg-white">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">{meta.nameEn}</p>
                              <p className="mt-0.5 text-xs text-slate-500 truncate">{meta.nameMy}</p>
                            </div>
                            <span className="flex items-center gap-1 shrink-0 pt-0.5">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/10"
                                style={{ backgroundColor: p.accent }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/10"
                                style={{ backgroundColor: p.accentSecondary }}
                              />
                            </span>
                          </div>
                          {!allowed && (
                            <p className="mt-2 text-xs text-amber-700">Unlocks on Standard or Premium</p>
                          )}
                          {active && (
                            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-[#8C54A3]">
                              Selected
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-semibold text-[#0F2B5B]">Silk Gradient Palettes &amp; Contrast Guard</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(mergedCatalog[draft.designId] || DESIGN_CATALOG['shwe-maroon']).palettes.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          paletteId: pal.id,
                          customAccentColor: pal.accent,
                          customSurfaceColors: undefined,
                        })
                      }
                      className={`rounded-lg border p-3.5 text-left cursor-pointer ${
                        draft.paletteId === pal.id ? 'border-[#0F2B5B] ring-1 ring-[#0F2B5B]' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-2">
                        <span
                          className="w-6 h-4 rounded border border-black/15"
                          style={{ background: pal.gradientCss || pal.bg }}
                        />
                        <span className="w-4 h-4 rounded-full border border-black/15" style={{ backgroundColor: pal.accent }} />
                        <span className="w-4 h-4 rounded-full border border-black/15" style={{ backgroundColor: pal.accentSecondary }} />
                      </div>
                      <p className="text-xs font-medium text-slate-800">{pal.name}</p>
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Custom Accent Color</label>
                    <p className="text-xs text-slate-500">Checked against WCAG AA (minimum 3.0:1 against card background).</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={
                        draft.customAccentColor ||
                        (mergedCatalog[draft.designId] || DESIGN_CATALOG['shwe-maroon']).palettes[0].accent
                      }
                      onChange={(e) => setDraft({ ...draft, customAccentColor: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer border border-slate-300"
                    />
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        contrastCheck.ok ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {contrastCheck.ratio}:1 {contrastCheck.ok ? 'AA Pass' : 'Too Low — Blocked'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden max-h-[72vh] overflow-y-auto">
                <GuestInvitationView
                  key={`${draft.designId}-${draft.paletteId}-${draft.customAccentColor || 'accent'}`}
                  previewInvitation={draft}
                  previewDesignId={draft.designId}
                  previewMedia={media}
                  previewDesignTemplates={customDesigns}
                  skipRitual={true}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: GUESTS & SHARE */}
        {activeTab === 'guests' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0F2B5B]">Bulk Import Guest List</h2>
                <p className="text-xs text-slate-500">
                  One guest per line: <code className="bg-slate-100 px-1.5 py-0.5 rounded">Name, Seats, Group (all/family/friends/vip/colleagues), Table</code>
                </p>
                <textarea
                  rows={4}
                  value={bulkGuestText}
                  onChange={(e) => setBulkGuestText(e.target.value)}
                  placeholder={'U Kyaw Zin & Family, 3, family, Table 2\nKo Thiha & Ma Aye Chan, 2, friends, Table 8'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  disabled={addingGuests || !bulkGuestText.trim()}
                  onClick={handleBulkImportGuests}
                  className="px-5 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold hover:bg-[#173A78] cursor-pointer disabled:opacity-50"
                >
                  {addingGuests ? 'Generating Links...' : 'Generate Personalized Links'}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F2B5B]">Guest Directory ({guests.length})</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {guests.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 text-center">No guests imported yet.</p>
                  ) : (
                    guests.map((g) => {
                      const personalUrl = `${liveInviteUrl}?g=${g.guestCode}`;
                      return (
                        <div key={g.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{g.name}</p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {g.maxSeats} seats · {g.group} {g.tableNumber ? `· ${g.tableNumber}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyText(g.id, personalUrl)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedKey === g.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedKey === g.id ? 'Copied' : 'Copy ?g= Link'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteGuestRecord(draft.id, g.id);
                                setGuests((prev) => prev.filter((item) => item.id !== g.id));
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                              aria-label="Delete guest"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0F2B5B]">Viber &amp; Messenger Invite Templates</h2>
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#0F2B5B]">Formal Elder Invite (မြန်မာ)</p>
                    <p className="text-xs text-slate-600 my-prose">
                      {eventTypeOf(draft) === 'wedding'
                        ? `မင်္ဂလာပါရှင့်/ခင်ဗျာ။ ${draft.content.my.groomName} နှင့် ${draft.content.my.brideName} တို့၏ မင်္ဂလာဧည့်ခံပွဲသို့ ကြွရောက်ချီးမြှင့်ပေးပါရန် လေးစားစွာ ဖိတ်ကြားအပ်ပါသည်။ ဖိတ်စာကြည့်ရန် - ${liveInviteUrl}`
                        : `${headlineMy.shareText} ဖိတ်စာကြည့်ရန် - ${liveInviteUrl}`}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'elder',
                          eventTypeOf(draft) === 'wedding'
                            ? `မင်္ဂလာပါရှင့်/ခင်ဗျာ။ ${draft.content.my.groomName} နှင့် ${draft.content.my.brideName} တို့၏ မင်္ဂလာဧည့်ခံပွဲသို့ ကြွရောက်ချီးမြှင့်ပေးပါရန် လေးစားစွာ ဖိတ်ကြားအပ်ပါသည်။ ဖိတ်စာကြည့်ရန် - ${liveInviteUrl}`
                            : `${headlineMy.shareText} ဖိတ်စာကြည့်ရန် - ${liveInviteUrl}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {copiedKey === 'elder' ? 'Copied Formal Text' : 'Copy Formal Elder Invite'}
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#0F2B5B]">Casual Friends Invite (Bilingual)</p>
                    <p className="text-xs text-slate-600">
                      We are tying the knot! Save our date ({draft.content.en.weddingDateLabel}) and RSVP on our digital card: {liveInviteUrl}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'friend',
                          `We are tying the knot! Save our date (${draft.content.en.weddingDateLabel}) and RSVP on our digital card: ${liveInviteUrl}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {copiedKey === 'friend' ? 'Copied Friend Text' : 'Copy Friend Invite'}
                    </button>
                  </div>
                </div>
              </div>

              <ShareInviteCard
                invitation={draft}
                inviteUrl={officialInviteUrl}
                accentColor="#8C54A3"
              />
            </div>
          </div>
        )}

        {/* TAB 5: WISHES & KEEPSAKE */}
        {activeTab === 'wishes' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.autoApproveWishes}
                  onChange={(e) => setDraft({ ...draft, autoApproveWishes: e.target.checked })}
                  className="w-4 h-4 accent-[#0F2B5B]"
                />
                <span className="text-sm font-medium text-slate-800">
                  Auto-approve new guest wishes immediately (Save Changes to apply)
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {plan.csvExport && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `${draft.slug}-wishes.csv`,
                        ['Guest Name', 'Relationship', 'Message', 'Approved'],
                        wishes.map((w) => [w.guestName, w.relationship, w.message, w.approved])
                      )
                    }
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                )}
                {plan.pdfKeepsake ? (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-lg bg-[#0F2B5B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print PDF Keepsake Book</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">PDF Keepsake Book unlocks on Premium plan</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wishes.length === 0 ? (
                <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                  No guest wishes received yet.
                </div>
              ) : (
                wishes.map((w) => (
                  <div key={w.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#0F2B5B]">
                          {w.guestName} {w.relationship ? `· ${w.relationship}` : ''}
                        </p>
                        <span className={`text-xs font-medium ${w.approved ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {w.approved ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 my-prose">“{w.message}”</p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateWishApproval(draft.id, w.id, !w.approved);
                          setWishes((prev) => prev.map((item) => (item.id === w.id ? { ...item, approved: !w.approved } : item)));
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        {w.approved ? 'Hide' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeWishEntry(draft.id, w.id);
                          setWishes((prev) => prev.filter((item) => item.id !== w.id));
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
