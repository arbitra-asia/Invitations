import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Share2,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { EventType, InvitationDoc, MediaAsset, VisibleSections } from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, getDisplayFontClass, hexToRgba, isHexDark } from '../../utils/plans';
import { fitInvitationToPlan, photoCountOf, recommendPlan, signalsFromInvitation } from '../../utils/recommendPlan';
import {
  DraftStep,
  loadDraftJson,
  loadDraftMedia,
  loadDraftStep,
  shouldLeaveOnboarding,
  LocalMedia,
  saveDraftJson,
  saveDraftMedia,
  saveDraftStep,
  clearDraftStore,
} from '../../utils/draftStore';
import {
  applyOccasion,
  applyWhen,
  createBlankDraft,
  dateInputValue,
  slugPlaceholder,
  suggestSlug,
  withPreviewFallbacks,
  previewHeadline,
} from '../../utils/blankDraft';
import { compressImageToWebP } from '../../utils/media';
import { getContrastRatio } from '../../utils/contrast';
import { isLikelyZawgyi } from '../../utils/myanmarText';
import { ensureThemeFonts } from '../../utils/themeFonts';
import { recordAnalyticsEvent } from '../../utils/analytics';
import {
  claimDraftInvitation,
  findCoupleInvitations,
  isSlugAvailable,
  publishFamilyPreview,
} from '../../services/firestoreService';
import { eventTypeOf, monogramFor, resolveEventCopy, studioFieldLabels, withMirroredNames } from '../../utils/eventCopy';
import { userFacingError } from '../../utils/userFacingError';
import { LookControls } from './LookControls';
import { CardCanvasEditor } from '../studio/CardCanvasEditor';
import { PaywallGap } from './PaywallGap';
import { CELEBRATION_SHOWCASE_PHOTOS } from '../../data/weddingStockImages';
import { EditorialPhoto } from '../invitations/EditorialPhoto';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import { FamilyShareSheet } from './FamilyShareSheet';
import { VenueMapPicker } from './VenueMapPicker';
import { AppNotice } from '../AppNotice';
import { ConfirmModal } from '../ConfirmModal';
import { sendEmailVerification } from '../../firebase';
import { CustomizeStudioSkeleton, InlinePaperLoader, StudioPageSkeleton } from '../loading/PaperLoading';
import {
  computePostEventExpiryDate,
  formatRetentionDate,
  POST_EVENT_RETENTION_DAYS,
  POST_EVENT_RETENTION_MAX_DAYS,
  POST_EVENT_RETENTION_MIN_DAYS,
} from '../../utils/retention';

interface DraftStudioProps {
  user: User | null;
  isAdmin?: boolean;
  startNew?: boolean;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
  onSignOut?: () => void;
  onRefreshAuth?: () => Promise<{ user: User | null; isAdmin: boolean }>;
}

type Sheet = 'words' | 'colors' | 'type' | 'sections' | 'photo' | 'myanmar' | 'link';
type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const SHEETS: Array<{ id: Sheet; label: string }> = [
  { id: 'words', label: 'Words' },
  { id: 'colors', label: 'Colors' },
  { id: 'type', label: 'Type' },
  { id: 'sections', label: 'Sections' },
  { id: 'photo', label: 'Photo' },
  { id: 'myanmar', label: 'Myanmar' },
  { id: 'link', label: 'Link' },
];

const SECTION_TOGGLES: Array<{ key: keyof VisibleSections; label: string; hint: string }> = [
  { key: 'ourStory', label: 'Story', hint: 'Host note & story' },
  { key: 'gallery', label: 'Gallery', hint: 'Photo moments' },
  { key: 'wishingWell', label: 'Wishes', hint: 'Guest messages' },
  { key: 'gifts', label: 'Gifts', hint: 'Gift note & accounts' },
  { key: 'music', label: 'Music', hint: 'Gentle chime toggle' },
  { key: 'dressCode', label: 'Dress code', hint: 'Attire note' },
];

const QUESTION_STEPS: Array<{ id: DraftStep; label: string }> = [
  { id: 'gathering', label: 'Occasion' },
  { id: 'who', label: 'Names' },
  { id: 'when', label: 'Date' },
  { id: 'look', label: 'Design' },
];

const OCCASIONS: Array<{ type: EventType; label: string; blurb: string; photoSrc: string }> = [
  {
    type: 'wedding',
    label: 'Wedding',
    blurb: 'Bilingual invites with RSVP, schedule, and wishing well.',
    photoSrc: CELEBRATION_SHOWCASE_PHOTOS.wedding,
  },
  {
    type: 'birthday',
    label: 'Birthday',
    blurb: 'Warm stories, milestone photos, and guest wishes.',
    photoSrc: CELEBRATION_SHOWCASE_PHOTOS.birthday,
  },
  {
    type: 'party',
    label: 'Party',
    blurb: 'Share the evening with a clean guest link.',
    photoSrc: CELEBRATION_SHOWCASE_PHOTOS.party,
  },
  {
    type: 'corporate',
    label: 'Corporate',
    blurb: 'Launch nights, galas, and structured guest flows.',
    photoSrc: CELEBRATION_SHOWCASE_PHOTOS.corporate,
  },
  {
    type: 'general',
    label: 'Other',
    blurb: 'A title and a host, tailored for any gathering.',
    photoSrc: CELEBRATION_SHOWCASE_PHOTOS.stationeryHero,
  },
];

const READY_TITLE: Record<EventType, string> = {
  wedding: 'Your wedding invitation',
  birthday: 'Your birthday invitation',
  party: 'Your party invitation',
  corporate: 'Your corporate invitation',
  general: 'Your invitation',
};

const PREVIOUS: Partial<Record<DraftStep, DraftStep>> = {
  who: 'gathering',
  when: 'who',
  look: 'when',
  ready: 'look',
  confirm: 'ready',
};

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function whoHeadline(eventType: EventType): string {
  if (eventType === 'wedding') return 'Who is getting married?';
  if (eventType === 'birthday') return 'Who are we celebrating?';
  if (eventType === 'party') return 'What is the party called?';
  if (eventType === 'corporate') return 'What is the event called?';
  return 'What is this invitation called?';
}

function myanmarLine(draft: InvitationDoc): string {
  const my = draft.content.my;
  const primary = (my.primaryNames || my.groomName || '').trim();
  const secondary = (my.secondaryNames || my.brideName || '').trim();
  if (eventTypeOf(draft) === 'wedding') return secondary ? `${primary} နှင့် ${secondary}` : primary;
  if (eventTypeOf(draft) === 'birthday') return primary;
  return (my.eventTitle || primary).trim();
}

function writeMyanmarLine(draft: InvitationDoc, line: string): InvitationDoc {
  const trimmed = line.trim();
  const type = eventTypeOf(draft);
  if (type === 'birthday') {
    return {
      ...draft,
      content: {
        ...draft.content,
        my: withMirroredNames(draft.content.my, { primaryNames: trimmed }),
      },
    };
  }
  if (type !== 'wedding') {
    return {
      ...draft,
      content: {
        ...draft.content,
        my: { ...draft.content.my, eventTitle: trimmed },
      },
    };
  }
  const parts = trimmed.split(/\s*(?:နှင့်|&|and)\s*/i).map((part) => part.trim()).filter(Boolean);
  return {
    ...draft,
    content: {
      ...draft.content,
      my: withMirroredNames(draft.content.my, {
        primaryNames: parts[0] || '',
        secondaryNames: parts[1] || '',
      }),
    },
  };
}

