import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  MapPin,
  Music,
  Pause,
  Video,
} from 'lucide-react';
import {
  DesignId,
  GuestRecord,
  InvitationDoc,
  Language,
  MediaAsset,
  WishEntry,
} from '../../types/invitation';
import {
  DesignPalette,
  PLAN_DEFINITIONS,
  getCardSurfaceStyle,
  getGlassTileStyle,
  getInnerCardStyle,
  hexToRgba,
} from '../../utils/plans';
import { downloadEventsIcs } from '../../utils/media';
import { startGentleChime, stopGentleChime } from '../../utils/audio';
import { submitGuestRsvp, submitGuestWish } from '../../services/firestoreService';
import { STOCK_GALLERY_ITEMS, WEDDING_STOCK_PHOTOS } from '../../data/weddingStockImages';
import { resolveEventCopy } from '../../utils/eventCopy';
import { galleryPresentation, hasText, isStockGiftNote, sectionVisible, visibleText } from '../../utils/pageContent';
import { sectionOrderIndex } from '../../utils/designPresentation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { mapsEmbedUrl, sanitizeHttpUrl } from '../../utils/safeUrl';
import { parseYangonDateTime, yangonEndOfDayMs } from '../../utils/retention';
import { EditorialPhoto } from './EditorialPhoto';
import { SectionOrnamentDivider } from './Ornaments';

interface InvitationSectionsProps {
  invitation: InvitationDoc;
  palette: DesignPalette;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  media: MediaAsset[];
  wishes: WishEntry[];
  onWishAdded: (wish: WishEntry) => void;
  matchedGuest: GuestRecord | null;
  publicGuests: GuestRecord[];
  isDemoMode?: boolean;
  showEmptyFields?: boolean;
  displayClass: string;
  bodyClass: string;
}

export const InvitationTopUtilityBar: React.FC<{
  language: Language;
  onLanguageChange: (lang: Language) => void;
  invitation: InvitationDoc;
  palette: DesignPalette;
  embedded?: boolean;
}> = ({ language, onLanguageChange, invitation, palette, embedded = false }) => {
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const plan = PLAN_DEFINITIONS[invitation.plan];
  const showMusic = invitation.visibleSections.music && plan.musicAndVideo;
  const trackUrl =
    invitation.musicConfig?.mode === 'url' ? sanitizeHttpUrl(invitation.musicConfig.audioUrl) : '';

  useEffect(() => {
    return () => {
      stopGentleChime();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    stopGentleChime();
    setPlaying(false);
    setMusicError('');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, [trackUrl]);

  const toggleAudio = async () => {
    if (playing) {
      stopGentleChime();
      if (audioRef.current) audioRef.current.pause();
      setPlaying(false);
      return;
    }

    setMusicError('');
    if (trackUrl) {
      if (!audioRef.current || audioRef.current.src !== trackUrl) {
        audioRef.current = new Audio(trackUrl);
        audioRef.current.loop = true;
        audioRef.current.addEventListener('play', () => setPlaying(true));
        audioRef.current.addEventListener('pause', () => setPlaying(false));
        audioRef.current.addEventListener('ended', () => setPlaying(false));
        audioRef.current.addEventListener('error', () => {
          setPlaying(false);
          setMusicError(language === 'my' ? 'တေးသံ ဖွင့်မရပါ။' : 'That track could not play. Check the link or try again.');
        });
      }
      try {
        await audioRef.current.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
        setMusicError(
          language === 'my'
            ? 'တေးသံ ဖွင့်ရန် တို့ပါ။ တချို့ဖုန်းများတွင် ခွင့်ပြုရန် လိုပါသည်။'
            : 'Tap again to allow music. Some phones block autoplay.'
        );
      }
      return;
    }

    startGentleChime();
    setPlaying(true);
  };

  return (
    <div
      className={
        embedded
          ? 'absolute z-30 rounded-lg px-1.5 py-1 shadow-sm no-print backdrop-blur-sm right-4 top-[max(1rem,env(safe-area-inset-top))]'
          : 'fixed z-50 no-print right-3 top-[max(1rem,env(safe-area-inset-top))]'
      }
      style={
        embedded
          ? { backgroundColor: hexToRgba(palette.surface, 0.92) }
          : undefined
      }
    >
      <div className="flex items-center gap-1.5 sm:gap-2">
        {showMusic && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                void toggleAudio();
              }}
              className="min-h-[34px] px-2 text-[10px] font-medium tracking-[0.16em] uppercase inline-flex items-center gap-1 border transition-opacity hover:opacity-80 whitespace-nowrap cursor-pointer"
              style={{
                borderColor: hexToRgba(palette.accent, 0.4),
                color: palette.muted,
                background: 'transparent',
              }}
              aria-label={playing ? 'Pause music' : 'Play music'}
              aria-pressed={playing}
            >
              {playing ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
              <span className="hidden sm:inline">
                {playing ? (language === 'my' ? 'ပိတ်ရန်' : 'Pause') : (language === 'my' ? 'တေးသံ' : 'Music')}
              </span>
            </button>
            {musicError && (
              <p className="absolute right-0 top-full mt-1 w-44 rounded-md bg-white/95 px-2 py-1 text-[10px] leading-snug shadow" style={{ color: palette.text }} role="status" aria-live="polite">
                {musicError}
              </p>
            )}
          </div>
        )}

        <div
          className="inline-flex border"
          style={{ borderColor: hexToRgba(palette.accent, 0.4) }}
          role="group"
          aria-label="Language"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className="min-h-[34px] px-2 text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors whitespace-nowrap cursor-pointer"
            style={
              language === 'en'
                ? { backgroundColor: 'transparent', color: palette.accent, boxShadow: `inset 0 -1px 0 ${palette.accent}` }
                : { color: palette.muted, background: 'transparent' }
            }
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('my')}
            className="min-h-[34px] px-2 text-[10px] font-semibold tracking-[0.08em] transition-colors whitespace-nowrap cursor-pointer"
            style={
              language === 'my'
                ? { backgroundColor: 'transparent', color: palette.accent, boxShadow: `inset 0 -1px 0 ${palette.accent}` }
                : { color: palette.muted, background: 'transparent' }
            }
          >
            မြန်မာ
          </button>
        </div>
      </div>
    </div>
  );
};

