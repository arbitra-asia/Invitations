import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { EventType, InvitationDoc, MediaAsset } from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, PLAN_DEFINITIONS, isHexDark } from '../../utils/plans';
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
import { eventTypeOf, monogramFor, studioFieldLabels, withMirroredNames } from '../../utils/eventCopy';
import { getEditionShowcasePhoto } from '../../data/weddingStockImages';
import { EditorialPhoto } from '../invitations/EditorialPhoto';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import { FamilyShareSheet } from './FamilyShareSheet';

interface DraftStudioProps {
  user: User | null;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
}

type Extra = 'menu' | 'photo' | 'myanmar' | 'link';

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
  const [shareError, setShareError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState('');
  const [translating, setTranslating] = useState(false);
  const [extra, setExtra] = useState<Extra | null>(null);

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
  const lookDark = isHexDark(lookPalette.bg);

  useEffect(() => {
    ensureThemeFonts([lookPalette.displayFont]);
  }, [lookPalette.displayFont]);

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
    setShareError('');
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
      setShareError('The family link could not be published yet. Your draft is still saved on this phone.');
    } finally {
      setSharing(false);
    }
  };

  const publish = async () => {
    if (!user) {
      onOpenAuth();
      setNotice('Sign in to claim the page. Your draft stays on this phone.');
      return;
    }
    if (!user.emailVerified) {
      setNotice('Verify your email, then publish. The draft is still saved here.');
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
      setNotice(error instanceof Error ? error.message : 'Could not publish yet.');
      setExtra('link');
      setStep('ready');
    } finally {
      setClaiming(false);
    }
  };

  const questionIndex = QUESTION_STEPS.indexOf(step);
  const onLook = step === 'look';
  const shellStyle = onLook
    ? { background: lookPalette.gradientCss, color: lookDark ? '#F7F4EF' : lookPalette.text }
    : undefined;

  return (
    <div className="landing-shell relative min-h-screen font-arbitra-body" data-theme="light" style={shellStyle}>
      <header className="fixed top-0 inset-x-0 z-40">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <button type="button" onClick={() => onNavigate('/')} className="flex items-center gap-2 cursor-pointer">
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
            <span className="font-arbitra-display text-lg">
              Arbitra<span style={{ color: onLook ? undefined : 'rgb(var(--purple))' }}>.</span>
            </span>
          </button>
          {PREVIOUS[step] && (
            <button
              type="button"
              onClick={() => {
                setExtra(null);
                setStep(PREVIOUS[step]!);
              }}
              className="text-sm font-semibold cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
        {questionIndex >= 0 && (
          <div className="flex justify-center gap-1.5 pb-2" aria-hidden>
            {QUESTION_STEPS.map((item, index) => (
              <span
                key={item}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: index === questionIndex ? 22 : 8,
                  background: index === questionIndex ? (onLook && lookDark ? '#F7F4EF' : 'rgb(var(--purple))') : 'rgb(var(--line) / 0.22)',
                }}
              />
            ))}
          </div>
        )}
      </header>

      <main className={`mx-auto px-5 pt-28 pb-16 ${step === 'gathering' || step === 'look' || step === 'ready' ? 'max-w-3xl' : 'max-w-lg'}`}>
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
                    className="grid grid-cols-[88px_1fr] items-center gap-4 rounded-2xl p-2 text-left cursor-pointer"
                    style={{ background: selected ? 'rgb(var(--soft))' : 'transparent' }}
                  >
                    <EditorialPhoto
                      src={photo.src}
                      alt={item.label}
                      accent="#8C54A3"
                      fallbackTitle={item.label}
                      className="h-[88px] w-[88px] rounded-xl"
                      imgClassName="h-full w-full object-cover"
                    />
                    <span>
                      <span className="block font-arbitra-display text-2xl tracking-tight">{item.label}</span>
                      <span className="mt-1 block text-sm text-[rgb(var(--muted))]">{item.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={!selectedType}
              onClick={() => setStep('who')}
              className="landing-btn-primary mt-8 inline-flex w-full justify-center disabled:opacity-40"
            >
              Continue
            </button>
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
            <button type="button" onClick={() => setStep('when')} className="landing-btn-primary mt-10 inline-flex w-full justify-center">
              Continue
            </button>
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
            <button type="button" onClick={() => setStep('look')} className="landing-btn-primary mt-10 inline-flex w-full justify-center">
              Continue
            </button>
          </section>
        )}

        {step === 'look' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">Choose a look.</h1>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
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
                      }))
                    }
                    className="min-h-[148px] rounded-3xl p-5 text-left cursor-pointer"
                    style={{
                      background: palette.gradientCss,
                      color: palette.text,
                      boxShadow: active ? '0 0 0 3px #fff, 0 0 0 6px rgb(140, 84, 163)' : '0 10px 30px rgba(0,0,0,0.08)',
                    }}
                  >
                    <span className="block font-arbitra-display text-2xl tracking-tight">{meta.nameEn}</span>
                    <span className="mt-2 block text-sm opacity-80 my-prose" style={{ lineHeight: 1.6 }}>
                      {meta.nameMy}
                    </span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => setStep('ready')} className="landing-btn-primary mt-8 inline-flex w-full justify-center">
              Continue
            </button>
          </section>
        )}

        {step === 'ready' && (
          <section className="mx-auto max-w-[420px]">
            <p className="text-center font-arbitra-display text-2xl tracking-tight">{READY_TITLE[eventType]}</p>
            <div
              className="mx-auto mt-5 w-full overflow-hidden rounded-[2rem] border border-black/10 bg-white shadow-[0_30px_80px_-36px_rgba(28,24,38,0.45)]"
              style={{ height: 'min(72vh, 740px)', transform: 'translateZ(0)' }}
            >
              <div className="h-full overflow-y-auto overscroll-contain">
                <GuestInvitationView
                  previewInvitation={previewInvitation}
                  previewMedia={previewMedia}
                  skipRitual
                  watermark
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={share}
                disabled={sharing}
                className="landing-btn-secondary inline-flex justify-center disabled:opacity-50"
              >
                {sharing ? 'Preparing…' : 'Share with family'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotice('');
                  setExtra(null);
                  setStep('confirm');
                }}
                className="landing-btn-primary inline-flex justify-center"
              >
                Publish
              </button>
            </div>
            {shareError && <p className="mt-3 text-sm text-rose-700">{shareError}</p>}
            <div className="mt-3">
              <FamilyShareSheet url={shareUrl} names={previewHeadline(draft)} />
            </div>

            <button
              type="button"
              onClick={() => setExtra(extra ? null : 'menu')}
              className="mt-6 block w-full text-center text-sm font-semibold text-[rgb(var(--muted))] cursor-pointer"
            >
              {extra ? 'Done' : 'Add more'}
            </button>

            {extra === 'menu' && (
              <div className="mt-3 grid gap-2">
                {([
                  ['photo', 'A photo'],
                  ['myanmar', 'Myanmar line'],
                  ['link', 'Page link'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setExtra(id)}
                    className="min-h-[48px] rounded-2xl border border-black/10 text-sm font-semibold cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {extra === 'photo' && (
              <div className="mt-4">
                {previewMedia[0] && (
                  <img src={previewMedia.find((item) => item.kind === 'hero')?.dataUrl || previewMedia[0].dataUrl} alt="" className="mb-3 h-36 w-full rounded-2xl object-cover" />
                )}
                <label className="landing-btn-secondary inline-flex w-full justify-center cursor-pointer">
                  {media.some((item) => item.kind === 'hero') ? 'Replace photo' : 'Add a photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={(event) => addPhoto(event.target.files?.[0])} />
                </label>
              </div>
            )}

            {extra === 'myanmar' && (
              <div className="mt-4 space-y-3">
                <LineField
                  label="Myanmar line"
                  value={myanmarLine(draft)}
                  placeholder="မြန်မာလို"
                  myanmar
                  onChange={(value) => setDraft((current) => writeMyanmarLine(current, value))}
                />
                <button
                  type="button"
                  onClick={translateMyanmar}
                  disabled={translating}
                  className="text-sm font-semibold cursor-pointer disabled:opacity-50"
                  style={{ color: 'rgb(var(--purple))' }}
                >
                  {translating ? 'Translating…' : 'Translate'}
                </button>
                {notice && <p className="text-sm text-[rgb(var(--muted))]">{notice}</p>}
              </div>
            )}

            {extra === 'link' && (
              <div className="mt-4">
                <LineField
                  label="Page link"
                  value={slug}
                  placeholder={slugPlaceholder(eventType)}
                  onChange={(value) => setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                />
                {notice && <p className="mt-3 text-sm text-[rgb(var(--muted))]">{notice}</p>}
              </div>
            )}
          </section>
        )}

        {step === 'confirm' && (
          <section>
            <h1 className="font-arbitra-display text-4xl tracking-tight">Publish this page</h1>
            <p className="mt-4 text-base leading-relaxed text-[rgb(var(--muted))]">
              This page will go live on the {PLAN_DEFINITIONS[recommendation.tier].name} plan. KBZPay and Wave checkout is
              still in development, so nothing is charged.
            </p>
            <p className="mt-6 font-arbitra-display text-2xl tracking-tight">/{liveSlug}</p>
            {notice && <p className="mt-4 text-sm text-[rgb(var(--muted))]">{notice}</p>}
            <button
              type="button"
              onClick={publish}
              disabled={claiming}
              className="landing-btn-primary mt-8 inline-flex w-full justify-center disabled:opacity-50"
            >
              {claiming ? 'Publishing…' : user ? 'Publish page' : 'Sign in to publish'}
            </button>
          </section>
        )}
      </main>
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  myanmar?: boolean;
}) {
  return (
    <label className="block">
      <span className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full border-b border-black/15 bg-transparent py-3 font-arbitra-display text-3xl outline-none placeholder:text-black/25"
        style={myanmar ? { fontFamily: "'Noto Serif Myanmar', 'Padauk', serif", lineHeight: 1.8, fontSize: '1.7rem' } : { lineHeight: 1.15 }}
      />
    </label>
  );
}
