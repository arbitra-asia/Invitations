import React, { lazy, Suspense, useEffect, useState } from 'react';
import {
  BuiltinDesignId,
  DesignTemplate,
  GuestRecord,
  InvitationDoc,
  Language,
  MediaAsset,
  WishEntry,
} from '../../types/invitation';
import { DESIGN_CATALOG, DESIGN_IDS, getEffectivePalette } from '../../utils/plans';
import { applyPlanMask } from '../../utils/planMask';
import { ensureThemeFonts } from '../../utils/themeFonts';
import { fetchFamilyPreview } from '../../services/firestoreService';
import { DraftWatermark } from '../draft/DraftWatermark';
import { resolveEventCopy } from '../../utils/eventCopy';
import { DEMO_GUESTS, DEMO_WISHES, getDemoBySlug } from '../../data/demoInvitations';
import {
  fetchDesignById,
  fetchPublicInvitationBundles,
  resolveInvitationBySlug,
} from '../../services/firestoreService';
import { KanotePatternBorder } from './KanotePatternBorder';
import { OpeningRitual } from './OpeningRituals';
import { ThemeRenderProps } from './themes/ThemeProps';

const ShweMaroonTheme = lazy(() => import('./themes/ShweMaroonTheme'));
const EmeraldChampagneTheme = lazy(() => import('./themes/EmeraldChampagneTheme'));
const MidnightSilverTheme = lazy(() => import('./themes/MidnightSilverTheme'));
const IvoryRoseGoldTheme = lazy(() => import('./themes/IvoryRoseGoldTheme'));
const NoirDecoTheme = lazy(() => import('./themes/NoirDecoTheme'));
const DynamicEditorialTheme = lazy(() => import('./themes/DynamicEditorialTheme'));

const THEME_MAP: Record<BuiltinDesignId, React.LazyExoticComponent<React.ComponentType<ThemeRenderProps>>> = {
  'shwe-maroon': ShweMaroonTheme,
  'emerald-champagne': EmeraldChampagneTheme,
  'midnight-silver': MidnightSilverTheme,
  'ivory-rosegold': IvoryRoseGoldTheme,
  'noir-deco': NoirDecoTheme,
};

const SilkSkeletonLoader: React.FC<{ bg?: string; label?: string }> = ({
  bg = 'linear-gradient(145deg, #F7E6CA 0%, #EBD0A7 52%, #D9B27D 100%)',
  label = 'Preparing invitation...',
}) => (
  <div
    className="min-h-screen flex items-center justify-center p-6"
    style={{ background: bg }}
  >
    <div
      className="max-w-lg w-full border rounded-md p-8 sm:p-10 card-3d-soft space-y-6 text-center"
      style={{
        background: '#FFFBF7',
        borderColor: 'rgba(201, 138, 123, 0.28)',
        boxShadow: '0 16px 36px -22px rgba(28,24,38,0.16)',
      }}
    >
      <div className="mx-auto w-20 h-20 rounded-full silk-skeleton border border-[#C98A7B]/25" />
      <div className="space-y-3">
        <div className="h-3 w-36 mx-auto rounded silk-skeleton" />
        <div className="h-8 w-64 mx-auto rounded silk-skeleton" />
        <div className="h-4 w-48 mx-auto rounded silk-skeleton" />
      </div>
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#C98A7B]/15">
        <div className="h-16 rounded silk-skeleton" />
        <div className="h-16 rounded silk-skeleton" />
      </div>
      <p className="text-xs font-semibold tracking-wider uppercase text-[#6B5048]">
        {label}
      </p>
    </div>
  </div>
);

interface GuestInvitationViewProps {
  slug?: string;
  guestCode?: string;
  previewToken?: string;
  previewInvitation?: InvitationDoc;
  previewMedia?: MediaAsset[];
  previewDesignId?: string;
  previewDesignTemplates?: DesignTemplate[];
  skipRitual?: boolean;
  watermark?: boolean;
  onNavigateHome?: () => void;
}