export const InvitationSections: React.FC<InvitationSectionsProps> = ({
  invitation,
  palette,
  language,
  media,
  wishes,
  onWishAdded,
  matchedGuest,
  publicGuests,
  isDemoMode = false,
  showEmptyFields = false,
  displayClass,
  bodyClass,
}) => {
  const c = invitation.content[language];
  const copy = resolveEventCopy(invitation, language, {
    titles: palette.presentation?.titles,
    monogramMode: palette.presentation?.monogramMode,
  });
  const ordering = palette.presentation?.sectionOrder;
  const ord = (id: string): React.CSSProperties | undefined => {
    const index = sectionOrderIndex(ordering, id);
    return index === undefined ? undefined : { order: index };
  };
  const plan = PLAN_DEFINITIONS[invitation.plan];
  const vis = invitation.visibleSections;
  const surface = showEmptyFields ? 'preview' : 'live';
  const storyBody = visibleText(
    c.storyText,
    language === 'my' ? 'ဇာတ်လမ်းကို ဒီနေရာမှာ ရေးပါ။' : 'Your story appears here.',
    surface
  );
  const dressBody = visibleText(
    c.dressCodeText,
    language === 'my' ? 'ဝတ်စားဆင်ယင်ပုံကို ဒီနေရာမှာ ရေးပါ။' : 'Dress notes appear here.',
    surface
  );
  const travelBody = visibleText(
    c.travelText,
    language === 'my' ? 'လမ်းညွှန်ကို ဒီနေရာမှာ ရေးပါ။' : 'Travel notes appear here.',
    surface
  );
  const giftPlaceholder = language === 'my' ? 'လက်ဆောင်စာသားကို ဒီနေရာမှာ ရေးပါ။' : 'A gift note appears here.';
  const giftBody = hasText(c.giftNote) && !isStockGiftNote(c.giftNote)
    ? c.giftNote.trim()
    : showEmptyFields
      ? c.giftNote.trim() || giftPlaceholder
      : null;
  const thanksBody = visibleText(
    c.thankYouMessage,
    language === 'my' ? 'ကျေးဇူးတင်စာကို ဒီနေရာမှာ ရေးပါ။' : 'A thank-you note appears here.',
    surface
  );
  const designId: DesignId = invitation.designId;
  const cardSurface = getCardSurfaceStyle(palette);
  const innerCard = getInnerCardStyle(palette);
  const tileSurface = getGlassTileStyle(palette);
  const reduceMotion = usePrefersReducedMotion();
  const reveal = reduceMotion
    ? { initial: false as const, whileInView: undefined, transition: { duration: 0 } }
    : { initial: { opacity: 0, y: 18 } as const, whileInView: { opacity: 1, y: 0 } as const, transition: { duration: 0.65 } };

  // Countdown timer
  const eventTimestamps = useMemo(() => {
    return (invitation.events || [])
      .map((ev) => parseYangonDateTime(ev?.dateTimeIso)?.getTime() ?? null)
      .filter((ms): ms is number => ms !== null)
      .sort((a, b) => a - b);
  }, [invitation.events]);

  const [countdownState, setCountdownState] = useState<{
    phase: 'none' | 'upcoming' | 'in_progress' | 'concluded';
    days: number;
    hours: number;
    mins: number;
    secs: number;
  }>({ phase: 'none', days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    if (eventTimestamps.length === 0) {
      setCountdownState({ phase: 'none', days: 0, hours: 0, mins: 0, secs: 0 });
      return;
    }
    const firstMs = eventTimestamps[0];
    const lastMs = eventTimestamps[eventTimestamps.length - 1];
    const concludedAtMs = lastMs + 6 * 3600000;

    const update = () => {
      const now = Date.now();
      const nextUpcomingMs = eventTimestamps.find((ms) => ms > now);
      if (now < firstMs) {
        const diff = firstMs - now;
        setCountdownState({
          phase: 'upcoming',
          days: Math.floor(diff / 86400000),
          hours: Math.floor((diff / 3600000) % 24),
          mins: Math.floor((diff / 60000) % 60),
          secs: Math.floor((diff / 1000) % 60),
        });
      } else if (now <= concludedAtMs) {
        const diff = nextUpcomingMs ? nextUpcomingMs - now : 0;
        setCountdownState({
          phase: 'in_progress',
          days: Math.floor(diff / 86400000),
          hours: Math.floor((diff / 3600000) % 24),
          mins: Math.floor((diff / 60000) % 60),
          secs: Math.floor((diff / 1000) % 60),
        });
      } else {
        setCountdownState({ phase: 'concluded', days: 0, hours: 0, mins: 0, secs: 0 });
      }
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [eventTimestamps]);

  // Event group filter
  const [showAllEvents, setShowAllEvents] = useState(false);
  const visibleEvents = useMemo(() => {
    const capped = invitation.events.slice(0, plan.maxEvents);
    if (!matchedGuest || showAllEvents || matchedGuest.group === 'all') {
      return capped;
    }
    const filtered = capped.filter(
      (ev) => ev.targetGroups.includes('all') || ev.targetGroups.includes(matchedGuest.group)
    );
    return filtered.length > 0 ? filtered : capped;
  }, [invitation.events, matchedGuest, plan.maxEvents, showAllEvents]);

  // FAQ accordion — start collapsed so first tap clearly expands
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  // Gift copy toast
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyAccountNumber = (id: string, num: string) => {
    navigator.clipboard.writeText(num.replace(/\s+/g, '')).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  // Gallery photos (respecting plan photoCap)
  const galleryAssets = useMemo(
    () => media.filter((m) => m.kind === 'gallery').slice(0, plan.photoCap),
    [media, plan.photoCap]
  );
  const albumAssets = useMemo(
    () => media.filter((m) => m.kind === 'album').slice(0, plan.photoCap),
    [media, plan.photoCap]
  );
  const galleryMode = galleryPresentation({
    enabled: vis.gallery,
    photoCount: galleryAssets.length,
    weddingStock: copy.useWeddingStock && !showEmptyFields,
    demo: isDemoMode,
    surface,
  });
  const kbzQr = media.find((m) => m.kind === 'kbzqr');
  const waveQr = media.find((m) => m.kind === 'waveqr');

  // Wishing Well state
  const [wishName, setWishName] = useState(matchedGuest?.name || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState('');

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishMessage.trim()) return;
    setWishSubmitting(true);
    setWishFeedback('');
    try {
      if (isDemoMode) {
        onWishAdded({
          id: `demo_${Date.now()}`,
          guestName: wishName.trim(),
          relationship: wishRelation.trim(),
          message: wishMessage.trim(),
          approved: true,
          ownerUid: '',
          createdAt: new Date().toISOString(),
        });
        setWishFeedback(
          language === 'my'
            ? 'မင်္ဂလာဆုမွန်ကောင်း ပေးပို့ပြီးပါပြီ။'
            : 'Your blessing has been posted to the Wishing Well.'
        );
      } else {
        const added = await submitGuestWish(
          invitation.id,
          invitation.ownerUid,
          invitation.autoApproveWishes,
          {
            guestName: wishName,
            relationship: wishRelation,
            message: wishMessage,
          }
        );
        if (added.approved) {
          onWishAdded(added);
        }
        setWishFeedback(
          invitation.autoApproveWishes
            ? language === 'my'
              ? 'မင်္ဂလာဆုမွန်ကောင်း ပေးပို့ပြီးပါပြီ။'
              : 'Your blessing has been posted to the Wishing Well.'
            : language === 'my'
              ? 'ဆုမွန်ကောင်း လက်ခံရရှိပါပြီ။ စိစစ်ပြီးနောက် ဖော်ပြပေးပါမည်။'
              : copy.eventType === 'wedding'
                ? 'Thank you! Your blessing has been received for the couple.'
                : 'Thank you! Your message has been received.'
        );
      }
      setWishMessage('');
      setWishRelation('');
    } catch {
      setWishFeedback(
        language === 'my' ? 'ပေးပို့မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။' : 'Could not send blessing. Please try again.'
      );
    } finally {
      setWishSubmitting(false);
    }
  };

  // RSVP state
  const rsvpStorageKey = `arbitra-rsvp-${invitation.id}-${matchedGuest?.guestCode || 'open'}`;
  const storedRsvp = useMemo(() => {
    try {
      const raw = window.localStorage.getItem(rsvpStorageKey);
      return raw ? (JSON.parse(raw) as { guestName?: string; phone?: string; attending?: boolean; seats?: number; mealChoice?: string; notes?: string }) : null;
    } catch {
      return null;
    }
  }, [rsvpStorageKey]);
  const hasMatchedResponse = Boolean(matchedGuest && matchedGuest.rsvpStatus !== 'pending');
  const maxParty = matchedGuest?.maxSeats || invitation.rsvpConfig.maxPartySize || 5;
  const [rsvpName, setRsvpName] = useState(storedRsvp?.guestName || matchedGuest?.name || '');
  const [rsvpPhone, setRsvpPhone] = useState(storedRsvp?.phone || '');
  const [rsvpAttending, setRsvpAttending] = useState(
    storedRsvp?.attending !== undefined
      ? Boolean(storedRsvp.attending)
      : matchedGuest?.rsvpStatus === 'declined'
        ? false
        : true
  );
  const [rsvpSeats, setRsvpSeats] = useState(
    storedRsvp?.seats ? Math.min(maxParty, Math.max(1, storedRsvp.seats)) : Math.min(2, maxParty)
  );
  const [rsvpMeal, setRsvpMeal] = useState(storedRsvp?.mealChoice || 'Standard');
  const [rsvpNotes, setRsvpNotes] = useState(storedRsvp?.notes || '');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSuccess, setRsvpSuccess] = useState(Boolean(storedRsvp || hasMatchedResponse));
  const [rsvpError, setRsvpError] = useState('');

  useEffect(() => {
    if (matchedGuest && matchedGuest.rsvpStatus !== 'pending' && !storedRsvp) {
      setRsvpSuccess(true);
      setRsvpAttending(matchedGuest.rsvpStatus !== 'declined');
      if (matchedGuest.name && !rsvpName) setRsvpName(matchedGuest.name);
    }
  }, [matchedGuest, rsvpName, storedRsvp]);

  const deadlinePassed = useMemo(() => {
    const endMs = yangonEndOfDayMs(invitation.rsvpConfig.deadlineIso);
    return endMs !== null && Date.now() > endMs;
  }, [invitation.rsvpConfig.deadlineIso]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) {
      setRsvpError(language === 'my' ? 'အမည် ဖြည့်သွင်းပါ။' : 'Please enter your name.');
      return;
    }
    setRsvpSubmitting(true);
    setRsvpError('');
    try {
      const payload = {
        guestName: rsvpName,
        phone: rsvpPhone,
        attending: rsvpAttending,
        seats: rsvpAttending ? rsvpSeats : 0,
        mealChoice: invitation.rsvpConfig.askMeal ? rsvpMeal : '',
        notes: invitation.rsvpConfig.askNotes ? rsvpNotes : '',
        guestCode: matchedGuest?.guestCode || '',
      };
      if (!isDemoMode) {
        await submitGuestRsvp(invitation.id, invitation.ownerUid, payload);
      }
      try {
        window.localStorage.setItem(rsvpStorageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
      setRsvpSuccess(true);
    } catch {
      setRsvpError(
        language === 'my' ? 'စာရင်းပေးသွင်းမှု မအောင်မြင်ပါ။' : 'Unable to submit RSVP right now. Please try again.'
      );
    } finally {
      setRsvpSubmitting(false);
    }
  };

  return (
    <div
      className={
        ordering?.length
          ? `mx-auto max-w-3xl px-6 sm:px-10 pb-20 flex flex-col gap-14 ${bodyClass}`
          : `mx-auto max-w-3xl px-6 sm:px-10 pb-14 sm:pb-20 space-y-10 sm:space-y-14 ${bodyClass}`
      }
    >
      {/* Thank You Mode Banner */}
      {invitation.thankYouMode && plan.thankYouMode && thanksBody && (
        <section
          className={`border-y py-8 text-center`}
          style={{ borderColor: hexToRgba(palette.accent, 0.18), ...ord('thanks') }}
        >
          <p className="text-xs uppercase tracking-[0.2em]" style={{ color: palette.accent }}>
            {language === 'my' ? 'ကျေးဇူးတင်လွှာ' : 'With Gratitude'}
          </p>
          <p
            className={`mt-3 text-base sm:text-lg ${language === 'my' ? 'my-prose' : ''} ${
              hasText(c.thankYouMessage) ? '' : 'italic'
            }`}
            style={{ color: hasText(c.thankYouMessage) ? undefined : palette.muted }}
          >
            {thanksBody}
          </p>
        </section>
      )}

      {/* Personalized Guest Banner */}
      {matchedGuest && plan.personalizedLinks && (
        <section
          className="border-l-2 pl-5 py-2"
          style={{ borderColor: palette.accent }}
        >
          <p className="text-xs uppercase tracking-[0.18em]" style={{ color: palette.accent }}>
            {language === 'my' ? 'အထူးဖိတ်ကြားလွှာ' : 'Personal Invitation'}
          </p>
          <h2 className={`mt-1.5 text-xl font-bold ${displayClass}`}>{matchedGuest.name}</h2>
          <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
            {language === 'my'
              ? `သတ်မှတ်ထိုင်ခုံ - ${matchedGuest.maxSeats} နေရာ${matchedGuest.tableNumber ? ` · စားပွဲ ${matchedGuest.tableNumber}` : ''}`
              : `Reserved Seats: ${matchedGuest.maxSeats}${matchedGuest.tableNumber ? ` · ${matchedGuest.tableNumber}` : ''}`}
          </p>
        </section>
      )}

      {/* Seating / table lookup (Standard+) */}
      {vis.tableLookup &&
        plan.tableLookup &&
        matchedGuest &&
        (matchedGuest.tableNumber || matchedGuest.seatLabel) && (
          <section
            className="border p-5 sm:p-6"
            style={{ ...innerCard, borderColor: hexToRgba(palette.accent, 0.22) }}
          >
            <p className="text-xs uppercase tracking-[0.18em]" style={{ color: palette.accent }}>
              {language === 'my' ? 'ထိုင်ခုံနေရာ' : 'Your seating'}
            </p>
            <h2 className={`mt-2 text-xl font-semibold ${displayClass}`} style={{ color: palette.text }}>
              {matchedGuest.tableNumber
                ? language === 'my'
                  ? `စားပွဲ ${matchedGuest.tableNumber}`
                  : `Table ${matchedGuest.tableNumber}`
                : language === 'my'
                  ? 'ထိုင်ခုံ'
                  : 'Seat'}
            </h2>
            {matchedGuest.seatLabel && (
              <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
                {matchedGuest.seatLabel}
              </p>
            )}
            <p className="mt-3 text-xs" style={{ color: palette.muted }}>
              {language === 'my'
                ? `ဧည့်သည် ${matchedGuest.maxSeats} ဦးအထိ`
                : `Up to ${matchedGuest.maxSeats} guest${matchedGuest.maxSeats === 1 ? '' : 's'}`}
            </p>
          </section>
        )}

      {/* Countdown */}
      {countdownState.phase !== 'none' && sectionVisible(vis.countdown, eventTimestamps.length > 0, surface) && (
        <section className="text-center pt-2" style={ord('countdown')}>
          <p className="text-xs uppercase tracking-[0.22em]" style={{ color: palette.muted }}>
            {copy.countdownHeading}
          </p>
          {countdownState.phase === 'upcoming' ? (
            <div className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-3 max-w-md mx-auto">
              {[
                { val: countdownState.days, label: language === 'my' ? 'ရက်' : 'Days' },
                { val: countdownState.hours, label: language === 'my' ? 'နာရီ' : 'Hours' },
                { val: countdownState.mins, label: language === 'my' ? 'မိနစ်' : 'Mins' },
                { val: countdownState.secs, label: language === 'my' ? 'စက္ကန့်' : 'Secs' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="invite-tile border py-4 px-2 rounded-md"
                  style={tileSurface}
                >
                  <div className="text-2xl sm:text-3xl font-bold tabular-nums" style={{ color: palette.accent }}>
                    {String(item.val).padStart(2, '0')}
                  </div>
                  <div className="mt-1 text-[11px] uppercase tracking-wider" style={{ color: palette.muted }}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="mt-5 max-w-md mx-auto invite-tile border py-4 px-5 rounded-md"
              style={tileSurface}
            >
              <p className={`text-base sm:text-lg font-semibold ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.accent }}>
                {countdownState.phase === 'in_progress'
                  ? language === 'my'
                    ? 'အခမ်းအနား ကျင်းပနေပါသည်'
                    : 'Celebration in Progress'
                  : language === 'my'
                    ? 'အခမ်းအနား အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါပြီ'
                    : 'Celebration Concluded'}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Our Story — editorial split, no nested glass frame */}
      {sectionVisible(vis.ourStory, hasText(c.storyText), surface) && storyBody && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('story')} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.2 }}
            transition={reveal.transition}
            style={ord('story')}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center">
              {(copy.useWeddingStock && (showEmptyFields || isDemoMode)) && (
                <div className="md:col-span-5 group overflow-hidden rounded-md">
                  <EditorialPhoto
                    src={WEDDING_STOCK_PHOTOS.ringsStationery}
                    alt={c.storyTitle}
                    accent={palette.accent}
                    fallbackTitle={c.storyTitle}
                    className="w-full aspect-[4/3]"
                    imgClassName="w-full h-full object-cover invite-media"
                  />
                </div>
              )}
              <div className={`${copy.useWeddingStock && (showEmptyFields || isDemoMode) ? 'md:col-span-7' : 'md:col-span-12'} text-center md:text-left space-y-3`}>
                <h2 className={`text-2xl sm:text-3xl font-bold ${displayClass} my-heading`} style={{ color: palette.accent }}>
                  {c.storyTitle}
                </h2>
                <p
                  className={`text-base leading-relaxed ${language === 'my' ? 'my-prose' : ''} ${
                    hasText(c.storyText) ? '' : 'italic'
                  }`}
                  style={{ color: hasText(c.storyText) ? palette.text : palette.muted }}
                >
                  {storyBody}
                </p>
              </div>
            </div>
          </motion.section>
        </>
      )}

      {/* Events & Schedule */}
      <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('schedule')} />
      <motion.section
        id="invite-schedule"
        initial={reveal.initial}
        whileInView={reveal.whileInView}
        viewport={{ once: true, amount: 0.15 }}
        transition={reveal.transition}
        style={ord('schedule')}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] mb-1.5" style={{ color: palette.muted }}>
              {copy.scheduleEyebrow}
            </p>
            <h2 className={`text-2xl sm:text-3xl font-bold ${displayClass} my-heading`} style={{ color: palette.accent }}>
              {copy.scheduleHeading}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {matchedGuest && invitation.events.length > 1 && (
              <button
                type="button"
                onClick={() => setShowAllEvents((prev) => !prev)}
                className="min-h-[40px] px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-transform hover:-translate-y-0.5"
                style={{ borderColor: hexToRgba(palette.accent, 0.28), color: palette.text }}
              >
                {showAllEvents
                  ? language === 'my' ? 'မိမိပွဲစဉ်သာကြည့်ရန်' : 'My Events Only'
                  : language === 'my' ? 'ပွဲစဉ်အားလုံးကြည့်ရန်' : 'Show All Events'}
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadEventsIcs(resolveEventCopy(invitation, 'en').headline, visibleEvents, invitation.slug)}
              className="min-h-[40px] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer border transition-opacity hover:opacity-80"
              style={{
                borderColor: hexToRgba(palette.accent, 0.4),
                color: palette.accent,
                background: 'transparent',
              }}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{language === 'my' ? 'ပြက္ခဒိန် (.ics)' : 'Save calendar'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {visibleEvents.map((ev, evIdx) => {
            const sceneSrc =
              copy.useWeddingStock && (showEmptyFields || isDemoMode)
                ? evIdx % 2 === 0
                  ? WEDDING_STOCK_PHOTOS.ceremonyFloral
                  : WEDDING_STOCK_PHOTOS.receptionCandles
                : '';
            const venueLine = visibleText(
              language === 'my' ? ev.venueMy : ev.venueEn,
              language === 'my' ? 'နေရာ' : 'Venue',
              surface
            );
            const addressLine = visibleText(
              language === 'my' ? ev.addressMy : ev.addressEn,
              language === 'my' ? 'လိပ်စာ' : 'Address',
              surface
            );
            return (
              <article
                key={ev.id}
                className="group overflow-hidden border"
                style={{
                  ...innerCard,
                  borderColor: hexToRgba(palette.accent, 0.22),
                }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                  {sceneSrc && (
                    <div className="sm:col-span-4 relative min-h-[170px] overflow-hidden">
                      <EditorialPhoto
                        src={sceneSrc}
                        alt={language === 'my' ? ev.venueMy : ev.venueEn}
                        accent={palette.accent}
                        fallbackTitle={language === 'my' ? ev.titleMy : ev.titleEn}
                        className="w-full h-full min-h-[170px]"
                        imgClassName="w-full h-full object-cover invite-media"
                      />
                    </div>
                  )}
                  <div className={`${sceneSrc ? 'sm:col-span-8' : 'sm:col-span-12'} p-5 sm:p-6 flex flex-col justify-center`}>
                    <h3 className={`text-lg sm:text-xl font-semibold ${displayClass} my-heading`}>
                      {language === 'my' ? ev.titleMy : ev.titleEn}
                    </h3>
                    <p className="mt-2 text-sm font-medium tabular-nums" style={{ color: palette.accent }}>
                      {language === 'my' ? ev.timeLabelMy : ev.timeLabelEn}
                    </p>
                    {venueLine && (
                      <p
                        className={`mt-2 text-base font-medium ${hasText(language === 'my' ? ev.venueMy : ev.venueEn) ? '' : 'italic'}`}
                        style={{ color: hasText(language === 'my' ? ev.venueMy : ev.venueEn) ? undefined : palette.muted }}
                      >
                        {venueLine}
                      </p>
                    )}
                    {addressLine && (
                      <p
                        className={`mt-1 text-sm ${language === 'my' ? 'my-prose' : ''} ${
                          hasText(language === 'my' ? ev.addressMy : ev.addressEn) ? '' : 'italic'
                        }`}
                        style={{ color: palette.muted }}
                      >
                        {addressLine}
                      </p>
                    )}
                    {sanitizeHttpUrl(ev.googleMapsUrl) && (
                      <div className="mt-4 space-y-3">
                        {mapsEmbedUrl(ev.googleMapsUrl) && (
                          <div className="overflow-hidden rounded-md border" style={{ borderColor: hexToRgba(palette.accent, 0.22) }}>
                            <iframe
                              title={language === 'my' ? 'နေရာမြေပုံ' : 'Venue map'}
                              src={mapsEmbedUrl(ev.googleMapsUrl)}
                              className="h-44 w-full border-0"
                              loading="lazy"
                              referrerPolicy="no-referrer-when-downgrade"
                              allowFullScreen
                            />
                          </div>
                        )}
                        <a
                          href={sanitizeHttpUrl(ev.googleMapsUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-md border text-xs font-semibold transition-transform hover:-translate-y-0.5"
                          style={{ borderColor: hexToRgba(palette.accent, 0.35), color: palette.accent }}
                        >
                          <MapPin className="w-4 h-4" />
                          <span>{language === 'my' ? 'Google Maps ဖြင့်လမ်းညွှန်ကြည့်ရန်' : 'Open in Google Maps'}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* Gallery */}
      {galleryMode !== 'hidden' && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('gallery')} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
            style={ord('gallery')}
          >
            <h2 className={`text-2xl sm:text-3xl font-bold text-center mb-6 ${displayClass} my-heading`} style={{ color: palette.accent }}>
              {language === 'my' ? 'ဓာတ်ပုံများ' : 'Photo Gallery'}
            </h2>
            {galleryMode === 'photos' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {galleryAssets.map((img) => (
                  <figure
                    key={img.id}
                    className="group overflow-hidden border"
                    style={{
                      ...innerCard,
                      borderColor: hexToRgba(palette.accent, 0.22),
                    }}
                  >
                    <EditorialPhoto
                      src={img.dataUrl}
                      alt={img.caption || copy.headline}
                      accent={palette.accent}
                      fallbackTitle={copy.headline}
                      className="w-full h-72"
                      imgClassName="w-full h-full object-cover invite-media"
                    />
                    {img.caption && (
                      <figcaption className="p-3 text-xs text-center" style={{ color: palette.muted }}>
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            ) : galleryMode === 'stock' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {STOCK_GALLERY_ITEMS.map((item) => (
                  <figure
                    key={item.id}
                    className="group overflow-hidden border"
                    style={{
                      ...innerCard,
                      borderColor: hexToRgba(palette.accent, 0.22),
                    }}
                  >
                    <EditorialPhoto
                      src={item.src}
                      alt={language === 'my' ? item.captionMy : item.captionEn}
                      accent={palette.accent}
                      fallbackTitle={copy.headline}
                      className="w-full h-64"
                      imgClassName="w-full h-full object-cover invite-media"
                    />
                    <figcaption
                      className={`p-3 text-xs text-center ${language === 'my' ? 'my-prose' : 'font-editorial-italic'}`}
                      style={{ color: palette.muted }}
                    >
                      {language === 'my' ? item.captionMy : item.captionEn}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm" style={{ color: palette.muted }}>
                {language === 'my'
                  ? 'ဓာတ်ပုံများ ထည့်သွင်းပြီးသည်နှင့် ဤနေရာတွင် ပေါ်ပါမည်။'
                  : 'Photos appear here once the host uploads a gallery.'}
              </p>
            )}
          </motion.section>
        </>
      )}

      {/* Host guest album (Premium) */}
      {invitation.guestAlbum && albumAssets.length > 0 && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
          >
            <h2 className={`text-2xl sm:text-3xl font-bold text-center mb-6 ${displayClass} my-heading`} style={{ color: palette.accent }}>
              {language === 'my' ? 'ဧည့်သည်ဓာတ်ပုံအယ်လ်ဘမ်' : 'Guest Album'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {albumAssets.map((img) => (
                <figure
                  key={img.id}
                  className="group overflow-hidden border"
                  style={{
                    ...innerCard,
                    borderColor: hexToRgba(palette.accent, 0.22),
                  }}
                >
                  <EditorialPhoto
                    src={img.dataUrl}
                    alt={img.caption || (language === 'my' ? 'ဧည့်သည်ဓာတ်ပုံ' : 'Guest album photo')}
                    accent={palette.accent}
                    fallbackTitle={copy.headline}
                    className="w-full h-72"
                    imgClassName="w-full h-full object-cover invite-media"
                  />
                  {img.caption && (
                    <figcaption className="p-3 text-xs text-center" style={{ color: palette.muted }}>
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </motion.section>
        </>
      )}

      {/* Video Invite */}
      {vis.video && plan.musicAndVideo && sanitizeHttpUrl(invitation.videoConfig?.youtubeOrVideoUrl) && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
            className="border p-6 sm:p-8 text-center"
            style={{
              ...innerCard,
              ...ord('video'),
              borderColor: hexToRgba(palette.accent, 0.22),
            }}
          >
            <h2 className={`text-xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
              {language === 'my' ? 'ဗီဒီယို' : copy.eventType === 'wedding' ? 'Wedding Film' : 'Film'}
            </h2>
            <p className="mt-2 text-sm" style={{ color: palette.muted }}>
              {language === 'my' ? invitation.videoConfig?.captionMy : invitation.videoConfig?.captionEn}
            </p>
            <a
              href={sanitizeHttpUrl(invitation.videoConfig?.youtubeOrVideoUrl)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Video className="w-4 h-4" />
              <span>{language === 'my' ? 'ဗီဒီယို ဖွင့်ကြည့်ရန်' : 'Watch Invitation Video'}</span>
            </a>
          </motion.section>
        </>
      )}

      {/* Dress Code, Travel & Live Stream */}
      {(dressBody || travelBody || (vis.liveStream && sanitizeHttpUrl(c.liveStreamUrl))) && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
            style={ord('details')}
          >
            {dressBody && (
              <div className="border p-6" style={{ ...innerCard, borderColor: hexToRgba(palette.accent, 0.22) }}>
                <h3 className={`text-lg font-bold ${displayClass}`} style={{ color: palette.accent }}>
                  {c.dressCodeTitle}
                </h3>
                <p
                  className={`mt-2 text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''} ${
                    hasText(c.dressCodeText) ? '' : 'italic'
                  }`}
                  style={{ color: hasText(c.dressCodeText) ? palette.text : palette.muted }}
                >
                  {dressBody}
                </p>
              </div>
            )}

            {travelBody && (
              <div className="border p-6" style={{ ...innerCard, borderColor: hexToRgba(palette.accent, 0.22) }}>
                <h3 className={`text-lg font-bold ${displayClass}`} style={{ color: palette.accent }}>
                  {language === 'my' ? 'ကားရပ်နားရန်နှင့် ဟိုတယ်အချက်အလက်' : 'Parking & Travel Guide'}
                </h3>
                <p
                  className={`mt-2 text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''} ${
                    hasText(c.travelText) ? '' : 'italic'
                  }`}
                  style={{ color: hasText(c.travelText) ? palette.text : palette.muted }}
                >
                  {travelBody}
                </p>
              </div>
            )}

            {vis.liveStream && sanitizeHttpUrl(c.liveStreamUrl) && (
              <div
                className="md:col-span-2 invite-tile rounded-md border p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
                style={cardSurface}
              >
                <div>
                  <h3 className={`text-lg font-semibold ${displayClass}`} style={{ color: palette.accent }}>
                    {c.liveStreamLabel}
                  </h3>
                  <p className="mt-1 text-sm" style={{ color: palette.muted }}>
                    {language === 'my' ? 'အဝေးရောက်မိတ်ဆွေများအတွက် တိုက်ရိုက်ထုတ်လွှင့်မှု' : 'Join our ceremony live from anywhere in the world'}
                  </p>
                </div>
                <a
                  href={sanitizeHttpUrl(c.liveStreamUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-5 py-2.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 shrink-0 transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{language === 'my' ? 'ကြည့်ရှုရန်' : 'Watch Live'}</span>
                </a>
              </div>
            )}
          </motion.section>
        </>
      )}

      {/* FAQ */}
      {vis.faq && c.faqItems.length > 0 && (
        <section className="space-y-2.5" style={ord('faq')}>
          <h2 className={`text-2xl font-semibold text-center mb-5 ${displayClass}`} style={{ color: palette.accent }}>
            {language === 'my' ? 'မေးလေ့ရှိသော မေးခွန်းများ' : 'Guest Guide & FAQ'}
          </h2>
          {c.faqItems.map((item) => {
            const open = openFaqId === item.id;
            return (
              <div
                key={item.id}
                className="invite-tile rounded-md border overflow-hidden"
                style={tileSurface}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(open ? null : item.id)}
                  className="w-full min-h-[48px] px-5 py-3.5 text-left flex items-center justify-between gap-4 font-medium text-sm sm:text-base cursor-pointer"
                  aria-expanded={open}
                >
                  <span className={language === 'my' ? 'my-prose' : ''}>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
                    style={{ color: palette.accent }}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                    open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className={`px-5 pb-4 text-sm ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.muted }}>
                      {item.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Gifts & KBZPay / Wave QR */}
      {vis.gifts && (invitation.giftAccounts.length > 0 || kbzQr || waveQr || (showEmptyFields && giftBody)) && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
            className="border p-6 sm:p-8 text-center"
            style={{
              ...innerCard,
              ...ord('gifts'),
              borderColor: hexToRgba(palette.accent, 0.22),
            }}
          >
            <h2 className={`text-2xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
              {language === 'my' ? 'မင်္ဂလာလက်ဖွဲ့နှင့် ဆုမွန်' : 'Digital Blessing & Gifts'}
            </h2>
            {giftBody && (
              <p
                className={`mt-3 text-sm max-w-xl mx-auto ${language === 'my' ? 'my-prose' : ''} ${
                  hasText(c.giftNote) && !isStockGiftNote(c.giftNote) ? '' : 'italic'
                }`}
                style={{ color: palette.muted }}
              >
                {giftBody}
              </p>
            )}

            {(kbzQr || waveQr) && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
                {kbzQr && (
                  <div className="rounded-xl border p-4 bg-white text-slate-900">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">KBZPay QR</p>
                    <img src={kbzQr.dataUrl} alt="KBZPay QR" referrerPolicy="no-referrer" className="w-44 h-44 mx-auto object-contain" />
                  </div>
                )}
                {waveQr && (
                  <div className="rounded-xl border p-4 bg-white text-slate-900">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">WavePay QR</p>
                    <img src={waveQr.dataUrl} alt="WavePay QR" referrerPolicy="no-referrer" className="w-44 h-44 mx-auto object-contain" />
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto text-left">
              {invitation.giftAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-xl border p-4 flex items-center justify-between gap-3"
                  style={{ borderColor: `${palette.accent}44` }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: palette.accent }}>
                      {acc.provider}
                    </p>
                    <p className="text-sm font-medium truncate">{acc.accountName}</p>
                    <p className="text-sm tabular-nums" style={{ color: palette.muted }}>
                      {acc.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyAccountNumber(acc.id, acc.accountNumber)}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                  >
                    {copiedId === acc.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedId === acc.id ? (language === 'my' ? 'ကူးပြီး' : 'Copied') : (language === 'my' ? 'ကူးရန်' : 'Copy')}</span>
                  </button>
                </div>
              ))}
            </div>
          </motion.section>
        </>
      )}

      {/* Wishing Well */}
      {vis.wishingWell && plan.wishingWell && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className={`text-2xl sm:text-3xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
                {language === 'my' ? 'မင်္ဂလာဆုတောင်းစကားများ' : 'Wishing Well'}
              </h2>
            </div>

            <form
              onSubmit={handleWishSubmit}
              className="border p-6 space-y-4"
              style={{
                ...innerCard,
                borderColor: hexToRgba(palette.accent, 0.22),
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wish-name" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                    {language === 'my' ? 'အမည်' : 'Your Name'}
                  </label>
                  <input
                    id="wish-name"
                    type="text"
                    required
                    maxLength={100}
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                    style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                  />
                </div>
                <div>
                  <label htmlFor="wish-relation" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                    {language === 'my' ? 'တော်စပ်ပုံ (ဥပမာ - သူငယ်ချင်း)' : 'Relationship (optional)'}
                  </label>
                  <input
                    id="wish-relation"
                    type="text"
                    maxLength={80}
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                    style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="wish-message" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                  {language === 'my'
                    ? 'ဆုမွန်ကောင်းစကား'
                    : copy.eventType === 'wedding'
                      ? 'Your Blessing for the Couple'
                      : 'Leave a message'}
                </label>
                <textarea
                  id="wish-message"
                  required
                  rows={3}
                  maxLength={600}
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={wishSubmitting}
                  className="min-h-[44px] px-6 py-2.5 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                >
                  {wishSubmitting
                    ? language === 'my' ? 'ပေးပို့နေပါသည်...' : 'Sending...'
                    : language === 'my' ? 'ဆုတောင်းစကား ပေးပို့ရန်' : 'Send Blessing'}
                </button>
                {wishFeedback && (
                  <p className="text-xs font-medium" style={{ color: palette.accent }} role="status" aria-live="polite">
                    {wishFeedback}
                  </p>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wishes.map((w) => (
                <article
                  key={w.id}
                  className="invite-tile rounded-md border p-5"
                  style={tileSurface}
                >
                  <p className={`text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''}`}>
                    “{w.message}”
                  </p>
                  <div className="mt-3 text-xs font-semibold" style={{ color: palette.accent }}>
                    {w.guestName}
                    {w.relationship && <span className="font-normal opacity-80"> · {w.relationship}</span>}
                  </div>
                </article>
              ))}
            </div>
          </motion.section>
        </>
      )}

      {/* RSVP Form */}
      <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
      <motion.section
        id="invite-rsvp"
        initial={reveal.initial}
            whileInView={reveal.whileInView}
            viewport={{ once: true, amount: 0.15 }}
            transition={reveal.transition}
        className="border p-6 sm:p-8"
        style={{
          ...innerCard,
          ...ord('rsvp'),
          borderColor: hexToRgba(palette.accent, 0.22),
        }}
      >
        <div className="text-center mb-6">
          <h2 className={`text-2xl sm:text-3xl font-bold ${displayClass}`} style={{ color: palette.accent }}>
            {language === 'my' ? 'တက်ရောက်မှု စာရင်းပေးသွင်းရန် (RSVP)' : 'Confirm Your Attendance'}
          </h2>
          {invitation.rsvpConfig.deadlineIso && (
            <p className="mt-1.5 text-xs tabular-nums" style={{ color: palette.muted }}>
              {language === 'my'
                ? `နောက်ဆုံးအကြောင်းကြားရန်ရက် - ${invitation.rsvpConfig.deadlineIso}`
                : `Kindly respond by ${invitation.rsvpConfig.deadlineIso}`}
            </p>
          )}
        </div>

        {deadlinePassed ? (
          <p className="text-center text-sm py-4" style={{ color: palette.muted }}>
            {language === 'my'
              ? 'RSVP စာရင်းပေးသွင်းရန် သတ်မှတ်ရက် ကျော်လွန်သွားပါပြီ။'
              : copy.eventType === 'wedding'
                ? 'The RSVP deadline for this ceremony has passed. Please contact the couple directly.'
                : 'The RSVP deadline has passed. Please contact the host directly.'}
          </p>
        ) : rsvpSuccess ? (
          <div className="text-center py-6 space-y-2">
            <div
              className="mx-auto w-12 h-12 rounded-full flex items-center justify-center"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Check className="w-6 h-6" />
            </div>
            <h3 className={`text-xl font-semibold pt-2 ${displayClass}`}>
              {language === 'my' ? 'စာရင်းပေးသွင်းပြီးပါပြီ' : 'Thank You for Responding'}
            </h3>
            <p className="text-sm" style={{ color: palette.muted }}>
              {rsvpAttending
                ? language === 'my'
                  ? `${rsvpName || matchedGuest?.name || ''} (${rsvpSeats} ဦး) အား ကြိုဆိုရန် မျှော်လင့်နေပါသည်။`
                  : `We look forward to celebrating with ${rsvpName || matchedGuest?.name || 'you'} (${rsvpSeats} seat${rsvpSeats === 1 ? '' : 's'}).`
                : language === 'my'
                  ? 'အကြောင်းကြားပေးသည့်အတွက် ကျေးဇူးတင်ရှိပါသည်။'
                  : 'We appreciate you letting us know and will miss you on our special day.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setRsvpSuccess(false)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-opacity hover:opacity-80"
                style={{ borderColor: hexToRgba(palette.accent, 0.4), color: palette.accent }}
              >
                {language === 'my' ? 'အချက်အလက် ပြန်ပြင်ရန်' : 'Update RSVP'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRsvpSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRsvpAttending(true)}
                className="min-h-[48px] px-4 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer transition-colors"
                style={
                  rsvpAttending
                    ? { backgroundColor: palette.accent, color: palette.accentText, borderColor: palette.accent }
                    : { borderColor: `${palette.accent}55`, color: palette.text }
                }
              >
                {language === 'my' ? 'တက်ရောက်ပါမည်' : "Yes, I'll attend"}
              </button>
              <button
                type="button"
                onClick={() => setRsvpAttending(false)}
                className="min-h-[48px] px-4 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer transition-colors"
                style={
                  !rsvpAttending
                    ? { backgroundColor: palette.accent, color: palette.accentText, borderColor: palette.accent }
                    : { borderColor: `${palette.accent}55`, color: palette.text }
                }
              >
                {language === 'my' ? 'မတက်ရောက်နိုင်ပါ' : "Can't make it"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rsvp-name" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                  {language === 'my' ? 'အမည်' : 'Full Name'}
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  maxLength={120}
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                />
              </div>
              <div>
                <label htmlFor="rsvp-phone" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                  {rsvpAttending
                    ? language === 'my' ? 'ဖုန်းနံပါတ် / Viber (ရှိပါက)' : 'Phone / Viber (optional)'
                    : language === 'my' ? 'ဖုန်းနံပါတ် (မဖြစ်မနေ မလိုပါ)' : 'Phone / Viber (optional)'}
                </label>
                <input
                  id="rsvp-phone"
                  type="tel"
                  maxLength={40}
                  value={rsvpPhone}
                  onChange={(e) => setRsvpPhone(e.target.value)}
                  placeholder={rsvpAttending ? '09 ...' : language === 'my' ? 'ချန်လှပ်ထားနိုင်ပါသည်' : 'Leave blank if preferred'}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                />
              </div>
            </div>

            {rsvpAttending && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rsvp-seats" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                    {language === 'my' ? 'တက်ရောက်မည့် ဦးရေ' : 'Number of Guests'}
                  </label>
                  <select
                    id="rsvp-seats"
                    value={rsvpSeats}
                    onChange={(e) => setRsvpSeats(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                    style={{ borderColor: `${palette.accent}55`, color: palette.text, backgroundColor: palette.bg }}
                  >
                    {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {language === 'my' ? 'ဦး' : n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>

                {invitation.rsvpConfig.askMeal && (
                  <div>
                    <label htmlFor="rsvp-meal" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                      {language === 'my' ? 'အစားအသောက် ရွေးချယ်မှု' : 'Dietary Preference'}
                    </label>
                    <select
                      id="rsvp-meal"
                      value={rsvpMeal}
                      onChange={(e) => setRsvpMeal(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                      style={{ borderColor: `${palette.accent}55`, color: palette.text, backgroundColor: palette.bg }}
                    >
                      <option value="Standard">{language === 'my' ? 'ပုံမှန် မင်္ဂလာဟင်းလျာ' : 'Standard Banquet'}</option>
                      <option value="Halal">{language === 'my' ? 'ဟာလာလ် (Halal)' : 'Halal'}</option>
                      <option value="Vegetarian">{language === 'my' ? 'သက်သတ်လွတ်' : 'Vegetarian'}</option>
                      <option value="No Pork / Beef">{language === 'my' ? 'ဝက်/အမဲ ရှောင်' : 'No Pork / Beef'}</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {invitation.rsvpConfig.askNotes && (
              <div>
                <label htmlFor="rsvp-notes" className="block text-xs font-medium mb-1.5" style={{ color: palette.muted }}>
                  {copy.notesLabel}
                </label>
                <input
                  id="rsvp-notes"
                  type="text"
                  maxLength={500}
                  value={rsvpNotes}
                  onChange={(e) => setRsvpNotes(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: `${palette.accent}55`, color: palette.text }}
                />
              </div>
            )}

            {rsvpError && (
              <p className="text-xs text-rose-400" role="alert" aria-live="assertive">
                {rsvpError}
              </p>
            )}

            <button
              type="submit"
              disabled={rsvpSubmitting}
              className="w-full min-h-[48px] px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] cursor-pointer disabled:opacity-50 border transition-opacity hover:opacity-80"
              style={{
                borderColor: hexToRgba(palette.accent, 0.55),
                color: palette.accent,
                background: 'transparent',
              }}
            >
              {rsvpSubmitting
                ? language === 'my' ? 'စာရင်းပေးသွင်းနေပါသည်...' : 'Submitting...'
                : language === 'my' ? 'RSVP အတည်ပြုပေးပို့ရန်' : 'Confirm RSVP'}
            </button>
          </form>
        )}
      </motion.section>

    </div>
  );
};
