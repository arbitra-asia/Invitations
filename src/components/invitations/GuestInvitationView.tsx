import React, { lazy, Suspense, useEffect, useState } from 'react';
import { DesignId, GuestRecord, InvitationDoc, Language, MediaAsset, WishEntry } from '../../types/invitation';
import { getEffectivePalette } from '../../utils/plans';
import { DEMO_GUESTS, DEMO_WISHES, getDemoBySlug } from '../../data/demoInvitations';
import { fetchPublicInvitationBundles, resolveInvitationBySlug } from '../../services/firestoreService';
import { OpeningRitual } from './OpeningRituals';
import { ThemeRenderProps } from './themes/ThemeProps';

const ShweMaroonTheme = lazy(() => import('./themes/ShweMaroonTheme'));
const EmeraldChampagneTheme = lazy(() => import('./themes/EmeraldChampagneTheme'));
const MidnightSilverTheme = lazy(() => import('./themes/MidnightSilverTheme'));
const IvoryRoseGoldTheme = lazy(() => import('./themes/IvoryRoseGoldTheme'));
const NoirDecoTheme = lazy(() => import('./themes/NoirDecoTheme'));

const THEME_MAP: Record<DesignId, React.LazyExoticComponent<React.ComponentType<ThemeRenderProps>>> = {
  'shwe-maroon': ShweMaroonTheme,
  'emerald-champagne': EmeraldChampagneTheme,
  'midnight-silver': MidnightSilverTheme,
  'ivory-rosegold': IvoryRoseGoldTheme,
  'noir-deco': NoirDecoTheme,
};

interface GuestInvitationViewProps {
  slug?: string;
  guestCode?: string;
  previewInvitation?: InvitationDoc;
  previewMedia?: MediaAsset[];
  skipRitual?: boolean;
  onNavigateHome?: () => void;
}

export const GuestInvitationView: React.FC<GuestInvitationViewProps> = ({
  slug,
  guestCode,
  previewInvitation,
  previewMedia,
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
        setInvitation(resolved.invitation);
        setIsDemoMode(false);
        const bundles = await fetchPublicInvitationBundles(resolved.invitation.id, guestCode);
        if (cancelled) return;
        setMedia(bundles.media);
        setWishes(bundles.wishes);
        setMatchedGuest(bundles.matchedGuest);
        setPublicGuests(bundles.publicGuests);
        setLoading(false);
        return;
      }

      // Showcase demo fallback if slug matches one of the 5 official Arbitra designs
      const demo = getDemoBySlug(slug);
      if (demo && resolved.statusReason !== 'paused' && resolved.statusReason !== 'expired') {
        setInvitation(demo);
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
  }, [slug, guestCode, previewInvitation, previewMedia]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F2B5B] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#B98FD0] border-t-transparent animate-spin" />
        <p className="mt-4 text-sm tracking-wide text-slate-200">Preparing wedding invitation...</p>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8">
          <h1 className="text-xl font-semibold text-[#0F2B5B]">
            {statusReason === 'paused'
              ? 'Invitation Currently Paused'
              : statusReason === 'expired'
              ? 'Invitation Archived'
              : 'Invitation Not Found'}
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            {statusReason === 'paused'
              ? 'This wedding invitation is temporarily paused by the couple or studio administrator.'
              : statusReason === 'expired'
              ? 'The hosting window for this celebration has concluded.'
              : 'Please double-check the invitation link shared by the couple.'}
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

  const palette = getEffectivePalette(
    invitation.designId,
    invitation.paletteId,
    invitation.customAccentColor,
    invitation.customSurfaceColors
  );
  const ThemeComponent = THEME_MAP[invitation.designId] || ShweMaroonTheme;
  const c = invitation.content[language];

  return (
    <div className="relative min-h-screen">
      {!ritualDone && (
        <OpeningRitual
          designId={invitation.designId}
          palette={palette}
          monogram={c.monogramLetters}
          coupleNames={`${c.groomName} & ${c.brideName}`}
          weddingDate={c.weddingDateLabel}
          language={language}
          guestGreetingName={matchedGuest?.name}
          onComplete={() => setRitualDone(true)}
        />
      )}

      {isDemoMode && !previewInvitation && onNavigateHome && (
        <div className="bg-[#0F2B5B] text-white text-xs px-4 py-2 flex items-center justify-between gap-4 no-print">
          <span className="truncate">
            Live Showcase Demo · {invitation.slug}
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

      <Suspense
        fallback={
          <div
            className="min-h-screen flex items-center justify-center"
            style={{ backgroundColor: palette.bg, color: palette.text }}
          >
            <span className="text-sm">Loading design...</span>
          </div>
        }
      >
        <ThemeComponent
          invitation={invitation}
          palette={palette}
          language={language}
          onLanguageChange={setLanguage}
          media={media}
          wishes={wishes}
          onWishAdded={(w) => setWishes((prev) => [w, ...prev])}
          matchedGuest={matchedGuest}
          publicGuests={publicGuests}
          isDemoMode={isDemoMode}
        />
      </Suspense>
    </div>
  );
};
