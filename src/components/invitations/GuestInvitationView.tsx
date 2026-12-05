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
import { DESIGN_IDS, getEffectivePalette } from '../../utils/plans';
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
  label = 'Preparing wedding invitation...',
}) => (
  <div
    className="min-h-screen flex items-center justify-center p-6"
    style={{ background: bg }}
  >
    <div
      className="max-w-lg w-full border rounded-lg p-8 sm:p-10 card-3d-sculpted backdrop-blur-xl space-y-6 text-center"
      style={{
        background: 'linear-gradient(155deg, rgba(255,249,240,0.68) 0%, rgba(255,249,240,0.44) 100%)',
        borderColor: 'rgba(148, 98, 24, 0.45)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.85), 0 0 26px -4px rgba(148,98,24,0.28), 0 18px 42px -12px rgba(20,24,38,0.16)',
      }}
    >
      <div className="mx-auto w-20 h-20 rounded-full silk-skeleton border border-amber-700/25" />
      <div className="space-y-3">
        <div className="h-3 w-36 mx-auto rounded silk-skeleton" />
        <div className="h-8 w-64 mx-auto rounded silk-skeleton" />
        <div className="h-4 w-48 mx-auto rounded silk-skeleton" />
      </div>
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-amber-900/10">
        <div className="h-16 rounded silk-skeleton" />
        <div className="h-16 rounded silk-skeleton" />
      </div>
      <p className="text-xs font-semibold tracking-wider uppercase text-amber-950/75">
        {label}
      </p>
    </div>
  </div>
);

interface GuestInvitationViewProps {
  slug?: string;
  guestCode?: string;
  previewInvitation?: InvitationDoc;
  previewMedia?: MediaAsset[];
  previewDesignId?: string;
  previewDesignTemplates?: DesignTemplate[];
  skipRitual?: boolean;
  onNavigateHome?: () => void;
}

export const GuestInvitationView: React.FC<GuestInvitationViewProps> = ({
  slug,
  guestCode,
  previewInvitation,
  previewMedia,
  previewDesignId,
  previewDesignTemplates = [],
  skipRitual = false,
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

  const [language, setLanguage] = useState<Language>('en');
  const [ritualDone, setRitualDone] = useState(skipRitual);

  useEffect(() => {
    if (previewInvitation) {
      setInvitation(previewInvitation);
      setMedia(previewMedia || []);
      setWishes(DEMO_WISHES);
      setIsDemoMode(true);
      setLoading(false);
      return;
    }

    if (!slug) {
      setLoading(false);
      setStatusReason('not-found');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setStatusReason(null);

    (async () => {
      const resolved = await resolveInvitationBySlug(slug);
      if (cancelled) return;

      if (resolved.invitation) {
        const inv = resolved.invitation;
        setInvitation(inv);
        setIsDemoMode(false);
        const bundles = await fetchPublicInvitationBundles(inv.id, guestCode);
        if (cancelled) return;
        setMedia(bundles.media);
        setWishes(bundles.wishes);
        setMatchedGuest(bundles.matchedGuest);
        setPublicGuests(bundles.publicGuests);
        setLoading(false);
        return;
      }

      const demo = getDemoBySlug(slug);
      if (demo && resolved.statusReason !== 'paused' && resolved.statusReason !== 'expired') {
        const overriddenDemo = previewDesignId
          ? {
              ...demo,
              designId: previewDesignId,
              paletteId: `${previewDesignId}-primary`,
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
        }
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
  }, [slug, guestCode, previewInvitation, previewMedia, previewDesignId]);

  const effectiveDesignId =
    previewDesignId && previewInvitation
      ? previewDesignId
      : invitation?.designId || 'shwe-maroon';

  // Fetch custom Admin design template from Firestore whenever designId is outside the 5 built-ins
  useEffect(() => {
    const inPreview = previewDesignTemplates.find((d) => d.id === effectiveDesignId);
    if (inPreview) {
      setCustomDesign(inPreview);
      return;
    }
    if (DESIGN_IDS.includes(effectiveDesignId as BuiltinDesignId)) {
      setCustomDesign(null);
      return;
    }
    let cancelled = false;
    fetchDesignById(effectiveDesignId).then((tpl) => {
      if (!cancelled) {
        setCustomDesign(tpl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [effectiveDesignId, previewDesignTemplates]);

  if (loading) {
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
              ? 'Invitation Archived'
              : 'Invitation Not Found'}
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            {statusReason === 'paused'
              ? 'This invitation is temporarily paused by the host or studio administrator.'
              : statusReason === 'expired'
              ? 'The hosting window for this celebration has concluded.'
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

  const palette = getEffectivePalette(
    effectiveDesignId,
    invitation.paletteId,
    invitation.customAccentColor,
    invitation.customSurfaceColors,
    combinedTemplates
  );

  const builtinTheme = THEME_MAP[effectiveDesignId as BuiltinDesignId];
  const ritualCopy = resolveEventCopy(invitation, language, {
    titles: palette.presentation?.titles,
    monogramMode: palette.presentation?.monogramMode,
  });

  return (
    <div className="relative min-h-screen">
      {!ritualDone && (
        <OpeningRitual
          designId={effectiveDesignId}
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
        <div className="relative z-30 bg-[#0F2B5B] text-white text-xs px-4 py-2 flex items-center justify-between gap-4 no-print">
          <span className="truncate">
            Live Showcase Demo · {customDesign ? customDesign.nameEn : invitation.slug}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setRitualDone(false)}
              className="underline hover:text-[#B98FD0] cursor-pointer whitespace-nowrap"
            >
              Replay Ritual
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer whitespace-nowrap"
            >
              Back to Catalogue
            </button>
          </div>
        </div>
      )}

      <div className="relative">
        {/* Decorative Myanmar Kanote / Custom SVG Border Layer */}
        <KanotePatternBorder
          mode={palette.kanoteBorderMode}
          patternId={palette.kanotePatternId}
          accent={palette.accent}
          secondary={palette.accentSecondary}
          customSvg={palette.customSvg}
          className="z-20 pointer-events-none"
        />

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
            />
          )}
        </Suspense>
      </div>
    </div>
  );
};
