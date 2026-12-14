import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { InvitationDoc, MediaAsset, VisibleSections } from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS } from '../../utils/plans';
import { fitInvitationToPlan, photoCountOf, recommendPlan, signalsFromInvitation } from '../../utils/recommendPlan';
import { loadDraftJson, loadDraftMedia, LocalMedia, saveDraftJson, saveDraftMedia, clearDraftStore } from '../../utils/draftStore';
import { withPreviewFallbacks } from '../../utils/blankDraft';
import { compressImageToWebP } from '../../utils/media';
import { ensureThemeFonts } from '../../utils/themeFonts';
import { recordAnalyticsEvent } from '../../utils/analytics';
import { claimDraftInvitation, publishFamilyPreview } from '../../services/firestoreService';
import { GuestInvitationView } from '../invitations/GuestInvitationView';
import { PaywallGap } from './PaywallGap';
import { FamilyShareSheet } from './FamilyShareSheet';

interface DraftStudioProps {
  user: User | null;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
}

const TOGGLES: Array<{ key: keyof VisibleSections; label: string }> = [
  { key: 'ourStory', label: 'Story' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'music', label: 'Music' },
  { key: 'video', label: 'Video' },
  { key: 'wishingWell', label: 'Wishes' },
  { key: 'gifts', label: 'Gifts' },
  { key: 'lunarDate', label: 'Lunar date' },
  { key: 'tableLookup', label: 'Tables' },
];

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export const DraftStudio: React.FC<DraftStudioProps> = ({ user, onNavigate, onOpenAuth }) => {
  const [draft, setDraft] = useState<InvitationDoc>(() => loadDraftJson());
  const [media, setMedia] = useState<LocalMedia[]>([]);
  const [ready, setReady] = useState(false);
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');
  const [downgraded, setDowngraded] = useState(false);
  const [slug, setSlug] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [shareError, setShareError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState('');
  const [translating, setTranslating] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadDraftMedia().then((stored) => {
      if (!cancelled) {
        setMedia(stored);
        setSlug(loadDraftJson().slug || '');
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
      saveDraftMedia(media).catch(() => undefined);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [draft, media, slug, ready]);

  const previewUrls = useMemo(() => {
    const urls = media.map((item) => ({ id: item.id, url: URL.createObjectURL(item.blob) }));
    return urls;
  }, [media]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [previewUrls]);

  const previewMedia: MediaAsset[] = previewUrls.map((item) => {
    const source = media.find((entry) => entry.id === item.id)!;
    return {
      id: item.id,
      kind: source.kind,
      dataUrl: item.url,
      caption: source.caption,
      sortOrder: source.sortOrder,
      ownerUid: '',
    };
  });

  const recommendation = useMemo(
    () => recommendPlan(signalsFromInvitation({ ...draft, slug }, photoCountOf(media.map((item) => item.kind)))),
    [draft, media, slug]
  );

  const displayFont =
    DESIGN_CATALOG[draft.designId as keyof typeof DESIGN_CATALOG]?.palettes[0]?.displayFont || 'playfair';

  useEffect(() => {
    ensureThemeFonts([displayFont]);
  }, [displayFont]);

  const setName = (language: 'en' | 'my', which: 'groomName' | 'brideName', value: string) => {
    setDraft((current) => ({
      ...current,
      content: {
        ...current.content,
        [language]: { ...current.content[language], [which]: value },
      },
    }));
  };

  const translateName = async (which: 'groomName' | 'brideName') => {
    const source = draft.content.en[which].trim();
    if (!source) return;
    setTranslating(which);
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceLang: 'en', targetLang: 'my', text: source }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNotice(body.error || 'Translation is not available yet.');
        return;
      }
      setName('my', which, String(body.text || '').trim());
    } catch {
      setNotice('Translation is not available yet.');
    } finally {
      setTranslating('');
    }
  };

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToWebP(file);
    const blob = await (await fetch(dataUrl)).blob();
    setMedia((current) => [
      ...current,
      {
        id: `local_${Date.now()}`,
        kind: current.length === 0 ? 'hero' : 'gallery',
        caption: '',
        sortOrder: current.length,
        blob,
      },
    ]);
  };

  const share = async () => {
    setSharing(true);
    setShareError('');
    try {
      const hero = media.find((item) => item.kind === 'hero') || media[0];
      const cover = hero ? await blobToDataUrl(hero.blob) : '';
      const token = await publishFamilyPreview(withPreviewFallbacks({ ...draft, slug: slug || 'draft' }), cover.slice(0, 80000));
      setShareUrl(`${window.location.origin}/p/${token}`);
      recordAnalyticsEvent('preview_shared', downgraded ? 'basic' : recommendation.tier);
    } catch (error) {
      setShareError(
        error instanceof Error
          ? 'The family link could not be published yet. Your draft is still saved on this phone.'
          : 'The family link could not be published yet.'
      );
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
    const tier = downgraded ? 'basic' : recommendation.tier;
    const fitted = fitInvitationToPlan({ ...draft, slug, plan: tier }, tier);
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
      const result = await claimDraftInvitation({ user, invitation: fitted, media: uploaded });
      await clearDraftStore();
      recordAnalyticsEvent('claim_submitted', tier);
      onNavigate(`/dashboard?inv=${result.invitationId}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not publish yet.');
    } finally {
      setClaiming(false);
    }
  };

  const names = [draft.content.en.groomName, draft.content.en.brideName].filter(Boolean).join(' & ') || 'Your invitation';
  const previewInvitation = withPreviewFallbacks({ ...draft, slug: slug || 'draft' });

  return (
    <div className="min-h-screen bg-[#F7F8FB] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button type="button" onClick={() => onNavigate('/')} className="flex items-center gap-2 cursor-pointer">
            <img src="/assets/aistudio/arbitra-mark.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
            <span className="font-arbitra-display text-lg text-[#0F2B5B]">
              Arbitra<span className="text-[#8C54A3]">.</span>
            </span>
          </button>
          <div className="flex rounded-full bg-slate-100 p-1 text-xs font-semibold sm:hidden">
            {(['edit', 'preview'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPane(item)}
                className={`min-h-[36px] rounded-full px-4 cursor-pointer ${pane === item ? 'bg-white text-[#0F2B5B] shadow-sm' : 'text-slate-500'}`}
              >
                {item === 'edit' ? 'Edit' : 'Preview'}
              </button>
            ))}
          </div>
          <p className="hidden text-xs text-slate-400 sm:block">Saved on this phone</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className={`space-y-5 ${pane === 'preview' ? 'hidden lg:block' : ''}`}>
          <div>
            <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Draft</p>
            <h1 className="mt-1 font-arbitra-display text-3xl text-[#0F2B5B]">Build it before you pay.</h1>
          </div>

          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5">
            <Field label="Groom, English" value={draft.content.en.groomName} onChange={(value) => setName('en', 'groomName', value)} placeholder="Aung Kyaw" />
            <button type="button" className="min-h-[44px] text-sm font-semibold text-[#8C54A3] cursor-pointer" onClick={() => translateName('groomName')} disabled={translating === 'groomName'}>
              {translating === 'groomName' ? 'Translating…' : 'Translate to မြန်မာ'}
            </button>
            <Field label="သတို့သား" value={draft.content.my.groomName} onChange={(value) => setName('my', 'groomName', value)} placeholder="အောင်ကျော်" />
            <Field label="Bride, English" value={draft.content.en.brideName} onChange={(value) => setName('en', 'brideName', value)} placeholder="May Thu" />
            <button type="button" className="min-h-[44px] text-sm font-semibold text-[#8C54A3] cursor-pointer" onClick={() => translateName('brideName')} disabled={translating === 'brideName'}>
              {translating === 'brideName' ? 'Translating…' : 'Translate to မြန်မာ'}
            </button>
            <Field label="သတို့သမီး" value={draft.content.my.brideName} onChange={(value) => setName('my', 'brideName', value)} placeholder="မေသူ" />
            <Field
              label="Date line"
              value={draft.content.en.weddingDateLabel}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  content: { ...current.content, en: { ...current.content.en, weddingDateLabel: value } },
                }))
              }
              placeholder="Sunday, 20 December 2026"
            />
            <Field
              label="Venue"
              value={draft.events[0]?.venueEn || ''}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  events: current.events.map((event, index) => (index === 0 ? { ...event, venueEn: value, venueMy: event.venueMy || value } : event)),
                }))
              }
              placeholder="Yangon"
            />
          </section>

          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Edition</p>
            <div className="grid grid-cols-1 gap-2">
              {DESIGN_IDS.map((id) => {
                const meta = DESIGN_CATALOG[id];
                const active = draft.designId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        designId: id,
                        paletteId: meta.palettes[0].id,
                        customAccentColor: '',
                      }))
                    }
                    className={`rounded-2xl border px-3 py-3 text-left cursor-pointer ${active ? 'border-[#0F2B5B] bg-[#F7F8FB]' : 'border-slate-200'}`}
                  >
                    <span className="block text-sm font-semibold text-[#0F2B5B]">{meta.nameEn}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 my-prose" style={{ lineHeight: 1.6 }}>
                      {meta.nameMy}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">On the card</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TOGGLES.map((toggle) => {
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
                    className={`min-h-[40px] rounded-full px-3 text-xs font-semibold cursor-pointer ${on ? 'bg-[#0F2B5B] text-white' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {toggle.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Photos</p>
              <label className="min-h-[40px] cursor-pointer rounded-full border border-slate-200 px-3 text-xs font-semibold text-[#0F2B5B] inline-flex items-center">
                Add
                <input type="file" accept="image/*" className="hidden" onChange={(event) => addPhoto(event.target.files?.[0])} />
              </label>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {previewMedia.map((item) => (
                <img key={item.id} src={item.dataUrl} alt="" loading="lazy" className="h-20 w-full rounded-xl object-cover" />
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-[#FFFBF7] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Myanmar script check</p>
            <p className="mt-3 text-2xl text-[#2A1A16] my-prose" style={{ fontFamily: "'Noto Serif Myanmar', 'Padauk', serif", lineHeight: 1.8 }}>
              ဦးမြင့်သန်း
              <br />
              ဒေါ်ခင်ခင်လှိုင်
            </p>
            <p className="mt-2 text-xs text-slate-500">Stacked marks should stay inside the line, not clipped.</p>
          </section>

          <FamilyShareSheet url={shareUrl} names={names} busy={sharing} error={shareError} onCreate={share} />
          <PaywallGap
            recommendation={recommendation}
            downgraded={downgraded}
            onDowngrade={() => setDowngraded(true)}
            onKeepRecommended={() => setDowngraded(false)}
          />

          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5">
            <label className="block text-xs font-medium text-slate-500">
              Page link
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="aung-and-may"
                className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm"
              />
            </label>
            <button
              type="button"
              onClick={publish}
              disabled={claiming}
              className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-[#8C54A3] to-[#088296] text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {claiming ? 'Publishing…' : 'Publish page'}
            </button>
            {notice && <p className="text-sm text-slate-600">{notice}</p>}
          </section>
        </div>

        <div className={`relative lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-auto min-h-[70vh] rounded-[1.75rem] border border-slate-200 bg-white ${pane === 'edit' ? 'hidden lg:block' : ''}`}>
          <GuestInvitationView
            previewInvitation={previewInvitation}
            previewMedia={previewMedia}
            skipRitual
            watermark
          />
        </div>
      </main>
    </div>
  );
};

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block text-xs font-medium text-slate-500">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm text-slate-900 my-prose"
        style={{ lineHeight: 1.6 }}
      />
    </label>
  );
}
