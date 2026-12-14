import type { InvitationDoc, PlanTier, VisibleSections } from '../types/invitation';
import { PLAN_DEFINITIONS } from './plans';

export interface DraftSignals {
  designId: string;
  photoCount: number;
  eventCount: number;
  wishingWell: boolean;
  music: boolean;
  video: boolean;
  tableLookup: boolean;
  thankYouMode: boolean;
  customDomain: string;
  guestAlbum: boolean;
}

export interface PlanRecommendation {
  tier: PlanTier;
  reasons: string[];
  downgradeRemovals: string[];
}

const CARD_PHOTO_KINDS = new Set(['hero', 'groom', 'bride', 'gallery', 'album']);

export function photoCountOf(kinds: string[]): number {
  return kinds.filter((kind) => CARD_PHOTO_KINDS.has(kind)).length;
}

export function signalsFromInvitation(
  invitation: InvitationDoc,
  photoCount: number
): DraftSignals {
  const sections = invitation.visibleSections;
  const audio = invitation.musicConfig?.audioUrl?.trim() || '';
  const video = invitation.videoConfig?.youtubeOrVideoUrl?.trim() || '';
  return {
    designId: invitation.designId,
    photoCount,
    eventCount: invitation.events.length,
    wishingWell: sections.wishingWell,
    music: sections.music || audio.length > 0 || invitation.musicConfig?.mode === 'url',
    video: sections.video || video.length > 0,
    tableLookup: sections.tableLookup,
    thankYouMode: invitation.thankYouMode,
    customDomain: invitation.customDomain?.trim() || '',
    guestAlbum: Boolean(invitation.guestAlbum),
  };
}

export function recommendPlan(signals: DraftSignals): PlanRecommendation {
  let tier: PlanTier = 'basic';
  const reasons: string[] = [];
  const downgradeRemovals: string[] = [];

  const bump = (next: PlanTier, reason: string, removal: string) => {
    reasons.push(reason);
    if (PLAN_DEFINITIONS.basic && removal) downgradeRemovals.push(removal);
    if (next === 'premium' || (next === 'standard' && tier === 'basic')) {
      tier = next;
    }
  };

  if (signals.designId !== 'shwe-maroon') {
    bump('standard', 'A design other than Ivory Paper', 'the current design edition');
  }
  if (signals.photoCount > 12) {
    bump('premium', `${signals.photoCount} photos`, `gallery photos beyond ${PLAN_DEFINITIONS.basic.photoCap}`);
  } else if (signals.photoCount > PLAN_DEFINITIONS.basic.photoCap) {
    bump('standard', `${signals.photoCount} photos`, `gallery photos beyond ${PLAN_DEFINITIONS.basic.photoCap}`);
  }
  if (signals.eventCount > PLAN_DEFINITIONS.standard.maxEvents) {
    bump('premium', `${signals.eventCount} events`, 'extra events');
  } else if (signals.eventCount > PLAN_DEFINITIONS.basic.maxEvents) {
    bump('standard', `${signals.eventCount} events`, 'extra events');
  }
  if (signals.wishingWell) bump('standard', 'Wishing Well', 'Wishing Well');
  if (signals.music) bump('standard', 'Music', 'music');
  if (signals.video) bump('standard', 'Video', 'video');
  if (signals.tableLookup) bump('standard', 'Guest links and tables', 'table lookup');
  if (signals.thankYouMode) bump('standard', 'Thank-you page', 'the thank-you page');
  if (signals.customDomain) bump('premium', 'Custom domain', 'custom domain');
  if (signals.guestAlbum) bump('premium', 'Guest album', 'the guest album');

  if (reasons.length === 0) {
    reasons.push('Names, one event, and a small gallery');
  }

  return {
    tier,
    reasons,
    downgradeRemovals: [...new Set(downgradeRemovals)],
  };
}

function sectionsFor(tier: PlanTier, current: VisibleSections): VisibleSections {
  const plan = PLAN_DEFINITIONS[tier];
  return {
    ...current,
    wishingWell: plan.wishingWell ? current.wishingWell : false,
    music: plan.musicAndVideo ? current.music : false,
    video: plan.musicAndVideo ? current.video : false,
    tableLookup: plan.tableLookup ? current.tableLookup : false,
  };
}

/** Drop features the chosen tier does not include, before a page is published. */
export function fitInvitationToPlan(invitation: InvitationDoc, tier: PlanTier): InvitationDoc {
  const plan = PLAN_DEFINITIONS[tier];
  const designAllowed =
    plan.allowedDesigns.includes(invitation.designId as (typeof plan.allowedDesigns)[number]) ||
    (tier !== 'basic' && invitation.designId !== 'shwe-maroon');
  return {
    ...invitation,
    plan: tier,
    designId: designAllowed ? invitation.designId : 'shwe-maroon',
    paletteId: designAllowed ? invitation.paletteId : 'silk-pearl-champagne',
    thankYouMode: plan.thankYouMode ? invitation.thankYouMode : false,
    guestAlbum: tier === 'premium' ? invitation.guestAlbum : false,
    customDomain: tier === 'premium' ? invitation.customDomain || '' : '',
    visibleSections: sectionsFor(tier, invitation.visibleSections),
    events: invitation.events.slice(0, plan.maxEvents),
    musicConfig: plan.musicAndVideo
      ? invitation.musicConfig
      : { mode: 'chime', title: invitation.musicConfig?.title || 'Myanmar Saung Chime', audioUrl: '' },
    videoConfig: plan.musicAndVideo
      ? invitation.videoConfig
      : { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
  };
}