export const GuestInvitationView: React.FC<GuestInvitationViewProps> = ({
  slug,
  guestCode,
  previewToken,
  previewInvitation,
  previewMedia,
  previewDesignId,
  previewDesignTemplates = [],
  skipRitual = false,
  watermark = false,
  onNavigateHome,
}) => {
  const [invitation, setInvitation] = useState<InvitationDoc | null>(previewInvitation || null);
  const [statusReason, setStatusReason] = useState<'not-found' | 'paused' | 'expired' | null>(null);
  const [loading, setLoading] = useState(!previewInvitation);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [media, setMedia] = useState<MediaAsset[]>(previewMedia || []);
  const [wishes, setWishes] = useState<WishEntry[]>([]);
  const [matchedGuest, setMatchedGuest] = useState<GuestRecord | null>(null);
  const [publicGuests, setPublicGuests] = useState<GuestRecord[]>([]);
  const [customDesign, setCustomDesign] = useState<DesignTemplate | null>(null);
  const [customDesignStatus, setCustomDesignStatus] = useState<'idle' | 'loading' | 'ready' | 'missing'>('idle');

  const [language, setLanguage] = useState<Language>('en');
  const [ritualDone, setRitualDone] = useState(skipRitual);
  const [showWatermark, setShowWatermark] = useState(watermark);

  useEffect(() => {
    let cancelled = false;
    if (previewInvitation) {
      setInvitation(previewInvitation);
      setMedia(previewMedia || []);
      setWishes(watermark ? [] : DEMO_WISHES);
      setIsDemoMode(true);
      setShowWatermark(watermark);
      setLoading(false);
      return;
    }

    if (previewToken) {
      fetchFamilyPreview(previewToken).then((preview) => {
        if (cancelled) return;
        if (!preview) {
          setInvitation(null);
          setStatusReason('not-found');
          setLoading(false);
          return;
        }
        const cover = preview.coverDataUrl
          ? [{
              id: 'cover',
              kind: 'hero' as const,
              dataUrl: preview.coverDataUrl,
              caption: '',
              sortOrder: 0,
              ownerUid: '',
            }]
          : [];
        setInvitation(preview.invitation);
        setMedia(cover);
        setShowWatermark(true);
        setIsDemoMode(true);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    if (!slug) {
      setLoading(false);
      setStatusReason('not-found');
      return;
    }

    setLoading(true);
    setStatusReason(null);

    (async () => {
      // Catalog showcase demos always use local tokens so palette redesigns stay in sync
      // (Firestore seeds can lag behind with old customAccentColor values).
      const demo = getDemoBySlug(slug);
      if (demo) {
        const catalogPaletteId =
          DESIGN_CATALOG[previewDesignId as BuiltinDesignId]?.palettes?.[0]?.id ||
          `${previewDesignId}-primary`;
        const overriddenDemo = previewDesignId
          ? {
              ...demo,
              designId: previewDesignId,
              paletteId: catalogPaletteId,
              customAccentColor: '',
              customSurfaceColors: undefined,
            }
          : demo;
        setInvitation(overriddenDemo);
        setIsDemoMode(true);
        setMedia([]);
        setWishes(DEMO_WISHES);
        setPublicGuests(DEMO_GUESTS);
        if (guestCode) {
          const found = DEMO_GUESTS.find((g) => g.guestCode === guestCode.trim().toLowerCase()) || null;
          setMatchedGuest(found);
        } else {
          setMatchedGuest(null);
        }
        setLoading(false);
        return;
      }

      const resolved = await resolveInvitationBySlug(slug);
      if (cancelled) return;

      if (resolved.invitation) {
        const inv = resolved.invitation;
        setIsDemoMode(false);
        const bundles = await fetchPublicInvitationBundles(inv.id, guestCode);
        if (cancelled) return;
        const masked = applyPlanMask(inv, bundles.media);
        setInvitation(masked.invitation);
        setMedia(masked.media);
        setWishes(bundles.wishes);
        setMatchedGuest(bundles.matchedGuest);
        setPublicGuests(bundles.publicGuests);
        setLoading(false);
        return;
      }

      setInvitation(null);
      setStatusReason(resolved.statusReason || 'not-found');
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, guestCode, previewInvitation, previewMedia, previewDesignId, previewToken, watermark]);

  useEffect(() => {
    if (!showWatermark) return;
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
    return () => {
      robots?.setAttribute('content', 'index, follow');
    };
  }, [showWatermark]);

  useEffect(() => {
    const designId = invitation?.designId;
    const isBuiltin = Boolean(designId && DESIGN_IDS.includes(designId as BuiltinDesignId));
    const builtinPalette = isBuiltin
      ? DESIGN_CATALOG[designId as BuiltinDesignId].palettes[0]
      : undefined;
    const displayFont = invitation?.displayFont || customDesign?.displayFont || builtinPalette?.displayFont;
    const bodyFont = customDesign?.bodyFont || builtinPalette?.bodyFont || 'dm-sans';
    ensureThemeFonts([displayFont || '', bodyFont].filter(Boolean));
  }, [invitation?.designId, invitation?.displayFont, customDesign?.displayFont, customDesign?.bodyFont]);

  const effectiveDesignId =
    previewDesignId && previewInvitation
      ? previewDesignId
      : invitation?.designId || 'shwe-maroon';

  // Fetch custom Admin design template from Firestore whenever designId is outside the 5 built-ins
  useEffect(() => {
    const inPreview = previewDesignTemplates.find((d) => d.id === effectiveDesignId);
    if (inPreview) {
      setCustomDesign(inPreview);
      setCustomDesignStatus('ready');
      return;
    }
    if (DESIGN_IDS.includes(effectiveDesignId as BuiltinDesignId)) {
      setCustomDesign(null);
      setCustomDesignStatus('idle');
      return;
    }
    let cancelled = false;
    setCustomDesignStatus('loading');
    fetchDesignById(effectiveDesignId)
      .then((tpl) => {
        if (cancelled) return;
        if (tpl) {
          setCustomDesign(tpl);
          setCustomDesignStatus('ready');
        } else {
          setCustomDesign(null);
          setCustomDesignStatus('missing');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCustomDesign(null);
          setCustomDesignStatus('missing');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveDesignId, previewDesignTemplates]);

  if (loading || customDesignStatus === 'loading') {
    return <SilkSkeletonLoader />;
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-8 card-3d-soft">
          <h1 className="text-xl font-semibold text-[#0F2B5B]">
            {statusReason === 'paused'
              ? 'Invitation Currently Paused'
              : statusReason === 'expired'
              ? 'Invitation Link Removed'
              : 'Invitation Not Found'}
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {statusReason === 'paused'
              ? 'This invitation is temporarily paused by the host or studio administrator.'
              : statusReason === 'expired'
              ? 'This event has concluded and the invitation link has been removed following our 15–20 day post-event retention window.'
              : 'Please double-check the invitation link shared with you.'}
          </p>
          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="mt-6 px-5 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-medium hover:bg-[#173A78] cursor-pointer"
            >
              Return to Invitations By Arbitra
            </button>
          )}
        </div>
      </div>
    );
  }

  const combinedTemplates = customDesign
    ? [customDesign, ...previewDesignTemplates.filter((d) => d.id !== customDesign.id)]
    : previewDesignTemplates;

  const resolvedDesignId = customDesignStatus === 'missing' ? 'shwe-maroon' : effectiveDesignId;
  const palette = {
    ...getEffectivePalette(
      resolvedDesignId,
      customDesignStatus === 'missing' ? 'silk-garnet' : invitation.paletteId,
      invitation.customAccentColor,
      invitation.customSurfaceColors,
      combinedTemplates
    ),
    ...(invitation.displayFont ? { displayFont: invitation.displayFont } : {}),
  };

  const builtinTheme = THEME_MAP[resolvedDesignId as BuiltinDesignId];
  const ritualCopy = resolveEventCopy(invitation, language, {
    titles: palette.presentation?.titles,
    monogramMode: palette.presentation?.monogramMode,
  });

  return (
    <div className="relative min-h-screen">
      {customDesignStatus === 'missing' && (
        <div className="relative z-30 border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-950 no-print">
          Custom edition template <span className="font-mono">{effectiveDesignId}</span> is unavailable — showing fallback stationery.
        </div>
      )}
      {!ritualDone && (
        <OpeningRitual
          designId={resolvedDesignId}
          palette={palette}
          monogram={ritualCopy.monogram}
          coupleNames={ritualCopy.headline}
          weddingDate={ritualCopy.dateLabel}
          eyebrow={ritualCopy.ritualEyebrow}
          intensity={palette.presentation?.ritualIntensity}
          language={language}
          guestGreetingName={matchedGuest?.name}
          onComplete={() => setRitualDone(true)}
        />
      )}

      {isDemoMode && !previewInvitation && onNavigateHome && (
        <div
          className="relative z-30 text-[10px] sm:text-xs px-4 py-2.5 flex items-center justify-between gap-4 no-print border-b"
          style={{
            background: '#E7E0D5',
            color: '#5C554F',
            borderColor: 'rgba(184, 151, 88, 0.35)',
          }}
        >
          <span className="truncate tracking-[0.12em] uppercase">
            Showcase · {customDesign ? customDesign.nameEn : invitation.slug}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setRitualDone(false)}
              className="underline underline-offset-2 hover:opacity-70 cursor-pointer whitespace-nowrap"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="tracking-[0.14em] uppercase hover:opacity-70 cursor-pointer whitespace-nowrap"
              style={{ color: '#8F7139' }}
            >
              Catalogue
            </button>
          </div>
        </div>
      )}

      <div className="relative">
        {/* Defer Kanote motion until the opening veil finishes */}
        {ritualDone && (
          <KanotePatternBorder
            mode={palette.kanoteBorderMode}
            patternId={palette.kanotePatternId}
            accent={palette.accent}
            secondary={palette.accentSecondary}
            customSvg={palette.customSvg}
            className="z-20 pointer-events-none"
          />
        )}

        <Suspense
          fallback={<SilkSkeletonLoader bg={palette.gradientCss || palette.bg} label="Loading stationery layout..." />}
        >
          {builtinTheme ? (
            React.createElement(builtinTheme, {
              invitation,
              palette,
              language,
              onLanguageChange: setLanguage,
              media,
              wishes,
              onWishAdded: (w: WishEntry) => setWishes((prev) => [w, ...prev]),
              matchedGuest,
              publicGuests,
              isDemoMode,
              showEmptyFields: Boolean(previewInvitation),
              embeddedChrome: Boolean(previewInvitation || previewToken),
              ornamentsReady: ritualDone,
            })
          ) : (
            <DynamicEditorialTheme
              baseLayout={customDesign?.baseLayout || 'editorial'}
              invitation={invitation}
              palette={palette}
              language={language}
              onLanguageChange={setLanguage}
              media={media}
              wishes={wishes}
              onWishAdded={(w: WishEntry) => setWishes((prev) => [w, ...prev])}
              matchedGuest={matchedGuest}
              publicGuests={publicGuests}
              isDemoMode={isDemoMode}
              showEmptyFields={Boolean(previewInvitation)}
              embeddedChrome={Boolean(previewInvitation || previewToken)}
              ornamentsReady={ritualDone}
            />
          )}
        </Suspense>
        {showWatermark && <DraftWatermark />}
      </div>
    </div>
  );
};