function validateWhoStep(draft: InvitationDoc, eventType: EventType): string {
  const en = draft.content.en;
  if (eventType === 'wedding') {
    const primary = (en.primaryNames || en.groomName || '').trim();
    const secondary = (en.secondaryNames || en.brideName || '').trim();
    if (!primary || !secondary) {
      return 'Enter both names before continuing.';
    }
    return '';
  }
  if (eventType === 'birthday') {
    const primary = (en.primaryNames || en.groomName || '').trim();
    if (!primary) {
      return 'Enter the celebrant’s name before continuing.';
    }
    return '';
  }
  const title = (en.eventTitle || '').trim();
  if (!title) {
    return 'Enter an event title before continuing.';
  }
  return '';
}

export const DraftStudio: React.FC<DraftStudioProps> = ({
  user,
  isAdmin = false,
  startNew = false,
  onNavigate,
  onOpenAuth,
  onSignOut,
  onRefreshAuth,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const initialState = useMemo(() => {
    if (startNew) {
      const fresh = createBlankDraft();
      return { draft: fresh, step: 'gathering' as DraftStep, selectedType: null as EventType | null };
    }
    const stored = loadDraftJson();
    const loadedStep = loadDraftStep(stored);
    return {
      draft: stored,
      step: loadedStep,
      selectedType: loadedStep === 'gathering' ? null : eventTypeOf(stored),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [draft, setDraft] = useState<InvitationDoc>(initialState.draft);
  const [step, setStep] = useState<DraftStep>(initialState.step);
  const leaveOnboarding = shouldLeaveOnboarding(Boolean(user), step, startNew);
  const [selectedType, setSelectedType] = useState<EventType | null>(initialState.selectedType);
  const [media, setMedia] = useState<LocalMedia[]>([]);
  const [ready, setReady] = useState(false);
  const [slug, setSlug] = useState(() => initialState.draft.slug || '');
  const [slugStatus, setSlugStatus] = useState<SlugStatus>('idle');
  const [shareUrl, setShareUrl] = useState('');
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyModalNotice, setVerifyModalNotice] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [stepError, setStepError] = useState('');
  const [translating, setTranslating] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeSheetTab, setActiveSheetTab] = useState<Sheet>('words');
  const [downgraded, setDowngraded] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'KBZPay' | 'WavePay'>('KBZPay');
  const [paymentRef, setPaymentRef] = useState('');
  const [existingStudioCount, setExistingStudioCount] = useState(0);
  const handledStartNewRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    if (startNew) {
      handledStartNewRef.current = true;
      clearDraftStore()
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) {
            setMedia([]);
            setReady(true);
            if (window.location.search.includes('new=')) {
              window.history.replaceState({}, '', '/create');
            }
          }
        });
    } else {
      loadDraftMedia().then((stored) => {
        if (!cancelled) {
          setMedia(stored);
          setReady(true);
        }
      });
    }
    recordAnalyticsEvent('draft_started');
    return () => {
      cancelled = true;
    };
  }, [startNew]);

  useEffect(() => {
    if (!startNew) {
      handledStartNewRef.current = false;
      return;
    }
    if (handledStartNewRef.current) return;
    handledStartNewRef.current = true;
    const fresh = createBlankDraft();
    setDraft(fresh);
    setStep('gathering');
    setSelectedType(null);
    setSlug('');
    setMedia([]);
    setShareUrl('');
    setDowngraded(false);
    setStepError('');
    setMobileSheetOpen(false);
    clearDraftStore().catch(() => undefined);
    if (window.location.search.includes('new=')) {
      window.history.replaceState({}, '', '/create');
    }
  }, [startNew]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setExistingStudioCount(0);
      return;
    }
    let cancelled = false;
    findCoupleInvitations(user, isAdmin)
      .then((list) => {
        if (!cancelled) setExistingStudioCount(list.length);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      saveDraftJson({ ...draft, slug });
      saveDraftStep(step);
      saveDraftMedia(media).catch(() => undefined);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [draft, media, slug, step, ready]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setStepError('');
    setNotice('');
    setMobileSheetOpen(false);
  }, [step]);

  useEffect(() => {
    if (!leaveOnboarding) return;
    // Soft-land signed-in hosts on Date & Place (map) once, then open the studio.
    if (step === 'gathering' || step === 'who') {
      setStep('when');
      return;
    }
    onNavigate('/dashboard');
  }, [leaveOnboarding, onNavigate, step]);

  useEffect(() => {
    if (step !== 'when') return;
    setDraft((current) => {
      if (current.content.en.weddingDateLabel.trim()) return current;
      const iso = current.events[0]?.dateTimeIso?.slice(0, 10);
      if (!iso) return current;
      return applyWhen(current, iso, current.events[0]?.venueEn || '');
    });
  }, [step]);

  const previewUrls = useMemo(
    () => media.map((item) => ({ id: item.id, url: URL.createObjectURL(item.blob) })),
    [media]
  );

  useEffect(() => {
    return () => {
      previewUrls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [previewUrls]);

  const previewMedia = useMemo<MediaAsset[]>(
    () =>
      previewUrls.map((item) => {
        const source = media.find((entry) => entry.id === item.id)!;
        return {
          id: item.id,
          kind: source.kind,
          dataUrl: item.url,
          caption: source.caption,
          sortOrder: source.sortOrder,
          ownerUid: '',
        };
      }),
    [previewUrls, media]
  );

  const eventType = eventTypeOf(draft);
  const labels = studioFieldLabels(eventType);
  const liveSlug = (slug.trim() || suggestSlug(draft)).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');

  const previewInvitation = useMemo(
    () => withPreviewFallbacks({ ...draft, slug: liveSlug || 'our-gathering' }),
    [draft, liveSlug]
  );

  const recommendation = useMemo(
    () =>
      recommendPlan(
        signalsFromInvitation({ ...draft, slug: liveSlug }, photoCountOf(media.map((item) => item.kind)))
      ),
    [draft, media, liveSlug]
  );
  const selectedTier = downgraded ? 'basic' : recommendation.tier;

  const lookId = DESIGN_IDS.includes(draft.designId as (typeof DESIGN_IDS)[number])
    ? (draft.designId as (typeof DESIGN_IDS)[number])
    : 'shwe-maroon';
  const lookPalette = DESIGN_CATALOG[lookId].palettes[0];

  useEffect(() => {
    ensureThemeFonts([draft.displayFont || lookPalette.displayFont]);
  }, [lookPalette.displayFont, draft.displayFont]);

  useEffect(() => {
    if (step !== 'confirm' && activeSheetTab !== 'link') return;
    if (!/^[a-z0-9-]{2,80}$/.test(liveSlug)) {
      setSlugStatus('invalid');
      return;
    }
    let cancelled = false;
    setSlugStatus('checking');
    const timer = window.setTimeout(async () => {
      const available = await isSlugAvailable(liveSlug);
      if (!cancelled) {
        setSlugStatus(available ? 'available' : 'taken');
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [liveSlug, step, activeSheetTab]);

  const chooseOccasion = (type: EventType) => {
    setSelectedType(type);
    setStepError('');
    setDraft((current) => applyOccasion(current, type));
  };

  const patchEnglish = (patch: Parameters<typeof withMirroredNames>[1]) => {
    setStepError('');
    setDraft((current) =>
      withSyncedMonogram({
        ...current,
        content: {
          ...current.content,
          en: withMirroredNames(current.content.en, patch),
        },
      })
    );
  };

  const handleResetDraft = async () => {
    await clearDraftStore().catch(() => undefined);
    const fresh = createBlankDraft();
    setDraft(fresh);
    setStep('gathering');
    setSelectedType(null);
    setSlug('');
    setMedia([]);
    setShareUrl('');
    setDowngraded(false);
    setStepError('');
    setNotice('');
    setMobileSheetOpen(false);
    setActiveSheetTab('words');
    setConfirmResetOpen(false);
  };

  const translateMyanmar = async () => {
    const copy = draft.content.en;
    const source =
      eventType === 'wedding'
        ? [copy.primaryNames || copy.groomName, copy.secondaryNames || copy.brideName].filter(Boolean).join(' and ')
        : eventType === 'birthday'
          ? copy.primaryNames || copy.groomName
          : copy.eventTitle || copy.primaryNames || copy.groomName;
    if (!source.trim()) {
      setNotice('Enter English names or an event title first.');
      return;
    }
    if (!user) {
      setNotice('Sign in first to use automatic translation, or type the Burmese text directly.');
      return;
    }
    setTranslating(true);
    setNotice('');
    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ sourceLang: 'en', targetLang: 'my', text: source.trim() }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNotice(body.error || 'Translation is not available yet.');
        return;
      }
      const text = String(body.text || '').trim();
      if (text) setDraft((current) => writeMyanmarLine(current, text));
    } catch {
      setNotice('Translation is not available yet.');
    } finally {
      setTranslating(false);
    }
  };

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImageToWebP(file);
      const blob = await (await fetch(dataUrl)).blob();
      setMedia((current) => {
        const rest = current.filter((item) => item.kind !== 'hero');
        return [
          { id: `local_${Date.now()}`, kind: 'hero', caption: '', sortOrder: 0, blob },
          ...rest.map((item, index) => ({ ...item, sortOrder: index + 1 })),
        ];
      });
    } catch (err) {
      setDialog({
        title: 'Photo could not be added',
        message: userFacingError(err, 'Choose another image file and try again.'),
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const removeHeroPhoto = () => {
    setMedia((current) => current.filter((item) => item.kind !== 'hero'));
  };

  const share = async () => {
    setSharing(true);
    setDialog(null);
    try {
      const hero = media.find((item) => item.kind === 'hero') || media[0];
      let cover = hero ? await blobToDataUrl(hero.blob) : '';
      if (cover.length > 80000 && hero) {
        try {
          cover = await compressImageToWebP(
            new File([hero.blob], 'cover.webp', { type: hero.blob.type || 'image/webp' }),
            55 * 1024
          );
        } catch {
          cover = '';
        }
      }
      if (cover.length > 80000) cover = '';
      const token = await publishFamilyPreview(
        withPreviewFallbacks({ ...draft, slug: liveSlug }),
        cover
      );
      setShareUrl(`${window.location.origin}/p/${token}`);
      recordAnalyticsEvent('preview_shared', selectedTier);
    } catch {
      setDialog({
        title: 'Could not share',
        message: 'The family link could not be published yet. Your draft is still saved on this device.',
      });
    } finally {
      setSharing(false);
    }
  };

  const executePublish = async (publishingUser: User) => {
    if (!/^[a-z0-9-]{2,80}$/.test(liveSlug)) {
      setDialog({
        title: 'Check your page link',
        message: 'Choose a link with at least 2 characters using lowercase letters, numbers, and hyphens.',
      });
      return;
    }
    const available = await isSlugAvailable(liveSlug);
    if (!available) {
      setSlugStatus('taken');
      setDialog({
        title: 'That link is already taken',
        message: `"/${liveSlug}" is already in use. Edit your page link below and try again.`,
      });
      return;
    }

    const tier = selectedTier;
    const fitted = fitInvitationToPlan({ ...draft, slug: liveSlug, plan: tier }, tier);
    const cap = tier === 'premium' ? 30 : tier === 'standard' ? 12 : 3;
    const photos = media
      .filter((item) => ['hero', 'groom', 'bride', 'gallery'].includes(item.kind))
      .slice(0, cap);
    setClaiming(true);
    setNotice('');
    try {
      const uploaded = await Promise.all(
        photos.map(async (item) => ({
          kind: item.kind,
          caption: item.caption,
          dataUrl: await blobToDataUrl(item.blob),
        }))
      );
      const result = await claimDraftInvitation({
        user: publishingUser,
        invitation: { ...fitted, slug: liveSlug },
        media: uploaded,
        paymentMethod,
        paymentRef,
      });
      await clearDraftStore();
      recordAnalyticsEvent('claim_submitted', tier);
      onNavigate(`/dashboard?inv=${result.invitationId}`);
    } catch (error) {
      setDialog({
        title: 'Could not publish',
        message: userFacingError(error, 'Could not publish yet. Your draft is still saved on this device.'),
      });
    } finally {
      setClaiming(false);
    }
  };

  const publish = async () => {
    if (!acceptedTerms) {
      setDialog({
        title: 'Review & accept policies',
        message: 'Please confirm that you accept Arbitra’s Terms & Conditions, Privacy Policy, and post-event link removal policy before publishing.',
      });
      return;
    }
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!user.emailVerified) {
      try {
        await sendEmailVerification(user);
      } catch {
        /* Verification email may already be waiting in inbox. */
      }
      setVerifyModalNotice('');
      setVerifyModalOpen(true);
      return;
    }
    await executePublish(user);
  };

  const handleCheckVerificationAndPublish = async () => {
    setVerifyBusy(true);
    setVerifyModalNotice('');
    try {
      const refreshed = onRefreshAuth ? await onRefreshAuth() : { user, isAdmin };
      if (refreshed.user?.emailVerified) {
        setVerifyModalOpen(false);
        await executePublish(refreshed.user);
      } else {
        setVerifyModalNotice('Not verified yet. Click the link in your email, then check again.');
      }
    } catch (error) {
      setVerifyModalNotice(userFacingError(error, 'Could not check verification right now.'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendVerifyEmail = async () => {
    if (!user) return;
    setVerifyBusy(true);
    setVerifyModalNotice('');
    try {
      await sendEmailVerification(user);
      setVerifyModalNotice(`Verification email sent to ${user.email}.`);
    } catch (error) {
      setVerifyModalNotice(userFacingError(error, 'Please wait a moment before resending.'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const questionIndex = QUESTION_STEPS.findIndex((item) => item.id === step);
  const advance = () => {
    if (step === 'gathering') {
      if (!selectedType) return;
      setStep('who');
      return;
    }
    if (step === 'who') {
      const whoError = validateWhoStep(draft, eventType);
      if (whoError) {
        setStepError(whoError);
        return;
      }
      setStep('when');
      return;
    }
    if (step === 'when') {
      if (!dateInputValue(draft)) {
        setStepError('Choose an event date before continuing.');
        return;
      }
      setStep('look');
      return;
    }
    if (step === 'look') {
      setStep('ready');
    }
  };

  const sampleCopy = resolveEventCopy(withPreviewFallbacks(draft), 'en');
  const sampleFont = draft.displayFont || lookPalette.displayFont;
  const samplePaper = draft.customSurfaceColors?.surface || draft.customSurfaceColors?.bg || lookPalette.surface;
  const sampleInk = draft.customSurfaceColors?.text || lookPalette.text;
  const sampleAccent = draft.customAccentColor || lookPalette.accent;
  const inkContrast = getContrastRatio(sampleInk, samplePaper);
  const accentContrast = getContrastRatio(sampleAccent, samplePaper);
  const hasContrastWarning = inkContrast < 4.5 || accentContrast < 3.0;
  const canReset = step !== 'gathering' || Boolean(selectedType) || Boolean(slug.trim()) || media.length > 0;
  const heroPhotoAsset = previewMedia.find((item) => item.kind === 'hero') || previewMedia[0];

  const fixLowContrast = () => {
    const paperIsDark = isHexDark(samplePaper);
    setDraft((current) => ({
      ...current,
      customAccentColor: accentContrast < 3.0 ? (paperIsDark ? '#D4A08C' : '#7A2E3A') : current.customAccentColor,
      customSurfaceColors: {
        bg: samplePaper,
        surface: samplePaper,
        text: inkContrast < 4.5 ? (paperIsDark ? '#F7F4EF' : '#1C1826') : sampleInk,
      },
    }));
  };

  const progressFraction =
    step === 'ready' ? 1 : step === 'confirm' ? 1 : ((Math.max(0, questionIndex) + 1) / QUESTION_STEPS.length) * 0.85;

  const mainContainerClass =
    step === 'ready'
      ? 'mx-auto max-w-6xl px-3 sm:px-6 pt-20 pb-28 lg:pb-12'
      : step === 'confirm'
        ? 'mx-auto max-w-2xl px-5 pt-24 pb-16'
        : 'mx-auto max-w-5xl px-5 pt-22 pb-28 lg:pb-14';

  const customizerBody = (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Customize sections">
        {SHEETS.map((item) => {
          const active = activeSheetTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSheetTab(item.id)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1C1826] text-white'
                  : 'border border-black/10 bg-[#FAF8FC] text-[#1C1826] hover:border-[#8C54A3]/45'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeSheetTab === 'words' && (
        <div className="space-y-5">
          <LineField
            label="Greeting"
            value={draft.content.en.heroGreeting}
            placeholder="You are invited"
            compact
            onChange={(value) =>
              setDraft((current) => ({
                ...current,
                content: { ...current.content, en: { ...current.content.en, heroGreeting: value } },
              }))
            }
          />
          {eventType === 'wedding' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <LineField
                label={labels.primaryEn}
                value={draft.content.en.primaryNames || draft.content.en.groomName}
                placeholder="First name"
                compact
                onChange={(value) => patchEnglish({ primaryNames: value })}
              />
              <LineField
                label={labels.secondaryEn}
                value={draft.content.en.secondaryNames || draft.content.en.brideName}
                placeholder="First name"
                compact
                onChange={(value) => patchEnglish({ secondaryNames: value })}
              />
            </div>
          )}
          {eventType === 'birthday' && (
            <LineField
              label={labels.primaryEn}
              value={draft.content.en.primaryNames || draft.content.en.groomName}
              placeholder="Their name"
              compact
              onChange={(value) => patchEnglish({ primaryNames: value })}
            />
          )}
          {eventType !== 'wedding' && eventType !== 'birthday' && (
            <>
              <LineField
                label={labels.titleEn}
                value={draft.content.en.eventTitle || ''}
                placeholder="Title"
                compact
                onChange={(value) =>
                  setDraft((current) =>
                    withSyncedMonogram({
                      ...current,
                      content: { ...current.content, en: { ...current.content.en, eventTitle: value } },
                    })
                  )
                }
              />
              <LineField
                label={labels.hostEn}
                value={draft.content.en.hostNames || ''}
                placeholder="Host"
                compact
                onChange={(value) => patchEnglish({ hostNames: value })}
              />
            </>
          )}
          <LineField
            label="Story"
            value={draft.content.en.storyText}
            placeholder="Share a short welcome note or story for your guests..."
            multiline
            onChange={(value) =>
              setDraft((current) => ({
                ...current,
                content: { ...current.content, en: { ...current.content.en, storyText: value } },
              }))
            }
          />
        </div>
      )}

      {activeSheetTab === 'colors' && (
        <div className="space-y-4">
          <LookControls invitation={draft} onChange={setDraft} part="colors" />
          {hasContrastWarning && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              <span>Contrast is low for {inkContrast < 4.5 ? 'Ink' : 'Accent'} on this paper.</span>
              <button
                type="button"
                onClick={fixLowContrast}
                className="font-semibold text-[#8C54A3] underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Auto-fix contrast
              </button>
            </div>
          )}
        </div>
      )}

      {activeSheetTab === 'type' && <LookControls invitation={draft} onChange={setDraft} part="type" />}

      {activeSheetTab === 'sections' && (
        <div className="grid grid-cols-2 gap-2">
          {SECTION_TOGGLES.map((toggle) => {
            const on = draft.visibleSections[toggle.key];
            return (
              <button
                key={toggle.key}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    visibleSections: { ...current.visibleSections, [toggle.key]: !on },
                  }))
                }
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left cursor-pointer transition-colors ${
                  on
                    ? 'border-[#8C54A3]/45 bg-[#FAF8FC] text-[#1C1826]'
                    : 'border-black/8 bg-white text-[rgb(var(--muted))] hover:border-black/20'
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate">{toggle.label}</span>
                  <span className="block text-[11px] opacity-75 truncate">{toggle.hint}</span>
                </span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] ${
                    on ? 'border-[#8C54A3] bg-[#8C54A3] text-white' : 'border-black/20 bg-white'
                  }`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {activeSheetTab === 'photo' && (
        <div className="space-y-3">
          {heroPhotoAsset && (
            <div className="relative overflow-hidden rounded-2xl border border-black/10">
              <img src={heroPhotoAsset.dataUrl} alt="Invitation cover preview" className="h-44 w-full object-cover" />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="landing-btn-secondary flex-1 min-w-[160px] justify-center cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>{photoBusy ? 'Processing…' : heroPhotoAsset ? 'Replace photo' : 'Upload cover photo'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={photoBusy}
                className="hidden"
                onChange={(event) => addPhoto(event.target.files?.[0])}
              />
            </label>
            {heroPhotoAsset && (
              <button
                type="button"
                onClick={removeHeroPhoto}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 text-sm font-medium text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      )}

      {activeSheetTab === 'myanmar' && (
        <div className="space-y-3">
          <LineField
            label="Myanmar headline"
            value={myanmarLine(draft)}
            placeholder="မြန်မာလို အမည် / ခေါင်းစဉ်"
            myanmar
            onChange={(value) => setDraft((current) => writeMyanmarLine(current, value))}
          />
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={translateMyanmar}
              disabled={translating}
              className="min-h-[38px] rounded-lg border border-[#8C54A3]/35 bg-[#FAF8FC] px-3.5 text-sm font-semibold text-[#8C54A3] hover:bg-[#8C54A3]/10 cursor-pointer disabled:opacity-50"
            >
              {translating ? 'Translating…' : 'Translate from English'}
            </button>
            <span className="text-xs text-[rgb(var(--muted))]">Shown when guests toggle မြန်မာ</span>
          </div>
          {notice && <p className="text-sm text-[rgb(var(--muted))]">{notice}</p>}
        </div>
      )}

      {activeSheetTab === 'link' && (
        <div className="space-y-3">
          <LineField
            label="Page link"
            value={slug}
            placeholder={liveSlug || slugPlaceholder(eventType)}
            compact
            onChange={(value) => setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[rgb(var(--muted))] font-mono-tabular">/{liveSlug || '...'}</span>
            <SlugStatusBadge status={slugStatus} />
          </div>
        </div>
      )}
    </div>
  );

  if (!ready) {
    return <CustomizeStudioSkeleton />;
  }

  if (leaveOnboarding) {
    return <StudioPageSkeleton label="Opening your studio…" />;
  }

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body" data-theme="light">
      <header className="fixed top-0 inset-x-0 z-40 border-b border-black/8 bg-[#FAF8FC]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="h-7 w-7 rounded-lg object-cover" />
            <span className="font-arbitra-display text-xl font-semibold tracking-tight text-[#1C1826]">
              Arbitra<span style={{ color: 'rgb(var(--purple))' }}>.</span>
            </span>
          </button>

          {questionIndex >= 0 ? (
            <nav aria-label="Onboarding steps" className="hidden md:flex items-center gap-2 text-xs">
              {QUESTION_STEPS.map((item, index) => {
                const active = index === questionIndex;
                const completed = index < questionIndex;
                return (
                  <React.Fragment key={item.id}>
                    {index > 0 && <span aria-hidden="true" className="h-px w-4 bg-black/15" />}
                    <button
                      type="button"
                      disabled={!completed}
                      onClick={() => completed && setStep(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#1C1826] text-white'
                          : completed
                            ? 'text-[#1C1826] hover:bg-black/5 cursor-pointer'
                            : 'text-[rgb(var(--muted))] cursor-default'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] opacity-75">0{index + 1}</span>
                      <span>{item.label}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-[rgb(var(--muted))]">
              <span>{step === 'ready' ? '05 · Preview & Customize' : '06 · Publish'}</span>
            </div>
          )}

          <div className="flex items-center gap-2 sm:gap-3 text-sm font-medium shrink-0">
            {PREVIOUS[step] && (
              <button
                type="button"
                onClick={() => {
                  setMobileSheetOpen(false);
                  setStep(PREVIOUS[step]!);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[#1C1826] hover:bg-black/5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            {canReset && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="rounded-lg px-2.5 py-1.5 text-[rgb(var(--muted))] hover:bg-black/5 hover:text-[#1C1826] cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
            {user && (user.emailVerified || isAdmin) && existingStudioCount > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="rounded-lg px-2.5 py-1.5 font-semibold text-[#8C54A3] hover:bg-[#8C54A3]/10 cursor-pointer whitespace-nowrap"
              >
                Studio
              </button>
            ) : !user || (!user.emailVerified && !isAdmin) ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-lg px-2.5 py-1.5 font-semibold text-[#1C1826] hover:bg-black/5 cursor-pointer whitespace-nowrap"
              >
                {user ? 'Verify / Sign in' : 'Sign in'}
              </button>
            ) : null}
            {user && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-lg px-2.5 py-1.5 font-semibold text-[#1C1826] hover:bg-black/5 cursor-pointer whitespace-nowrap"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
        <div className="md:hidden h-0.5 w-full bg-black/5">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${Math.round(progressFraction * 100)}%`,
              background: 'linear-gradient(90deg, rgb(var(--purple)), rgb(var(--cyan)))',
            }}
          />
        </div>
      </header>

      <main className={mainContainerClass}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {step === 'gathering' && (
              <section className="max-w-2xl mx-auto">
                {user && existingStudioCount > 0 && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4 text-sm">
                    <p className="text-[rgb(var(--muted))]">
                      Signed in as <span className="font-semibold text-[#1C1826]">{user.email}</span> · {existingStudioCount} existing invitation{existingStudioCount === 1 ? '' : 's'}
                    </p>
                    <div className="flex items-center gap-4">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onNavigate('/admin')}
                          className="font-semibold text-[#1C1826] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Admin
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigate('/dashboard')}
                        className="font-semibold text-[#8C54A3] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Open Studio →
                      </button>
                    </div>
                  </div>
                )}

                <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Step 01 · Occasion</p>
                <h1 className="mt-2 font-arbitra-display text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1826]">
                  What are you inviting people to?
                </h1>
                <p className="mt-2 text-sm text-[rgb(var(--muted))]">
                  Pick a celebration format. You can adjust wording, sections, and theme at any time.
                </p>

                <div className="mt-7 grid gap-2.5">
                  {OCCASIONS.map((item) => {
                    const selected = selectedType === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseOccasion(item.type)}
                        className={`grid grid-cols-[68px_minmax(0,1fr)_auto] sm:grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl border p-2.5 pr-4 text-left cursor-pointer transition-all duration-150 active:scale-[0.99] ${
                          selected
                            ? 'border-[#8C54A3] bg-[rgb(var(--soft))] shadow-sm'
                            : 'border-black/8 bg-white hover:border-[#8C54A3]/45'
                        }`}
                      >
                        <EditorialPhoto
                          src={item.photoSrc}
                          alt={item.label}
                          accent="#8C54A3"
                          fallbackTitle={item.label}
                          className="h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] rounded-xl"
                          imgClassName="h-full w-full object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block font-arbitra-display text-xl sm:text-2xl font-medium tracking-tight text-[#1C1826]">
                            {item.label}
                          </span>
                          <span className="mt-0.5 block text-xs sm:text-sm text-[rgb(var(--muted))] line-clamp-2">
                            {item.blurb}
                          </span>
                        </span>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? 'border-[#8C54A3] bg-[#8C54A3] text-white'
                              : 'border-black/15 bg-white'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 pt-6 border-t border-black/8 hidden lg:flex items-center justify-end">
                  <button
                    type="button"
                    onClick={advance}
                    disabled={!selectedType}
                    className="landing-btn-primary inline-flex disabled:opacity-40 cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 'who' && (
              <section>
                <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
                  <form
                    id="who-step-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      advance();
                    }}
                  >
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Step 02 · Names</p>
                    <h1 className="mt-2 font-arbitra-display text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1826]">
                      {whoHeadline(eventType)}
                    </h1>
                    <p className="mt-2 text-sm text-[rgb(var(--muted))]">
                      These appear on the envelope cover and main invitation banner.
                    </p>

                    <div className="mt-8 space-y-7">
                      {eventType === 'wedding' && (
                        <>
                          <LineField
                            label={labels.primaryEn}
                            value={draft.content.en.primaryNames || draft.content.en.groomName}
                            placeholder="e.g. Kyaw Zin"
                            autoFocus
                            onChange={(value) => patchEnglish({ primaryNames: value })}
                          />
                          <LineField
                            label={labels.secondaryEn}
                            value={draft.content.en.secondaryNames || draft.content.en.brideName}
                            placeholder="e.g. Su Myat"
                            onChange={(value) => patchEnglish({ secondaryNames: value })}
                          />
                        </>
                      )}
                      {eventType === 'birthday' && (
                        <LineField
                          label={labels.primaryEn}
                          value={draft.content.en.primaryNames || draft.content.en.groomName}
                          placeholder="e.g. May Thu Aung"
                          autoFocus
                          onChange={(value) => patchEnglish({ primaryNames: value })}
                        />
                      )}
                      {eventType !== 'wedding' && eventType !== 'birthday' && (
                        <>
                          <LineField
                            label={labels.titleEn}
                            value={draft.content.en.eventTitle || ''}
                            placeholder={eventType === 'corporate' ? 'e.g. Annual Summit Gala' : 'e.g. Summer Rooftop Party'}
                            autoFocus
                            onChange={(value) => {
                              setStepError('');
                              setDraft((current) =>
                                withSyncedMonogram({
                                  ...current,
                                  content: {
                                    ...current.content,
                                    en: { ...current.content.en, eventTitle: value },
                                  },
                                })
                              );
                            }}
                          />
                          <LineField
                            label={labels.hostEn}
                            value={draft.content.en.hostNames || ''}
                            placeholder="Who is hosting (optional)"
                            onChange={(value) => patchEnglish({ hostNames: value })}
                          />
                        </>
                      )}
                    </div>

                    {stepError && (
                      <p role="alert" className="mt-5 flex items-center gap-2 text-sm font-medium text-rose-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{stepError}</span>
                      </p>
                    )}
                  </form>

                  <div className="hidden lg:block sticky top-22">
                    <StationeryPreviewCard
                      eyebrow={sampleCopy.ritualEyebrow}
                      headline={sampleCopy.headline}
                      monogram={sampleCopy.monogram}
                      dateLabel={sampleCopy.dateLabel}
                      venue={draft.events[0]?.venueEn || ''}
                      address={draft.events[0]?.addressEn || ''}
                      paper={samplePaper}
                      ink={sampleInk}
                      accent={sampleAccent}
                      fontClass={getDisplayFontClass(sampleFont)}
                    />
                  </div>
                </div>

                <div className="mt-10 pt-6 border-t border-black/8 hidden lg:flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setStep('gathering')}
                    className="landing-btn-secondary inline-flex cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    form="who-step-form"
                    className="landing-btn-primary inline-flex cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 'when' && (
              <section>
                <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
                  <form
                    id="when-step-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      advance();
                    }}
                  >
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Step 03 · Date & Place</p>
                    <h1 className="mt-2 font-arbitra-display text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1826]">
                      When and where?
                    </h1>
                    <p className="mt-2 text-sm text-[rgb(var(--muted))]">
                      Pick your date and search the venue on Google Maps so guests get direct directions.
                    </p>

                    <div className="mt-8 space-y-7">
                      <LineField
                        label="Event date"
                        type="date"
                        value={dateInputValue(draft)}
                        placeholder=""
                        onChange={(value) => {
                          setStepError('');
                          setDraft((current) => applyWhen(current, value, current.events[0]?.venueEn || ''));
                        }}
                      />
                      <VenueMapPicker
                        venue={draft.events[0]?.venueEn || ''}
                        address={draft.events[0]?.addressEn || ''}
                        googleMapsUrl={draft.events[0]?.googleMapsUrl || ''}
                        onChange={(next) =>
                          setDraft((current) =>
                            applyWhen(current, dateInputValue(current), next.venue, {
                              address: next.address,
                              googleMapsUrl: next.googleMapsUrl,
                            })
                          )
                        }
                      />
                    </div>

                    {stepError && (
                      <p role="alert" className="mt-5 flex items-center gap-2 text-sm font-medium text-rose-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{stepError}</span>
                      </p>
                    )}
                  </form>

                  <div className="hidden lg:block sticky top-22">
                    <StationeryPreviewCard
                      eyebrow={sampleCopy.ritualEyebrow}
                      headline={sampleCopy.headline}
                      monogram={sampleCopy.monogram}
                      dateLabel={sampleCopy.dateLabel}
                      venue={draft.events[0]?.venueEn || ''}
                      address={draft.events[0]?.addressEn || ''}
                      paper={samplePaper}
                      ink={sampleInk}
                      accent={sampleAccent}
                      fontClass={getDisplayFontClass(sampleFont)}
                    />
                  </div>
                </div>

                <div className="mt-10 pt-6 border-t border-black/8 hidden lg:flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setStep('who')}
                    className="landing-btn-secondary inline-flex cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    form="when-step-form"
                    className="landing-btn-primary inline-flex cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 'look' && (
              <section>
                <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
                  <div>
                    <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Step 04 · Design</p>
                    <h1 className="mt-2 font-arbitra-display text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1826]">
                      Make the look yours.
                    </h1>
                    <p className="mt-2 text-sm text-[rgb(var(--muted))]">
                      Start with a signature edition, then fine-tune colors, paper tone, and typography.
                    </p>

                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {DESIGN_IDS.map((id) => {
                        const meta = DESIGN_CATALOG[id];
                        const palette = meta.palettes[0];
                        const active = lookId === id;
                        const displayFontClass = getDisplayFontClass(palette.displayFont);
                        const cardBg = palette.surface || palette.bg;
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setDraft((current) => ({
                                ...current,
                                designId: id,
                                paletteId: palette.id,
                                customAccentColor: '',
                                customSurfaceColors: undefined,
                                displayFont: undefined,
                                heroStyle: undefined,
                              }))
                            }
                            className={`group relative overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer transition-all duration-150 active:scale-[0.98] ${
                              active ? 'ring-2 ring-[#8C54A3] ring-offset-2 ring-offset-[#FAF8FC] shadow-md' : 'hover:-translate-y-0.5'
                            }`}
                            style={{
                              background: cardBg,
                              color: palette.text,
                              border: `1px solid ${hexToRgba(palette.accent, active ? 0.55 : 0.22)}`,
                            }}
                          >
                            {/* Subtle stationery inner frame */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-1.5 rounded-xl border"
                              style={{ borderColor: hexToRgba(palette.accentSecondary || palette.accent, 0.28) }}
                            />

                            <div className="relative z-10 flex items-start justify-between gap-2">
                              <span
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${displayFontClass}`}
                                style={{
                                  borderColor: hexToRgba(palette.accent, 0.45),
                                  color: palette.accent,
                                  background: hexToRgba(palette.accent, 0.08),
                                }}
                              >
                                Aa
                              </span>
                              {active && (
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#8C54A3] text-white">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                            </div>

                            <div className="relative z-10 mt-4">
                              <span className={`block text-base font-semibold leading-tight tracking-tight ${displayFontClass}`}>
                                {meta.nameEn}
                              </span>
                              <span
                                className="mt-1 block text-[11px] leading-snug line-clamp-1"
                                style={{ color: palette.muted }}
                              >
                                {meta.motifLabel}
                              </span>
                            </div>

                            <div className="relative z-10 mt-3 flex items-center gap-1.5" aria-hidden="true">
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: palette.bg }}
                              />
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: palette.accent }}
                              />
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: palette.accentSecondary }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Mobile-only compact live sample */}
                    <div className="mt-5 lg:hidden">
                      <StationeryPreviewCard
                        eyebrow={sampleCopy.ritualEyebrow}
                        headline={sampleCopy.headline}
                        monogram={sampleCopy.monogram}
                        dateLabel={sampleCopy.dateLabel}
                        venue={draft.events[0]?.venueEn || ''}
                        address={draft.events[0]?.addressEn || ''}
                        paper={samplePaper}
                        ink={sampleInk}
                        accent={sampleAccent}
                        fontClass={getDisplayFontClass(sampleFont)}
                      />
                    </div>

                    {hasContrastWarning && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                        <span>
                          Contrast tip: Adjust {inkContrast < 4.5 ? 'Ink' : 'Accent'} so text stays easy to read.
                        </span>
                        <button
                          type="button"
                          onClick={fixLowContrast}
                          className="font-semibold text-[#8C54A3] underline underline-offset-2 cursor-pointer whitespace-nowrap"
                        >
                          Auto-fix contrast
                        </button>
                      </div>
                    )}

                    <div className="mt-6 rounded-2xl border border-black/8 bg-white p-5">
                      <LookControls invitation={draft} onChange={setDraft} />
                    </div>

                    <div className="mt-6 rounded-2xl border border-black/8 bg-white p-5">
                      <CardCanvasEditor invitation={draft} onChange={setDraft} compact />
                    </div>
                  </div>

                  <div className="hidden lg:block sticky top-22">
                    <StationeryPreviewCard
                      eyebrow={sampleCopy.ritualEyebrow}
                      headline={sampleCopy.headline}
                      monogram={sampleCopy.monogram}
                      dateLabel={sampleCopy.dateLabel}
                      venue={draft.events[0]?.venueEn || ''}
                      address={draft.events[0]?.addressEn || ''}
                      paper={samplePaper}
                      ink={sampleInk}
                      accent={sampleAccent}
                      fontClass={getDisplayFontClass(sampleFont)}
                    />
                  </div>
                </div>

                <div className="mt-10 pt-6 border-t border-black/8 hidden lg:flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setStep('when')}
                    className="landing-btn-secondary inline-flex cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={advance}
                    className="landing-btn-primary inline-flex cursor-pointer"
                  >
                    <span>Preview full invitation</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 'ready' && (
              <section>
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_410px] lg:items-start">
                  {/* Left: Desktop inline customizer + actions */}
                  <div className="hidden lg:block space-y-5">
                    <div>
                      <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Step 05 · Live Studio Preview</p>
                      <h1 className="mt-1.5 font-arbitra-display text-3xl font-medium tracking-tight text-[#1C1826]">
                        {READY_TITLE[eventType]}
                      </h1>
                      <p className="mt-1.5 text-sm text-[rgb(var(--muted))]">
                        Adjust words, colors, photo, or Burmese headline below and watch your invitation update live.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-white p-6">
                      {customizerBody}
                    </div>

                    {shareUrl && <FamilyShareSheet url={shareUrl} names={previewHeadline(draft)} />}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={share}
                        disabled={sharing}
                        className="landing-btn-secondary inline-flex cursor-pointer disabled:opacity-50"
                      >
                        <Share2 className="h-4 w-4" />
                        <span>{sharing ? 'Creating preview link…' : shareUrl ? 'Refresh family link' : 'Share draft with family'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotice('');
                          setStep('confirm');
                        }}
                        className="landing-btn-primary inline-flex cursor-pointer"
                      >
                        <span>Continue to Publish</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Mobile title + share card */}
                  <div className="lg:hidden space-y-3 px-1">
                    <p className="text-center font-arbitra-display text-2xl font-medium tracking-tight text-[#1C1826]">
                      {READY_TITLE[eventType]}
                    </p>
                    {shareUrl && <FamilyShareSheet url={shareUrl} names={previewHeadline(draft)} />}
                  </div>

                  {/* Right (Desktop) / Main (Mobile): Live Interactive Preview */}
                  <div className="relative lg:sticky lg:top-20 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_24px_64px_-32px_rgba(28,24,38,0.38)] lg:h-[min(76vh,740px)] lg:rounded-[2rem]">
                    <div className="lg:h-full lg:overflow-y-auto lg:overscroll-contain">
                      <GuestInvitationView
                        previewInvitation={previewInvitation}
                        previewMedia={previewMedia}
                        skipRitual
                        watermark
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {step === 'confirm' && (
              <section className="space-y-5">
                <div>
                  <p className="font-arbitra-label text-[10px] text-[rgb(var(--purple))]">Final Step · Go Live</p>
                  <h1 className="mt-1.5 font-arbitra-display text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1826]">
                    Publish your invitation
                  </h1>
                  <p className="mt-2 text-sm text-[rgb(var(--muted))]">
                    Confirm your public link and plan for <strong className="font-semibold text-[#1C1826]">{previewHeadline(draft)}</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 space-y-3">
                  <LineField
                    label="Page link"
                    value={slug}
                    placeholder={liveSlug || slugPlaceholder(eventType)}
                    compact
                    onChange={(value) => setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[rgb(var(--muted))] font-mono-tabular">
                      Link: <strong className="text-[#1C1826]">/{liveSlug || '...'}</strong>
                    </span>
                    <SlugStatusBadge status={slugStatus} />
                  </div>
                </div>

                <PaywallGap
                  recommendation={recommendation}
                  downgraded={downgraded}
                  onDowngrade={() => setDowngraded(true)}
                  onKeepRecommended={() => setDowngraded(false)}
                  paymentMethod={paymentMethod}
                  onPaymentMethodChange={setPaymentMethod}
                  paymentRef={paymentRef}
                  onPaymentRefChange={setPaymentRef}
                />

                <div className="rounded-2xl border border-black/10 bg-[#FAF8FC] p-4 sm:p-5 space-y-3">
                  <div className="text-xs leading-relaxed text-[rgb(var(--muted))]">
                    <p className="font-semibold text-[#1C1826]">
                      Post-event retention &amp; link removal ({POST_EVENT_RETENTION_MIN_DAYS}–{POST_EVENT_RETENTION_MAX_DAYS} days)
                    </p>
                    <p className="mt-1">
                      Once your final event concludes, your live invitation remains open for {POST_EVENT_RETENTION_DAYS} days
                      (scheduled removal around{' '}
                      <strong className="font-semibold text-[#1C1826]">
                        {formatRetentionDate(
                          computePostEventExpiryDate(draft.events, Date.now(), { ensureMinDaysFromNow: true })
                        )}
                      </strong>
                      ). After that window, guest access closes and the link is permanently removed so your slug can be retired.
                    </p>
                  </div>

                  <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#1C1826] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-black/25 accent-[#8C54A3] cursor-pointer shrink-0"
                    />
                    <span>
                      I agree to the{' '}
                      <a
                        href="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8C54A3] underline hover:text-[#1C1826]"
                      >
                        Terms &amp; Conditions
                      </a>
                      ,{' '}
                      <a
                        href="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8C54A3] underline hover:text-[#1C1826]"
                      >
                        Privacy Policy
                      </a>
                      ,{' '}
                      <a
                        href="/cookies"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8C54A3] underline hover:text-[#1C1826]"
                      >
                        Cookie Policy
                      </a>
                      , and{' '}
                      <a
                        href="/legal"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8C54A3] underline hover:text-[#1C1826]"
                      >
                        Acceptable Use rules
                      </a>
                      , including the {POST_EVENT_RETENTION_MIN_DAYS}–{POST_EVENT_RETENTION_MAX_DAYS} day post-event link removal
                      policy and direct gifting responsibility disclaimer.
                    </span>
                  </label>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={publish}
                    disabled={!acceptedTerms || claiming || slugStatus === 'taken' || slugStatus === 'invalid'}
                    className="landing-btn-primary inline-flex w-full justify-center cursor-pointer disabled:opacity-50"
                  >
                    {claiming ? 'Submitting…' : user ? 'Submit & save invitation' : 'Sign in to submit'}
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="w-full py-2 text-sm font-medium text-[rgb(var(--muted))] hover:text-[#1C1826] cursor-pointer"
                    >
                      Already have an account? Sign in
                    </button>
                  )}
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile fixed bottom bar for steps 1–4 */}
      {questionIndex >= 0 && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-black/8 bg-[#FAF8FC]/95 px-4 py-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-lg items-center gap-2.5">
            {PREVIOUS[step] && (
              <button
                type="button"
                onClick={() => {
                  setMobileSheetOpen(false);
                  setStep(PREVIOUS[step]!);
                }}
                className="landing-btn-secondary inline-flex shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={advance}
              disabled={step === 'gathering' && !selectedType}
              className="landing-btn-primary flex-1 inline-flex justify-center disabled:opacity-40 cursor-pointer"
            >
              <span>{step === 'look' ? 'Preview card' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile fixed bottom bar for Preview step */}
      {step === 'ready' && !mobileSheetOpen && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-black/8 bg-[#FAF8FC]/95 px-3 py-3 backdrop-blur-md">
          <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="landing-btn-secondary inline-flex justify-center px-2 text-sm cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>
            <button
              type="button"
              onClick={share}
              disabled={sharing}
              className="landing-btn-secondary inline-flex justify-center px-2 text-sm disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{sharing ? '…' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNotice('');
                setMobileSheetOpen(false);
                setStep('confirm');
              }}
              className="landing-btn-primary inline-flex justify-center px-2 text-sm cursor-pointer whitespace-nowrap"
            >
              <span>Publish</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet Customizer */}
      {step === 'ready' && mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex items-end bg-black/40 backdrop-blur-[2px]"
          onClick={() => setMobileSheetOpen(false)}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pb-8 pt-3 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15" aria-hidden="true" />
            <div className="mx-auto flex max-w-lg items-center justify-between pb-3 border-b border-black/8">
              <p className="font-arbitra-display text-2xl font-medium text-[#1C1826]">Customize</p>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[38px] rounded-lg px-3 text-sm font-semibold text-[#8C54A3] hover:bg-[#8C54A3]/10 cursor-pointer"
              >
                Done
              </button>
            </div>
            <div className="mx-auto mt-4 max-w-lg">{customizerBody}</div>
          </motion.div>
        </div>
      )}

      {verifyModalOpen && user && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/55 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          onClick={() => !verifyBusy && setVerifyModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-[#1C1826]">Verify your email to publish</h2>
            <p className="text-sm text-[rgb(var(--muted))] leading-relaxed">
              Open the verification link sent to <span className="font-semibold text-[#1C1826]">{user.email}</span> (check spam too). Your draft stays saved on this device.
            </p>
            {verifyModalNotice && <p className="text-xs font-medium text-[#8C54A3]">{verifyModalNotice}</p>}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={handleCheckVerificationAndPublish}
                className="landing-btn-primary w-full justify-center cursor-pointer disabled:opacity-50"
              >
                {verifyBusy ? 'Checking…' : "I've verified — publish now"}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={handleResendVerifyEmail}
                  className="flex-1 min-h-[42px] rounded-lg border border-black/15 px-3 text-xs font-semibold text-[#1C1826] hover:bg-black/5 cursor-pointer disabled:opacity-50"
                >
                  Resend email
                </button>
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={() => setVerifyModalOpen(false)}
                  className="min-h-[42px] rounded-lg px-4 text-xs font-medium text-[rgb(var(--muted))] hover:text-[#1C1826] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmResetOpen && (
        <ConfirmModal
          title="Start a fresh invitation?"
          message="This clears the current unsaved draft on this device so you can start over from step 1."
          confirmLabel="Start over"
          destructive
          onConfirm={handleResetDraft}
          onCancel={() => setConfirmResetOpen(false)}
        />
      )}

      {dialog && <AppNotice title={dialog.title} message={dialog.message} onClose={() => setDialog(null)} />}
    </div>
  );
};

function StationeryPreviewCard({
  eyebrow,
  headline,
  monogram,
  dateLabel,
  venue,
  address,
  paper,
  ink,
  accent,
  fontClass,
}: {
  eyebrow: string;
  headline: string;
  monogram: string;
  dateLabel: string;
  venue: string;
  address?: string;
  paper: string;
  ink: string;
  accent: string;
  fontClass: string;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-black/10 p-7 sm:p-8 transition-[background,color,box-shadow] duration-300 shadow-[0_24px_60px_-28px_rgba(28,24,38,0.28)]"
      style={{ background: paper, color: ink }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-2xl border"
        style={{ borderColor: hexToRgba(accent, 0.35) }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[15px] rounded-[14px] border"
        style={{ borderColor: hexToRgba(accent, 0.16) }}
      />

      <div className="relative z-10 flex items-center justify-between gap-3 pb-5 border-b" style={{ borderColor: hexToRgba(ink, 0.12) }}>
        <span className="font-arbitra-label text-[10px]" style={{ color: accent }}>
          {eyebrow}
        </span>
        {monogram && (
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${fontClass}`}
            style={{ borderColor: hexToRgba(accent, 0.5), color: accent }}
          >
            {monogram}
          </span>
        )}
      </div>

      <div className="relative z-10 py-9 text-center">
        <p className={`text-3xl sm:text-4xl leading-tight tracking-tight text-balance ${fontClass}`}>
          {headline}
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5" aria-hidden="true">
          <span className="h-px w-8" style={{ backgroundColor: hexToRgba(accent, 0.45) }} />
          <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: accent }} />
          <span className="h-px w-8" style={{ backgroundColor: hexToRgba(accent, 0.45) }} />
        </div>
      </div>

      <div className="relative z-10 pt-4 border-t text-center space-y-1 text-xs" style={{ borderColor: hexToRgba(ink, 0.12) }}>
        <p className="font-medium">{dateLabel || 'Date to be chosen'}</p>
        {venue.trim() && <p className="font-medium opacity-90">{venue}</p>}
        {address?.trim() && <p className="text-[11px] opacity-70 truncate">{address}</p>}
      </div>
    </div>
  );
}

function SlugStatusBadge({ status }: { status: SlugStatus }) {
  if (status === 'checking') return <InlinePaperLoader label="Checking availability…" />;
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
        <Check className="h-3.5 w-3.5" />
        <span>Available</span>
      </span>
    );
  }
  if (status === 'taken') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
        <AlertCircle className="h-3.5 w-3.5" />
        <span>Already taken</span>
      </span>
    );
  }
  if (status === 'invalid') {
    return <span className="font-semibold text-amber-700">Use 2+ lowercase letters, numbers, or hyphens</span>;
  }
  return null;
}

function withSyncedMonogram(invitation: InvitationDoc): InvitationDoc {
  const en = invitation.content.en;
  const letters = monogramFor(
    eventTypeOf(invitation),
    en.primaryNames || en.groomName,
    en.secondaryNames || en.brideName,
    en.eventTitle || ''
  );
  return {
    ...invitation,
    content: {
      en: { ...en, monogramLetters: letters },
      my: { ...invitation.content.my, monogramLetters: letters },
    },
  };
}

function LineField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  myanmar = false,
  multiline = false,
  compact = false,
  autoFocus = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  myanmar?: boolean;
  multiline?: boolean;
  compact?: boolean;
  autoFocus?: boolean;
}) {
  const isDate = type === 'date';
  const fieldId = `line-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const zawgyi = myanmar && isLikelyZawgyi(value);
  const fieldClass = `mt-1.5 w-full border-b-2 border-black/15 focus:border-[#8C54A3] bg-transparent py-2.5 outline-none transition-colors placeholder:text-black/25 ${
    isDate
      ? 'font-arbitra-body tabular-nums text-lg sm:text-xl font-medium text-[#1C1826]'
      : multiline || compact
        ? 'font-arbitra-body text-base sm:text-lg text-[#1C1826]'
        : 'font-arbitra-display text-2xl sm:text-3xl font-medium text-[#1C1826]'
  }`;
  const fieldStyle = myanmar
    ? { fontFamily: "'Noto Serif Myanmar', 'Padauk', serif", lineHeight: 1.8, fontSize: '1.35rem' }
    : { lineHeight: multiline ? 1.55 : 1.2 };
  return (
    <div className="block">
      <label htmlFor={fieldId} className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={fieldId}
          value={value}
          rows={3}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`${fieldClass} resize-none`}
          style={fieldStyle}
          lang={myanmar ? 'my' : undefined}
        />
      ) : (
        <input
          id={fieldId}
          type={type}
          value={value}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={fieldClass}
          style={fieldStyle}
          lang={myanmar ? 'my' : undefined}
        />
      )}
      {zawgyi && (
        <p className="mt-1.5 text-xs text-amber-800" role="status" aria-live="polite">
          This looks like Zawgyi encoding. Convert to Unicode (Pyidaungsu / Noto) so guests on modern phones can read it.
        </p>
      )}
    </div>
  );
}
