import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { User } from 'firebase/auth';
import { EventType, InvitationDoc, MediaAsset, VisibleSections } from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, PLAN_DEFINITIONS, formatMmk, getDisplayFontClass } from '../../utils/plans';
import { fitInvitationToPlan, photoCountOf, recommendPlan, signalsFromInvitation } from '../../utils/recommendPlan';
import {
  DraftStep,
  loadDraftJson,
  loadDraftMedia,
  loadDraftStep,
  LocalMedia,
  saveDraftJson,
  saveDraftMedia,
  saveDraftStep,
  clearDraftStore,
} from '../../utils/draftStore';
import {
  applyOccasion,
  applyWhen,
  dateInputValue,
  slugPlaceholder,
  suggestSlug,
  withPreviewFallbacks,
  previewHeadline,
} from '../../utils/blankDraft';
import { compressImageToWebP } from '../../utils/media';
import { ensureThemeFonts } from '../../utils/themeFonts';
import { recordAnalyticsEvent } from '../../utils/analytics';
import { claimDraftInvitation, publishFamilyPreview } from '../../services/firestoreService';
import { eventTypeOf, monogramFor, resolveEventCopy, studioFieldLabels, withMirroredNames } from '../../utils/eventCopy';
import { userFacingError } from '../../utils/userFacingError';
import { LookControls } from './LookControls';
import { getEditionShowcasePhoto } from '../../data/weddingStockImages';
import { EditorialPhoto } from '../invitations/EditorialPhoto';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import { FamilyShareSheet } from './FamilyShareSheet';
import { AppNotice } from '../AppNotice';
import { sendEmailVerification } from '../../firebase';

interface DraftStudioProps {
  user: User | null;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
}

type Sheet = 'words' | 'colors' | 'type' | 'sections' | 'photo' | 'myanmar' | 'link';

const SHEETS: Array<{ id: Sheet; label: string }> = [
  { id: 'words', label: 'Words' },
  { id: 'colors', label: 'Colors' },
  { id: 'type', label: 'Type' },
  { id: 'sections', label: 'Sections' },
  { id: 'photo', label: 'Photo' },
  { id: 'myanmar', label: 'Myanmar' },
  { id: 'link', label: 'Link' },
];

const SECTION_TOGGLES: Array<{ key: keyof VisibleSections; label: string }> = [
  { key: 'ourStory', label: 'Story' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'wishingWell', label: 'Wishes' },
  { key: 'gifts', label: 'Gifts' },
  { key: 'music', label: 'Music' },
  { key: 'dressCode', label: 'Dress' },
];

const QUESTION_STEPS: DraftStep[] = ['gathering', 'who', 'when', 'look'];

