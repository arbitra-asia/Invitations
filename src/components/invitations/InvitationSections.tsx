import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronDown,
  ExternalLink,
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
  hexToRgba,
} from '../../utils/plans';
import { startGentleChime, stopGentleChime } from '../../utils/audio';
import { submitGuestRsvp, submitGuestWish } from '../../services/firestoreService';
import { STOCK_GALLERY_ITEMS, WEDDING_STOCK_PHOTOS } from '../../data/weddingStockImages';
import { resolveEventCopy } from '../../utils/eventCopy';
import { galleryPresentation, hasText, isStockGiftNote, sectionVisible, visibleText } from '../../utils/pageContent';
import { sectionOrderIndex } from '../../utils/designPresentation';
import { sanitizeHttpUrl } from '../../utils/safeUrl';
import { parseYangonDateTime, yangonEndOfDayMs } from '../../utils/retention';
import { EditorialPhoto } from './EditorialPhoto';
import { SectionOrnamentDivider } from './Ornaments';
import { CountdownCalendarPanel } from './sections/CountdownCalendarPanel';
import { CeremonyPlaceCard } from './sections/CeremonyPlaceCard';
import { BentoGallery } from './sections/BentoGallery';
import { CompactGiftsWishes } from './sections/CompactGiftsWishes';
import { BinaryRsvp } from './sections/BinaryRsvp';
import { getDesign } from '../../designs/registry';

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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const plan = PLAN_DEFINITIONS[invitation.plan];
  const showMusic = invitation.visibleSections.music && plan.musicAndVideo;

  useEffect(() => {
    return () => {
      stopGentleChime();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const toggleAudio = () => {
    if (playing) {
      stopGentleChime();
      if (audioRef.current) audioRef.current.pause();
      setPlaying(false);
    } else {
      const safeAudioUrl =
        invitation.musicConfig?.mode === 'url'
          ? sanitizeHttpUrl(invitation.musicConfig.audioUrl)
          : '';
      if (safeAudioUrl) {
        if (!audioRef.current || audioRef.current.src !== safeAudioUrl) {
          audioRef.current = new Audio(safeAudioUrl);
          audioRef.current.loop = true;
        }
        audioRef.current.play().catch(() => startGentleChime());
      } else {
        startGentleChime();
      }
      setPlaying(true);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'absolute top-4 right-4 z-30 rounded-lg px-1.5 py-1 shadow-sm no-print backdrop-blur-sm'
          : 'fixed top-4 right-3 z-50 no-print'
      }
      style={
        embedded
          ? { backgroundColor: hexToRgba(palette.surface, 0.92) }
          : undefined
      }
    >
      <div className="flex items-center gap-1.5 sm:gap-2">
        {showMusic && (
          <button
            type="button"
            onClick={toggleAudio}
            className="min-h-[34px] px-2 text-[10px] font-medium tracking-[0.16em] uppercase inline-flex items-center gap-1 border transition-opacity hover:opacity-80 whitespace-nowrap cursor-pointer"
            style={{
              borderColor: hexToRgba(palette.accent, 0.4),
              color: palette.muted,
              background: 'transparent',
            }}
            aria-label={playing ? 'Pause music' : 'Play music'}
          >
            {playing ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
            <span className="hidden sm:inline">
              {playing ? (language === 'my' ? 'ပိတ်ရန်' : 'Pause') : (language === 'my' ? 'တေးသံ' : 'Music')}
            </span>
          </button>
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
  // Attire only when enabled + has content (preview may show placeholder).
  const dressBody =
    vis.dressCode &&
    visibleText(
      c.dressCodeText,
      language === 'my' ? 'ဝတ်စားဆင်ယင်ပုံကို ဒီနေရာမှာ ရေးပါ။' : 'Dress notes appear here.',
      surface
    );
  // Travel/parking never default companion — only when toggle on + content.
  const travelBody =
    vis.travelInfo && hasText(c.travelText)
      ? c.travelText.trim()
      : vis.travelInfo && showEmptyFields
        ? visibleText(c.travelText, language === 'my' ? 'လမ်းညွှန်ကို ဒီနေရာမှာ ရေးပါ။' : 'Travel notes appear here.', surface)
        : null;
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
  const tileSurface = getGlassTileStyle(palette);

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
  const [rsvpName, setRsvpName] = useState(storedRsvp?.guestName || matchedGuest?.name || '');
  const [rsvpAttending, setRsvpAttending] = useState(
    storedRsvp?.attending !== undefined
      ? Boolean(storedRsvp.attending)
      : matchedGuest?.rsvpStatus === 'declined'
        ? false
        : true
  );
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
    const guestName = (rsvpName || matchedGuest?.name || '').trim();
    if (!guestName) {
      setRsvpError(language === 'my' ? 'အမည် ဖြည့်သွင်းပါ။' : 'Please enter your name.');
      return;
    }
    setRsvpSubmitting(true);
    setRsvpError('');
    try {
      const payload = {
        guestName,
        phone: storedRsvp?.phone || '',
        attending: rsvpAttending,
        seats: rsvpAttending ? Math.max(1, storedRsvp?.seats || matchedGuest?.maxSeats || 1) : 0,
        mealChoice: '',
        notes: '',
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
          : `mx-auto max-w-3xl px-6 sm:px-10 pb-20 space-y-14 ${bodyClass}`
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
            className="border p-5 sm:p-6 rounded-md"
            style={{ borderColor: hexToRgba(palette.accent, 0.22) }}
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

      {/* Countdown + cute calendar */}
      {countdownState.phase !== 'none' && sectionVisible(vis.countdown, eventTimestamps.length > 0, surface) && (
        <CountdownCalendarPanel
          language={language}
          palette={palette}
          displayClass={displayClass}
          heading={copy.countdownHeading}
          phase={countdownState.phase}
          days={countdownState.days}
          hours={countdownState.hours}
          mins={countdownState.mins}
          secs={countdownState.secs}
          eventDateIso={invitation.events[0]?.dateTimeIso}
          calendarChrome={getDesign(invitation.designId)?.calendar}
          style={ord('countdown')}
        />
      )}

      {/* Our Story — editorial split, no nested glass frame */}
      {sectionVisible(vis.ourStory, hasText(c.storyText), surface) && storyBody && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('story')} />
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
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

      {/* Ceremony — small map + place only */}
      {visibleEvents.length > 0 && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('schedule')} />
          {matchedGuest && invitation.events.length > 1 && (
            <div className="flex justify-end mb-2" style={ord('schedule')}>
              <button
                type="button"
                onClick={() => setShowAllEvents((prev) => !prev)}
                className="min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer"
                style={{ borderColor: hexToRgba(palette.accent, 0.28), color: palette.text }}
              >
                {showAllEvents
                  ? language === 'my'
                    ? 'မိမိပွဲစဉ်သာကြည့်ရန်'
                    : 'My Events Only'
                  : language === 'my'
                    ? 'ပွဲစဉ်အားလုံးကြည့်ရန်'
                    : 'Show All Events'}
              </button>
            </div>
          )}
          <CeremonyPlaceCard
            language={language}
            palette={palette}
            displayClass={displayClass}
            heading={copy.scheduleHeading}
            eyebrow={copy.scheduleEyebrow}
            events={visibleEvents}
            headlineForIcs={resolveEventCopy(invitation, 'en').headline}
            slug={invitation.slug}
            surface={surface}
            style={ord('schedule')}
          />
        </>
      )}

      {/* Bento gallery */}
      {galleryMode !== 'hidden' && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} style={ord('gallery')} />
          <BentoGallery
            language={language}
            palette={palette}
            displayClass={displayClass}
            photos={galleryAssets}
            stockItems={STOCK_GALLERY_ITEMS.map((item) => ({
              src: item.src,
              alt: language === 'my' ? item.captionMy : item.captionEn,
            }))}
            mode={galleryMode === 'photos' ? 'photos' : galleryMode === 'stock' ? 'stock' : 'placeholder'}
            headline={copy.headline}
            style={ord('gallery')}
          />
        </>
      )}

      {/* Host guest album (Premium) */}
      {invitation.guestAlbum && albumAssets.length > 0 && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65 }}
          >
            <h2 className={`text-2xl sm:text-3xl font-bold text-center mb-6 ${displayClass} my-heading`} style={{ color: palette.accent }}>
              {language === 'my' ? 'ဧည့်သည်ဓာတ်ပုံအယ်လ်ဘမ်' : 'Guest Album'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {albumAssets.map((img) => (
                <figure
                  key={img.id}
                  className="group overflow-hidden border rounded-md"
                  style={{ borderColor: hexToRgba(palette.accent, 0.22) }}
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
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="border p-6 sm:p-8 text-center"
            style={{
              ...cardSurface,
              ...ord('video'),
              background: 'transparent',
              boxShadow: 'none',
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

      {/* Attire (if content) + optional travel (off by default) + live stream */}
      {((vis.dressCode && dressBody) || travelBody || (vis.liveStream && sanitizeHttpUrl(c.liveStreamUrl))) && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 gap-4"
            style={ord('details')}
          >
            {vis.dressCode && dressBody && (
              <div className="border rounded-md p-5" style={{ borderColor: hexToRgba(palette.accent, 0.22) }}>
                <h3 className={`text-lg font-bold ${displayClass}`} style={{ color: palette.accent }}>
                  {c.dressCodeTitle || (language === 'my' ? 'ဝတ်စားဆင်ယင်မှု' : 'Attire')}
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
              <div className="border rounded-md p-5" style={{ borderColor: hexToRgba(palette.accent, 0.22) }}>
                <h3 className={`text-lg font-bold ${displayClass}`} style={{ color: palette.accent }}>
                  {language === 'my' ? 'ခရီးသွားအချက်အလက်' : 'Travel notes'}
                </h3>
                <p className={`mt-2 text-sm leading-relaxed ${language === 'my' ? 'my-prose' : ''}`} style={{ color: palette.text }}>
                  {travelBody}
                </p>
              </div>
            )}

            {vis.liveStream && sanitizeHttpUrl(c.liveStreamUrl) && (
              <div
                className="invite-tile rounded-md border p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
                style={{ borderColor: hexToRgba(palette.accent, 0.22) }}
              >
                <div>
                  <h3 className={`text-lg font-semibold ${displayClass}`} style={{ color: palette.accent }}>
                    {c.liveStreamLabel}
                  </h3>
                </div>
                <a
                  href={sanitizeHttpUrl(c.liveStreamUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-5 py-2.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 shrink-0"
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

      {/* Compact gifts + View wishes */}
      {((vis.gifts && (invitation.giftAccounts.length > 0 || kbzQr || waveQr || (showEmptyFields && giftBody))) ||
        (vis.wishingWell && plan.wishingWell)) && (
        <>
          <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
          <CompactGiftsWishes
            language={language}
            palette={palette}
            displayClass={displayClass}
            giftNote={giftBody}
            giftAccounts={invitation.giftAccounts}
            kbzQr={kbzQr}
            waveQr={waveQr}
            showGifts={Boolean(vis.gifts && (invitation.giftAccounts.length > 0 || kbzQr || waveQr || (showEmptyFields && giftBody)))}
            showWishingWell={Boolean(vis.wishingWell && plan.wishingWell)}
            wishes={wishes}
            wishForm={{
              name: wishName,
              relation: wishRelation,
              message: wishMessage,
              submitting: wishSubmitting,
              feedback: wishFeedback,
              setName: setWishName,
              setRelation: setWishRelation,
              setMessage: setWishMessage,
              onSubmit: handleWishSubmit,
            }}
            onCopyAccount={copyAccountNumber}
            copiedId={copiedId}
            style={ord('gifts')}
          />
        </>
      )}

      {/* Binary RSVP — showcase section */}
      <SectionOrnamentDivider designId={designId} accent={palette.accent} secondary={palette.accentSecondary} patternId={palette.kanotePatternId} customSvg={palette.customSvg} />
      <BinaryRsvp
        language={language}
        palette={palette}
        displayClass={displayClass}
        deadlineIso={invitation.rsvpConfig.deadlineIso}
        deadlinePassed={deadlinePassed}
        success={rsvpSuccess}
        attending={rsvpAttending}
        name={rsvpName}
        matchedName={matchedGuest?.name}
        submitting={rsvpSubmitting}
        error={rsvpError}
        needsName={!matchedGuest?.name}
        onAttendingChange={setRsvpAttending}
        onNameChange={setRsvpName}
        onSubmit={handleRsvpSubmit}
        onEdit={() => setRsvpSuccess(false)}
        style={ord('rsvp')}
      />

    </div>
  );
};