const OCCASIONS: Array<{ type: EventType; label: string; blurb: string; photo: string }> = [
  {
    type: 'wedding',
    label: 'Wedding',
    blurb: 'Bilingual invites with RSVP and wishing well.',
    photo: 'shwe-maroon',
  },
  {
    type: 'birthday',
    label: 'Birthday',
    blurb: 'Warm stories, photos, and guest wishes.',
    photo: 'ivory-rosegold',
  },
  {
    type: 'party',
    label: 'Party',
    blurb: 'Share the night with a clean guest link.',
    photo: 'noir-deco',
  },
  {
    type: 'corporate',
    label: 'Corporate',
    blurb: 'Launch nights and polished guest flows.',
    photo: 'midnight-silver',
  },
  {
    type: 'general',
    label: 'Other',
    blurb: 'A title and a host, for any other gathering.',
    photo: 'emerald-champagne',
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

export const DraftStudio: React.FC<DraftStudioProps> = ({ user, onNavigate, onOpenAuth }) => {
  const [draft, setDraft] = useState<InvitationDoc>(() => loadDraftJson());
  const [step, setStep] = useState<DraftStep>(() => loadDraftStep(loadDraftJson()));
  const [selectedType, setSelectedType] = useState<EventType | null>(() => {
    const initial = loadDraftJson();
    return loadDraftStep(initial) === 'gathering' ? null : eventTypeOf(initial);
  });
  const [media, setMedia] = useState<LocalMedia[]>([]);
  const [ready, setReady] = useState(false);
  const [slug, setSlug] = useState(() => loadDraftJson().slug || '');
  const [shareUrl, setShareUrl] = useState('');
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState('');
  const [translating, setTranslating] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadDraftMedia().then((stored) => {
      if (!cancelled) {
        setMedia(stored);
        setReady(true);
      }
    });
    recordAnalyticsEvent('draft_started');
    return () => {
      cancelled = true;
    };
  }, []);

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
    window.scrollTo(0, 0);
  }, [step]);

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

  const previewInvitation = useMemo(
    () => withPreviewFallbacks({ ...draft, slug: (slug.trim() || suggestSlug(draft)).toLowerCase() }),
    [draft, slug]
  );

  const eventType = eventTypeOf(draft);
  const labels = studioFieldLabels(eventType);
  const liveSlug = (slug.trim() || suggestSlug(draft)).toLowerCase();
  const recommendation = useMemo(
    () => recommendPlan(signalsFromInvitation({ ...draft, slug: liveSlug }, photoCountOf(media.map((item) => item.kind)))),
    [draft, media, liveSlug]
  );
  const lookId = DESIGN_IDS.includes(draft.designId as (typeof DESIGN_IDS)[number])
    ? (draft.designId as (typeof DESIGN_IDS)[number])
    : 'shwe-maroon';
  const lookPalette = DESIGN_CATALOG[lookId].palettes[0];

  useEffect(() => {
    ensureThemeFonts([draft.displayFont || lookPalette.displayFont]);
  }, [lookPalette.displayFont, draft.displayFont]);

  const chooseOccasion = (type: EventType) => {
    setSelectedType(type);
    setDraft((current) => applyOccasion(current, type));
  };

  const patchEnglish = (patch: Parameters<typeof withMirroredNames>[1]) => {
    setDraft((current) => withSyncedMonogram({
      ...current,
      content: {
        ...current.content,
        en: withMirroredNames(current.content.en, patch),
      },
    }));
  };

  const translateMyanmar = async () => {
    const copy = draft.content.en;
    const source =
      eventType === 'wedding'
        ? [copy.primaryNames || copy.groomName, copy.secondaryNames || copy.brideName].filter(Boolean).join(' and ')
        : eventType === 'birthday'
          ? copy.primaryNames || copy.groomName
          : copy.eventTitle || copy.primaryNames || copy.groomName;
    if (!source.trim()) return;
    setTranslating(true);
    setNotice('');
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
    const dataUrl = await compressImageToWebP(file);
    const blob = await (await fetch(dataUrl)).blob();
    setMedia((current) => {
      const rest = current.filter((item) => item.kind !== 'hero');
      return [
        { id: `local_${Date.now()}`, kind: 'hero', caption: '', sortOrder: 0, blob },
        ...rest.map((item, index) => ({ ...item, sortOrder: index + 1 })),
      ];
    });
  };

  const share = async () => {
    setSharing(true);
    setDialog(null);
    try {
      const hero = media.find((item) => item.kind === 'hero') || media[0];
      const cover = hero ? await blobToDataUrl(hero.blob) : '';
      const token = await publishFamilyPreview(
        withPreviewFallbacks({ ...draft, slug: liveSlug }),
        cover.slice(0, 80000)
      );
      setShareUrl(`${window.location.origin}/p/${token}`);
      recordAnalyticsEvent('preview_shared', recommendation.tier);
    } catch {
      setDialog({
        title: 'Could not share',
        message: 'The family link could not be published yet. Your draft is still saved on this phone.',
      });
    } finally {
      setSharing(false);
    }
  };

  const publish = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!user.emailVerified) {
      try {
        await sendEmailVerification(user);
      } catch {
        /* The inbox message may already be waiting. */
      }
      setDialog({
        title: 'Check your email',
        message: `Open the verification link sent to ${user.email} before publishing. Check spam if it is not in the inbox. The draft stays on this phone.`,
      });
      return;
    }
    const tier = recommendation.tier;
    const fitted = fitInvitationToPlan({ ...draft, slug: liveSlug, plan: tier }, tier);
    const cap = tier === 'premium' ? 30 : tier === 'standard' ? 12 : 3;
    const photos = media.filter((item) => ['hero', 'groom', 'bride', 'gallery'].includes(item.kind)).slice(0, cap);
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
        user,
        invitation: { ...fitted, slug: liveSlug },
        media: uploaded,
      });
      await clearDraftStore();
      recordAnalyticsEvent('claim_submitted', tier);
      onNavigate(`/dashboard?inv=${result.invitationId}`);
    } catch (error) {
      setDialog({
        title: 'Could not publish',
        message: userFacingError(error, 'Could not publish yet. The draft is still saved on this phone.'),
      });
    } finally {
      setClaiming(false);
    }
  };

  const questionIndex = QUESTION_STEPS.indexOf(step);
  const advance = () => {
    if (step === 'gathering') {
      if (!selectedType) return;
      setStep('who');
      return;
    }
    if (step === 'who') setStep('when');
    else if (step === 'when') setStep('look');
    else if (step === 'look') setStep('ready');
  };
  const sampleCopy = resolveEventCopy(withPreviewFallbacks(draft), 'en');
  const sampleFont = draft.displayFont || lookPalette.displayFont;
  const samplePaper = draft.customSurfaceColors?.bg || lookPalette.bg;
  const sampleInk = draft.customSurfaceColors?.text || lookPalette.text;
  const sampleAccent = draft.customAccentColor || lookPalette.accent;

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body" data-theme="light">
      <header className="fixed top-0 inset-x-0 z-40">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <button type="button" onClick={() => onNavigate('/')} className="flex items-center gap-2 cursor-pointer">
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
            <span className="font-arbitra-display text-lg">
              Arbitra<span style={{ color: 'rgb(var(--purple))' }}>.</span>
            </span>
          </button>
          <div className="flex items-center gap-4">
            {!user && (
              <button type="button" onClick={onOpenAuth} className="text-sm font-semibold cursor-pointer">
                Sign in
              </button>
            )}
            {PREVIOUS[step] && (
              <button
                type="button"
                onClick={() => {
                  setSheet(null);
                  setStep(PREVIOUS[step]!);
                }}
                className="text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
            )}
          </div>
        </div>
        {questionIndex >= 0 && (
          <div className="flex justify-center gap-1.5 pb-2" aria-hidden>
            {QUESTION_STEPS.map((item, index) => (
              <span
                key={item}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: index === questionIndex ? 22 : 8,
                  background: index === questionIndex ? 'rgb(var(--purple))' : 'rgb(var(--line) / 0.22)',
                }}
              />
            ))}
          </div>
        )}
      </header>

      <main className={`mx-auto px-5 pt-24 pb-36 ${step === 'gathering' || step === 'look' ? 'max-w-3xl' : 'max-w-lg'} ${step === 'ready' ? 'max-w-3xl px-0 sm:px-5' : ''}`}>
        <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
        {step === 'gathering' && (
          <section>
            <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Create</p>
            <h1 className="mt-2 font-arbitra-display text-4xl tracking-tight">What are you inviting people to?</h1>
            <div className="mt-8 grid gap-2">
              {OCCASIONS.map((item) => {
                const photo = getEditionShowcasePhoto(item.photo);
                const selected = selectedType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => chooseOccasion(item.type)}
                    className="grid grid-cols-[72px_1fr] items-center gap-3 rounded-2xl p-2 text-left cursor-pointer transition-transform duration-200 active:scale-[0.985]"
                    style={{ background: selected ? 'rgb(var(--soft))' : 'transparent' }}
                  >
                    <EditorialPhoto
                      src={photo.src}
                      alt={item.label}
                      accent="#8C54A3"
                      fallbackTitle={item.label}
                      className="h-[72px] w-[72px] rounded-xl"
                      imgClassName="h-full w-full object-cover"
                    />
                    <span>
                      <span className="block font-arbitra-display text-xl tracking-tight">{item.label}</span>
                      <span className="mt-1 block text-sm text-[rgb(var(--muted))]">{item.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 'who' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">{whoHeadline(eventType)}</h1>
            <div className="mt-8 space-y-8">
              {eventType === 'wedding' && (
                <>
                  <LineField
                    label={labels.primaryEn}
                    value={draft.content.en.primaryNames || draft.content.en.groomName}
                    placeholder="First name"
                    onChange={(value) => patchEnglish({ primaryNames: value })}
                  />
                  <LineField
                    label={labels.secondaryEn}
                    value={draft.content.en.secondaryNames || draft.content.en.brideName}
                    placeholder="First name"
                    onChange={(value) => patchEnglish({ secondaryNames: value })}
                  />
                </>
              )}
              {eventType === 'birthday' && (
                <LineField
                  label={labels.primaryEn}
                  value={draft.content.en.primaryNames || draft.content.en.groomName}
                  placeholder="Their name"
                  onChange={(value) => patchEnglish({ primaryNames: value })}
                />
              )}
              {eventType !== 'wedding' && eventType !== 'birthday' && (
                <>
                  <LineField
                    label={labels.titleEn}
                    value={draft.content.en.eventTitle || ''}
                    placeholder={eventType === 'corporate' ? 'Launch night' : 'The gathering'}
                    onChange={(value) =>
                      setDraft((current) =>
                        withSyncedMonogram({
                          ...current,
                          content: {
                            ...current.content,
                            en: { ...current.content.en, eventTitle: value },
                          },
                        })
                      )
                    }
                  />
                  <LineField
                    label={labels.hostEn}
                    value={draft.content.en.hostNames || ''}
                    placeholder="Who is hosting"
                    onChange={(value) => patchEnglish({ hostNames: value })}
                  />
                </>
              )}
            </div>
          </section>
        )}

        {step === 'when' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">When and where?</h1>
            <div className="mt-8 space-y-8">
              <LineField
                label="Date"
                type="date"
                value={dateInputValue(draft)}
                placeholder=""
                onChange={(value) =>
                  setDraft((current) => applyWhen(current, value, current.events[0]?.venueEn || ''))
                }
              />
              <LineField
                label="Venue"
                value={draft.events[0]?.venueEn || ''}
                placeholder="Yangon"
                onChange={(value) =>
                  setDraft((current) => applyWhen(current, dateInputValue(current), value))
                }
              />
            </div>
          </section>
        )}

        {step === 'look' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">Make the look yours.</h1>
            <p className="mt-2 text-sm text-[rgb(var(--muted))]">Start from an edition, then change the colors and type.</p>
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {DESIGN_IDS.map((id) => {
                const meta = DESIGN_CATALOG[id];
                const palette = meta.palettes[0];
                const active = lookId === id;
                return (
                  <button
                    key={id}
                    type="button"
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
                    className="w-36 shrink-0 rounded-2xl p-3 text-left cursor-pointer transition-transform duration-200 active:scale-[0.97]"
                    style={{
                      background: palette.gradientCss,
                      color: palette.text,
                      transform: active ? 'translateY(-2px)' : undefined,
                      boxShadow: active ? '0 0 0 2px white, 0 0 0 4px #8C54A3' : '0 8px 20px rgba(0,0,0,0.08)',
                    }}
                  >
                    <span className="block text-sm font-semibold leading-snug">{meta.nameEn.split(' & ')[0]}</span>
                  </button>
                );
              })}
            </div>
            <div
              className={`mt-5 rounded-3xl px-5 py-6 transition-[background,color,box-shadow] duration-300 ${getDisplayFontClass(sampleFont)}`}
              style={{ background: samplePaper, color: sampleInk, boxShadow: `inset 0 4px 0 ${sampleAccent}` }}
            >
              <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: sampleAccent }}>
                {sampleCopy.ritualEyebrow}
              </p>
              <p className="mt-2 text-4xl leading-tight">{sampleCopy.headline}</p>
            </div>
            <div className="mt-6">
              <LookControls invitation={draft} onChange={setDraft} />
            </div>
          </section>
        )}

        {step === 'ready' && (
          <section>
            <p className="px-5 text-center font-arbitra-display text-2xl tracking-tight sm:px-0">{READY_TITLE[eventType]}</p>
            <div className="relative mx-3 mt-4 [transform:translateZ(0)] sm:mx-0 lg:mx-auto lg:h-[min(68vh,720px)] lg:max-w-[420px] lg:overflow-hidden lg:rounded-[2rem] lg:border lg:border-black/10 lg:bg-white lg:shadow-[0_30px_80px_-36px_rgba(28,24,38,0.45)]">
              <div className="lg:h-full lg:overflow-y-auto lg:overscroll-contain">
                <GuestInvitationView
                  previewInvitation={previewInvitation}
                  previewMedia={previewMedia}
                  skipRitual
                  watermark
                />
              </div>
            </div>
            {shareUrl && (
              <div className="mt-3 px-5">
                <FamilyShareSheet url={shareUrl} names={previewHeadline(draft)} />
              </div>
            )}
          </section>
        )}

        {step === 'confirm' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">Checkout</h1>
            <p className="mt-3 text-sm leading-relaxed text-[rgb(var(--muted))]">
              KBZPay and Wave are not connected yet. The page goes live now, and nothing is charged.
            </p>
            <div className="mt-6 rounded-3xl border border-black/10 bg-white p-5">
              <p className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">Recommended plan</p>
              <p className="mt-2 font-arbitra-display text-3xl tracking-tight">{PLAN_DEFINITIONS[recommendation.tier].name}</p>
              <p className="mt-3 text-sm text-[rgb(var(--muted))]">
                List price {formatMmk(PLAN_DEFINITIONS[recommendation.tier].priceMmk)}. Due today {formatMmk(0)}.
              </p>
              <p className="mt-4 font-arbitra-display text-xl">/{liveSlug}</p>
            </div>
            <button
              type="button"
              onClick={publish}
              disabled={claiming}
              className="landing-btn-primary mt-6 inline-flex w-full justify-center disabled:opacity-50"
            >
              {claiming ? 'Publishing…' : user ? 'Publish page' : 'Sign in to publish'}
            </button>
            {!user && (
              <button type="button" onClick={onOpenAuth} className="mt-3 w-full text-sm font-semibold cursor-pointer">
                Already have an account? Sign in
              </button>
            )}
          </section>
        )}
        </motion.div>
        </AnimatePresence>
      </main>

      {questionIndex >= 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 px-5 py-3 backdrop-blur">
          <button
            type="button"
            onClick={advance}
            disabled={step === 'gathering' && !selectedType}
            className="landing-btn-primary mx-auto inline-flex w-full max-w-lg justify-center disabled:opacity-40"
          >
            Continue
          </button>
        </div>
      )}

      {step === 'ready' && !sheet && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 px-3 py-3 backdrop-blur">
          <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
            <button type="button" onClick={() => setSheet('words')} className="landing-btn-secondary inline-flex justify-center px-2 text-sm">
              Customize
            </button>
            <button type="button" onClick={share} disabled={sharing} className="landing-btn-secondary inline-flex justify-center px-2 text-sm disabled:opacity-50">
              {sharing ? '…' : 'Share'}
            </button>
            <button
              type="button"
              onClick={() => {
                setNotice('');
                setSheet(null);
                setStep('confirm');
              }}
              className="landing-btn-primary inline-flex justify-center px-2 text-sm"
            >
              Publish
            </button>
          </div>
        </div>
      )}

      {step === 'ready' && sheet && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/30" onClick={() => setSheet(null)}>
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[78vh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pb-8 pt-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto flex max-w-lg items-center justify-between">
              <p className="font-arbitra-display text-2xl">Customize</p>
              <button type="button" onClick={() => setSheet(null)} className="text-sm font-semibold cursor-pointer">
                Done
              </button>
            </div>
            <div className="mx-auto mt-3 flex max-w-lg flex-wrap gap-2">
              {SHEETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSheet(item.id)}
                  className={`rounded-full px-3 py-2 text-sm font-semibold cursor-pointer transition-transform duration-200 active:scale-95 ${
                    sheet === item.id ? 'bg-[#0F2B5B] text-white' : 'bg-black/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mx-auto mt-5 max-w-lg">
              {sheet === 'words' && (
                <div className="space-y-6">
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
                    <>
                      <LineField label={labels.primaryEn} value={draft.content.en.primaryNames || draft.content.en.groomName} placeholder="First name" onChange={(value) => patchEnglish({ primaryNames: value })} />
                      <LineField label={labels.secondaryEn} value={draft.content.en.secondaryNames || draft.content.en.brideName} placeholder="First name" onChange={(value) => patchEnglish({ secondaryNames: value })} />
                    </>
                  )}
                  {eventType === 'birthday' && (
                    <LineField label={labels.primaryEn} value={draft.content.en.primaryNames || draft.content.en.groomName} placeholder="Their name" onChange={(value) => patchEnglish({ primaryNames: value })} />
                  )}
                  {eventType !== 'wedding' && eventType !== 'birthday' && (
                    <>
                      <LineField
                        label={labels.titleEn}
                        value={draft.content.en.eventTitle || ''}
                        placeholder="Title"
                        onChange={(value) =>
                          setDraft((current) =>
                            withSyncedMonogram({
                              ...current,
                              content: { ...current.content, en: { ...current.content.en, eventTitle: value } },
                            })
                          )
                        }
                      />
                      <LineField label={labels.hostEn} value={draft.content.en.hostNames || ''} placeholder="Host" onChange={(value) => patchEnglish({ hostNames: value })} />
                    </>
                  )}
                  <LineField
                    label="Story"
                    value={draft.content.en.storyText}
                    placeholder="A few lines"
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
              {sheet === 'colors' && <LookControls invitation={draft} onChange={setDraft} part="colors" />}
              {sheet === 'type' && <LookControls invitation={draft} onChange={setDraft} part="type" />}
              {sheet === 'sections' && (
                <div className="flex flex-wrap gap-2">
                  {SECTION_TOGGLES.map((toggle) => {
                    const on = draft.visibleSections[toggle.key];
                    return (
                      <button
                        key={toggle.key}
                        type="button"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            visibleSections: { ...current.visibleSections, [toggle.key]: !on },
                          }))
                        }
                        className={`min-h-[40px] rounded-full px-3 text-sm font-semibold cursor-pointer ${on ? 'bg-[#0F2B5B] text-white' : 'bg-black/5 text-black/50'}`}
                      >
                        {toggle.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {sheet === 'photo' && (
                <div>
                  {previewMedia[0] && (
                    <img src={previewMedia.find((item) => item.kind === 'hero')?.dataUrl || previewMedia[0].dataUrl} alt="" className="mb-3 h-36 w-full rounded-2xl object-cover" />
                  )}
                  <label className="landing-btn-secondary inline-flex w-full justify-center cursor-pointer">
                    {media.some((item) => item.kind === 'hero') ? 'Replace photo' : 'Add a photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => addPhoto(event.target.files?.[0])} />
                  </label>
                </div>
              )}
              {sheet === 'myanmar' && (
                <div className="space-y-3">
                  <LineField
                    label="Myanmar line"
                    value={myanmarLine(draft)}
                    placeholder="မြန်မာလို"
                    myanmar
                    onChange={(value) => setDraft((current) => writeMyanmarLine(current, value))}
                  />
                  <button type="button" onClick={translateMyanmar} disabled={translating} className="text-sm font-semibold cursor-pointer disabled:opacity-50" style={{ color: 'rgb(var(--purple))' }}>
                    {translating ? 'Translating…' : 'Translate'}
                  </button>
                  {notice && <p className="text-sm text-[rgb(var(--muted))]">{notice}</p>}
                </div>
              )}
              {sheet === 'link' && (
                <div>
                  <LineField
                    label="Page link"
                    value={slug}
                    placeholder={slugPlaceholder(eventType)}
                    onChange={(value) => setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  />
                  {notice && <p className="mt-3 text-sm text-[rgb(var(--muted))]">{notice}</p>}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
      {dialog && <AppNotice title={dialog.title} message={dialog.message} onClose={() => setDialog(null)} />}
    </div>
  );
};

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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  myanmar?: boolean;
  multiline?: boolean;
  compact?: boolean;
}) {
  const fieldClass = `mt-2 w-full border-b border-black/15 bg-transparent py-3 font-arbitra-display outline-none placeholder:text-black/25 ${
    multiline || type === 'date' || compact ? 'text-xl' : 'text-3xl'
  }`;
  const fieldStyle = myanmar
    ? { fontFamily: "'Noto Serif Myanmar', 'Padauk', serif", lineHeight: 1.8, fontSize: '1.7rem' }
    : { lineHeight: multiline ? 1.45 : 1.15 };
  return (
    <label className="block">
      <span className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">{label}</span>
      {multiline ? (
        <textarea
          value={value}
          rows={4}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`${fieldClass} resize-none`}
          style={fieldStyle}
        />
      ) : (
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={fieldClass}
          style={fieldStyle}
        />
      )}
    </label>
  );
}
