import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { User } from 'firebase/auth';
import { ADMIN_EMAIL, auth, db, getAppCheckToken, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  BaseLayoutId,
  BodyFontId,
  BorderRadiusId,
  BorderStyleId,
  BuiltinDesignId,
  CommercialOrder,
  DesignId,
  DesignTemplate,
  DisplayFontId,
  GradientSpec,
  GuestGroup,
  GuestRecord,
  InvitationDoc,
  InvitationStatus,
  KanoteBorderMode,
  MediaAsset,
  PlanTier,
  RitualStyleId,
  RsvpSubmission,
  SanitizedSvgData,
  ShadowPresetId,
  WishEntry,
} from '../types/invitation';
import {
  DEFAULT_VISIBLE_SECTIONS,
  DESIGN_CATALOG,
  PLAN_DEFINITIONS,
  designTemplateToPalette,
} from '../utils/plans';
import { DEMO_GUESTS, DEMO_INVITATIONS, DEMO_WISHES } from '../data/demoInvitations';
import { sampleInvitationFor } from '../data/sampleEvents';
import { invitationLabel } from '../utils/eventCopy';
import {
  computePostEventExpiryDate,
  isReservedSlug,
  isTimestampExpired,
  latestEventDate,
} from '../utils/retention';
import { serializeCardPlacements } from '../utils/cardPlacements';

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function hydrateInvitation(id: string, data: Record<string, unknown>): InvitationDoc {
  return {
    id,
    slug: String(data.slug || ''),
    ownerUid: String(data.ownerUid || ''),
    status: (data.status as InvitationStatus) || 'active',
    plan: (data.plan as PlanTier) || 'basic',
    expiresAt: toIso(data.expiresAt),
    designId: (data.designId as DesignId) || 'shwe-maroon',
    paletteId: String(data.paletteId || 'silk-garnet'),
    customAccentColor: String(data.customAccentColor || ''),
    customSurfaceColors: data.customSurfaceColors as InvitationDoc['customSurfaceColors'],
    displayFont: data.displayFont as InvitationDoc['displayFont'],
    heroStyle: data.heroStyle as InvitationDoc['heroStyle'],
    cardPlacements: Array.isArray(data.cardPlacements)
      ? (data.cardPlacements as InvitationDoc['cardPlacements'])
      : undefined,
    autoApproveWishes: Boolean(data.autoApproveWishes),
    thankYouMode: Boolean(data.thankYouMode),
    visibleSections: {
      ...DEFAULT_VISIBLE_SECTIONS,
      ...((data.visibleSections as Partial<InvitationDoc['visibleSections']>) || {}),
    },
    content: data.content as InvitationDoc['content'],
    events: (data.events as InvitationDoc['events']) || [],
    giftAccounts: (data.giftAccounts as InvitationDoc['giftAccounts']) || [],
    musicConfig: data.musicConfig as InvitationDoc['musicConfig'],
    videoConfig: data.videoConfig as InvitationDoc['videoConfig'],
    rsvpConfig: data.rsvpConfig as InvitationDoc['rsvpConfig'],
    counters: data.counters as InvitationDoc['counters'],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    eventType: (data.eventType as InvitationDoc['eventType']) || 'wedding',
    verifiedBadge: Boolean(data.verifiedBadge),
    needsReview: Boolean(data.needsReview),
    reviewReasons: Array.isArray(data.reviewReasons) ? (data.reviewReasons as string[]) : [],
    mediaCount: Number(data.mediaCount || 0),
    customDomain: String(data.customDomain || ''),
    guestAlbum: Boolean(data.guestAlbum),
    billingState: data.billingState as InvitationDoc['billingState'],
    primaryEventAt: data.primaryEventAt ? toIso(data.primaryEventAt) : undefined,
  };
}

export async function resolveInvitationBySlug(slug: string): Promise<{
  invitation: InvitationDoc | null;
  statusReason?: 'not-found' | 'paused' | 'expired';
}> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(cleanSlug) || isReservedSlug(cleanSlug)) {
    return { invitation: null, statusReason: 'not-found' };
  }

  try {
    const slugSnap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!slugSnap.exists()) {
      return { invitation: null, statusReason: 'not-found' };
    }
    const slugData = slugSnap.data();
    const expiresAtIso = toIso(slugData.expiresAt);
    if (slugData.status === 'deleted') {
      return { invitation: null, statusReason: 'not-found' };
    }
    if (isTimestampExpired(expiresAtIso)) {
      return { invitation: null, statusReason: 'expired' };
    }
    if (slugData.status !== 'active') {
      return { invitation: null, statusReason: 'paused' };
    }

    const invId = String(slugData.invitationId);
    const invSnap = await getDoc(doc(db, 'invitations', invId));
    if (!invSnap.exists()) {
      return { invitation: null, statusReason: 'not-found' };
    }

    const hydrated = hydrateInvitation(invSnap.id, invSnap.data());
    if (hydrated.status === 'deleted') {
      return { invitation: null, statusReason: 'not-found' };
    }
    if (hydrated.status !== 'active') {
      return { invitation: null, statusReason: 'paused' };
    }
    if (isTimestampExpired(hydrated.expiresAt)) {
      return { invitation: null, statusReason: 'expired' };
    }

    return { invitation: hydrated };
  } catch (error) {
    // Allow graceful fallback if Firestore rules block paused/draft read
    console.warn('Slug lookup warning:', error);
    return { invitation: null, statusReason: 'not-found' };
  }
}

export async function fetchPublicInvitationBundles(invitationId: string, guestCode?: string): Promise<{
  media: MediaAsset[];
  wishes: WishEntry[];
  matchedGuest: GuestRecord | null;
  publicGuests: GuestRecord[];
}> {
  const media: MediaAsset[] = [];
  const wishes: WishEntry[] = [];
  const publicGuests: GuestRecord[] = [];
  let matchedGuest: GuestRecord | null = null;

  try {
    const mediaSnap = await getDocs(collection(db, 'invitations', invitationId, 'media'));
    mediaSnap.forEach((d) => {
      const m = d.data();
      media.push({
        id: d.id,
        kind: m.kind,
        dataUrl: m.dataUrl || '',
        storagePath: m.storagePath || '',
        caption: m.caption || '',
        sortOrder: Number(m.sortOrder || 0),
        ownerUid: m.ownerUid || '',
        createdAt: toIso(m.createdAt),
      });
    });
    media.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/media`);
  }

  try {
    const wishesQ = query(
      collection(db, 'invitations', invitationId, 'wishes'),
      where('approved', '==', true)
    );
    const wishesSnap = await getDocs(wishesQ);
    wishesSnap.forEach((d) => {
      const w = d.data();
      wishes.push({
        id: d.id,
        guestName: w.guestName,
        relationship: w.relationship || '',
        message: w.message,
        approved: Boolean(w.approved),
        ownerUid: w.ownerUid || '',
        createdAt: toIso(w.createdAt),
      });
    });
    wishes.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/wishes`);
  }

  if (guestCode) {
    const cleanCode = guestCode.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleanCode) {
      try {
        const gSnap = await getDoc(doc(db, 'invitations', invitationId, 'guests', cleanCode));
        if (gSnap.exists()) {
          const g = gSnap.data();
          matchedGuest = {
            id: gSnap.id,
            guestCode: g.guestCode,
            name: g.name,
            maxSeats: Number(g.maxSeats || 2),
            group: (g.group as GuestGroup) || 'all',
            tableNumber: g.tableNumber || '',
            seatLabel: g.seatLabel || '',
            rsvpStatus: g.rsvpStatus || 'pending',
            publicTableLookup: Boolean(g.publicTableLookup),
            ownerUid: g.ownerUid || '',
          };
        }
      } catch (error) {
        console.warn('Guest code lookup skipped:', error);
      }
    }
  }

  // Public guest roster listing is intentionally disabled (privacy + Find Your Table removed).

  return { media, wishes, matchedGuest, publicGuests };
}

export async function submitGuestRsvp(
  invitationId: string,
  ownerUid: string,
  payload: {
    guestName: string;
    phone: string;
    attending: boolean;
    seats: number;
    mealChoice: string;
    notes: string;
    guestCode: string;
  }
): Promise<string> {
  const path = `invitations/${invitationId}/rsvps`;
  try {
    const appCheck = await getAppCheckToken();
    const response = await fetch('/api/public', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(appCheck ? { 'X-Firebase-AppCheck': appCheck } : {}),
      },
      body: JSON.stringify({
        action: 'rsvp',
        invitationId,
        ownerUid: ownerUid || '',
        guestName: payload.guestName.trim().slice(0, 120),
        phone: payload.phone.trim().slice(0, 40),
        attending: Boolean(payload.attending),
        seats: Math.max(0, Math.min(20, Math.round(payload.seats))),
        mealChoice: payload.mealChoice.trim().slice(0, 80),
        notes: payload.notes.trim().slice(0, 500),
        guestCode: payload.guestCode.trim().slice(0, 64),
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!response.ok || !body.id) {
      throw new Error(body.error || 'Unable to submit RSVP.');
    }
    return body.id;
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) throw error;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitGuestWish(
  invitationId: string,
  ownerUid: string,
  autoApprove: boolean,
  payload: {
    guestName: string;
    relationship: string;
    message: string;
  }
): Promise<WishEntry> {
  const path = `invitations/${invitationId}/wishes`;
  try {
    const appCheck = await getAppCheckToken();
    const response = await fetch('/api/public', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(appCheck ? { 'X-Firebase-AppCheck': appCheck } : {}),
      },
      body: JSON.stringify({
        action: 'wish',
        invitationId,
        ownerUid: ownerUid || '',
        approved: Boolean(autoApprove),
        guestName: payload.guestName.trim().slice(0, 100),
        relationship: payload.relationship.trim().slice(0, 80),
        message: payload.message.trim().slice(0, 600),
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!response.ok || !body.id) {
      throw new Error(body.error || 'Could not send blessing.');
    }
    return {
      id: body.id,
      guestName: payload.guestName.trim(),
      relationship: payload.relationship.trim(),
      message: payload.message.trim(),
      approved: Boolean(autoApprove),
      ownerUid,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) throw error;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function findCoupleInvitations(user: User, isAdminUser: boolean): Promise<InvitationDoc[]> {
  if (!user.emailVerified && !isAdminUser) {
    return [];
  }

  const results = new Map<string, InvitationDoc>();

  if (isAdminUser) {
    try {
      const snap = await getDocs(collection(db, 'invitations'));
      snap.forEach((d) => results.set(d.id, hydrateInvitation(d.id, d.data())));
      return Array.from(results.values());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'invitations');
    }
  }

  // 1. Check coupleAccess by email to claim any newly provisioned invitations
  if (user.email) {
    try {
      const accessQ = query(collection(db, 'coupleAccess'), where('email', '==', user.email.toLowerCase()));
      const accessSnap = await getDocs(accessQ);
      for (const accessDoc of accessSnap.docs) {
        const accessData = accessDoc.data();
        const invId = String(accessData.invitationId);
        if (!accessData.uid) {
          await updateDoc(doc(db, 'coupleAccess', accessDoc.id), {
            uid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
        const invSnap = await getDoc(doc(db, 'invitations', invId));
        if (invSnap.exists()) {
          const invData = invSnap.data();
          if (invData.status === 'deleted') {
            continue;
          }
          if (!invData.ownerUid) {
            await updateDoc(doc(db, 'invitations', invId), {
              ownerUid: user.uid,
              updatedAt: serverTimestamp(),
            });
            invData.ownerUid = user.uid;
          }
          results.set(invSnap.id, hydrateInvitation(invSnap.id, invData));
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'coupleAccess');
    }
  }

  // 2. Also list invitations directly owned by user.uid
  try {
    const ownedQ = query(collection(db, 'invitations'), where('ownerUid', '==', user.uid));
    const ownedSnap = await getDocs(ownedQ);
    ownedSnap.forEach((d) => {
      if (d.data().status === 'deleted') return;
      results.set(d.id, hydrateInvitation(d.id, d.data()));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }

  return Array.from(results.values());
}

export async function fetchInvitationById(invitationId: string): Promise<InvitationDoc | null> {
  if (!invitationId) return null;
  try {
    const snap = await getDoc(doc(db, 'invitations', invitationId));
    if (!snap.exists()) return null;
    return hydrateInvitation(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `invitations/${invitationId}`);
  }
}

export async function fetchStudioSubcollections(
  invitationId: string,
  ownerUid: string,
  isAdminUser: boolean
): Promise<{
  guests: GuestRecord[];
  rsvps: RsvpSubmission[];
  wishes: WishEntry[];
  media: MediaAsset[];
}> {
  const guests: GuestRecord[] = [];
  const rsvps: RsvpSubmission[] = [];
  const wishes: WishEntry[] = [];
  const media: MediaAsset[] = [];

  try {
    const gQuery = isAdminUser
      ? collection(db, 'invitations', invitationId, 'guests')
      : query(collection(db, 'invitations', invitationId, 'guests'), where('ownerUid', '==', ownerUid));
    const gSnap = await getDocs(gQuery);
    gSnap.forEach((d) => {
      const g = d.data();
      guests.push({
        id: d.id,
        guestCode: g.guestCode,
        name: g.name,
        maxSeats: Number(g.maxSeats || 1),
        group: (g.group as GuestGroup) || 'all',
        tableNumber: g.tableNumber || '',
        seatLabel: g.seatLabel || '',
        rsvpStatus: g.rsvpStatus || 'pending',
        publicTableLookup: Boolean(g.publicTableLookup),
        ownerUid: g.ownerUid || '',
        createdAt: toIso(g.createdAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/guests`);
  }

  try {
    const rQuery = isAdminUser
      ? collection(db, 'invitations', invitationId, 'rsvps')
      : query(collection(db, 'invitations', invitationId, 'rsvps'), where('ownerUid', '==', ownerUid));
    const rSnap = await getDocs(rQuery);
    rSnap.forEach((d) => {
      const r = d.data();
      rsvps.push({
        id: d.id,
        guestName: r.guestName,
        phone: r.phone || '',
        attending: Boolean(r.attending),
        seats: Number(r.seats || 0),
        mealChoice: r.mealChoice || '',
        notes: r.notes || '',
        guestCode: r.guestCode || '',
        ownerUid: r.ownerUid || '',
        createdAt: toIso(r.createdAt),
      });
    });
    rsvps.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/rsvps`);
  }

  try {
    const wQuery = isAdminUser
      ? collection(db, 'invitations', invitationId, 'wishes')
      : query(collection(db, 'invitations', invitationId, 'wishes'), where('ownerUid', '==', ownerUid));
    const wSnap = await getDocs(wQuery);
    wSnap.forEach((d) => {
      const w = d.data();
      wishes.push({
        id: d.id,
        guestName: w.guestName,
        relationship: w.relationship || '',
        message: w.message,
        approved: Boolean(w.approved),
        ownerUid: w.ownerUid || '',
        createdAt: toIso(w.createdAt),
      });
    });
    wishes.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/wishes`);
  }

  try {
    const mSnap = await getDocs(collection(db, 'invitations', invitationId, 'media'));
    mSnap.forEach((d) => {
      const m = d.data();
      media.push({
        id: d.id,
        kind: m.kind,
        dataUrl: m.dataUrl || '',
        storagePath: m.storagePath || '',
        caption: m.caption || '',
        sortOrder: Number(m.sortOrder || 0),
        ownerUid: m.ownerUid || '',
        createdAt: toIso(m.createdAt),
      });
    });
    media.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `invitations/${invitationId}/media`);
  }

  return { guests, rsvps, wishes, media };
}

export async function saveCoupleInvitation(
  invitation: InvitationDoc,
  customDesigns: DesignTemplate[] = [],
  options?: { syncExpiryToEvents?: boolean }
): Promise<string | undefined> {
  const path = `invitations/${invitation.id}`;
  try {
    const planRules = PLAN_DEFINITIONS[invitation.plan];
    const matchedCustom = customDesigns.find((d) => d.id === invitation.designId);
    const customAllowed = matchedCustom
      ? matchedCustom.tierAccess === 'all' ||
        invitation.plan === 'premium' ||
        (matchedCustom.tierAccess === 'standard' && invitation.plan === 'standard')
      : invitation.plan !== 'basic' && /^[a-zA-Z0-9_-]{1,80}$/.test(invitation.designId);

    const safeDesignId =
      planRules.allowedDesigns.includes(invitation.designId as BuiltinDesignId) || customAllowed
        ? invitation.designId
        : 'shwe-maroon';

    const limitedEvents = invitation.events.slice(0, planRules.maxEvents);
    let nextExpiryIso: string | undefined;
    let nextExpiryTs: Timestamp | undefined;
    if (options?.syncExpiryToEvents && latestEventDate(limitedEvents)) {
      const candidate = computePostEventExpiryDate(limitedEvents, Date.now(), {
        ensureMinDaysFromNow: false,
      });
      if (candidate.getTime() > Date.now()) {
        nextExpiryTs = Timestamp.fromDate(candidate);
        nextExpiryIso = candidate.toISOString();
      }
    }

    const patch: Record<string, unknown> = {
      designId: safeDesignId,
      paletteId: invitation.paletteId,
      customAccentColor: invitation.customAccentColor || '',
      ...(invitation.customSurfaceColors ? { customSurfaceColors: invitation.customSurfaceColors } : {}),
      ...(invitation.displayFont ? { displayFont: invitation.displayFont } : {}),
      ...(invitation.heroStyle ? { heroStyle: invitation.heroStyle } : {}),
      ...(invitation.cardPlacements?.length
        ? { cardPlacements: serializeCardPlacements(invitation.cardPlacements) }
        : {}),
      autoApproveWishes: Boolean(invitation.autoApproveWishes),
      thankYouMode: planRules.thankYouMode ? Boolean(invitation.thankYouMode) : false,
      visibleSections: invitation.visibleSections,
      content: invitation.content,
      events: limitedEvents,
      giftAccounts: invitation.giftAccounts.slice(0, 6),
      musicConfig: invitation.musicConfig || { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
      videoConfig: invitation.videoConfig || { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
      rsvpConfig: invitation.rsvpConfig,
      eventType: invitation.eventType || 'wedding',
      ...(nextExpiryTs ? { expiresAt: nextExpiryTs } : {}),
      ...(invitation.events[0]?.dateTimeIso && (invitation.verifiedBadge || invitation.needsReview || nextExpiryTs)
        ? { primaryEventAt: Timestamp.fromDate(new Date(invitation.events[0].dateTimeIso)) }
        : {}),
      ...(invitation.verifiedBadge || invitation.needsReview
        ? {
            verifiedBadge: Boolean(invitation.verifiedBadge),
            needsReview: Boolean(invitation.needsReview),
            reviewReasons: invitation.reviewReasons || [],
          }
        : {}),
      ...(invitation.customDomain ? { customDomain: invitation.customDomain } : {}),
      ...(invitation.guestAlbum ? { guestAlbum: true } : {}),
      updatedAt: serverTimestamp(),
    };

    if (nextExpiryTs && invitation.slug) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'invitations', invitation.id), patch);
      batch.update(doc(db, 'slugs', invitation.slug), {
        expiresAt: nextExpiryTs,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'invitations', invitation.id), patch);
    }

    return nextExpiryIso;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addGuestsBatch(
  invitationId: string,
  ownerUid: string,
  entries: Array<{ name: string; maxSeats: number; group: GuestGroup; tableNumber: string }>
): Promise<GuestRecord[]> {
  const created: GuestRecord[] = [];
  const batch = writeBatch(db);

  entries.forEach((entry) => {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    let suffix = '';
    for (let i = 0; i < bytes.length; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const guestCode = `g_${suffix}`;
    const ref = doc(db, 'invitations', invitationId, 'guests', guestCode);
    batch.set(ref, {
      guestCode,
      name: entry.name.trim().slice(0, 120),
      maxSeats: Math.max(1, Math.min(20, entry.maxSeats || 2)),
      group: entry.group,
      tableNumber: entry.tableNumber.trim().slice(0, 40),
      seatLabel: '',
      rsvpStatus: 'pending',
      publicTableLookup: false,
      ownerUid: ownerUid || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    created.push({
      id: guestCode,
      guestCode,
      name: entry.name.trim(),
      maxSeats: entry.maxSeats || 2,
      group: entry.group,
      tableNumber: entry.tableNumber.trim(),
      seatLabel: '',
      rsvpStatus: 'pending',
      publicTableLookup: false,
      ownerUid: ownerUid || '',
    });
  });

  try {
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invitations/${invitationId}/guests`);
  }
}

export async function deleteGuestRecord(invitationId: string, guestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'invitations', invitationId, 'guests', guestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/guests/${guestId}`);
  }
}

export async function updateGuestRecord(
  invitationId: string,
  guestId: string,
  patch: Partial<Pick<GuestRecord, 'tableNumber' | 'maxSeats' | 'group' | 'name' | 'publicTableLookup'>>
): Promise<void> {
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.tableNumber !== undefined) data.tableNumber = String(patch.tableNumber).trim().slice(0, 40);
  if (patch.maxSeats !== undefined) data.maxSeats = Math.max(1, Math.min(20, Math.round(patch.maxSeats)));
  if (patch.group !== undefined) data.group = patch.group;
  if (patch.name !== undefined) data.name = String(patch.name).trim().slice(0, 120);
  if (patch.publicTableLookup !== undefined) data.publicTableLookup = Boolean(patch.publicTableLookup);
  try {
    await updateDoc(doc(db, 'invitations', invitationId, 'guests', guestId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}/guests/${guestId}`);
  }
}

export async function fetchOrdersForInvitation(invitationId: string, loginEmail: string): Promise<CommercialOrder[]> {
  const cleanId = invitationId.trim();
  const email = loginEmail.trim().toLowerCase();
  if (!cleanId || !email) return [];
  try {
    const q = query(
      collection(db, 'orders'),
      where('invitationId', '==', cleanId),
      where('loginEmail', '==', email)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const o = d.data();
      return {
        id: d.id,
        invitationId: o.invitationId,
        slug: o.slug,
        coupleName: o.coupleName,
        loginEmail: o.loginEmail,
        plan: o.plan as PlanTier,
        priceMmk: Number(o.priceMmk || 0),
        paid: Boolean(o.paid),
        paymentMethod: o.paymentMethod || 'KBZPay',
        expiresAt: toIso(o.expiresAt),
        kind: o.kind || 'plan',
        billingState: o.billingState,
        paymentRef: o.paymentRef || '',
        createdAt: toIso(o.createdAt),
        updatedAt: toIso(o.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateWishApproval(invitationId: string, wishId: string, approved: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'invitations', invitationId, 'wishes', wishId), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}/wishes/${wishId}`);
  }
}

export async function removeWishEntry(invitationId: string, wishId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'invitations', invitationId, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/wishes/${wishId}`);
  }
}

const SINGLE_SLOT_MEDIA_KINDS = new Set<MediaAsset['kind']>(['hero', 'groom', 'bride', 'kbzqr', 'waveqr']);

async function deleteStoragePathSafe(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    /* Object may already be absent or stored inline. */
  }
}

export async function saveMediaAsset(
  invitationId: string,
  ownerUid: string,
  asset: { kind: MediaAsset['kind']; dataUrl: string; caption: string; sortOrder: number },
  options?: { flagReview?: boolean }
): Promise<MediaAsset> {
  const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const isCardPhoto = ['hero', 'groom', 'bride', 'gallery', 'album'].includes(asset.kind);
  const isSingleSlot = SINGLE_SLOT_MEDIA_KINDS.has(asset.kind);

  let existingSameKindDocs: Array<{ id: string; storagePath: string }> = [];
  if (isSingleSlot) {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'invitations', invitationId, 'media'), where('kind', '==', asset.kind))
      );
      existingSameKindDocs = existingSnap.docs.map((d) => ({
        id: d.id,
        storagePath: String(d.data().storagePath || ''),
      }));
    } catch {
      existingSameKindDocs = [];
    }
  }

  const invRef = doc(db, 'invitations', invitationId);
  let preAdjustedCount: number | null = null;
  if (isCardPhoto && isSingleSlot && existingSameKindDocs.length > 0 && asset.dataUrl.startsWith('data:')) {
    try {
      const invSnap = await getDoc(invRef);
      const currentCount = Number(invSnap.data()?.mediaCount || 0);
      const plan = (invSnap.data()?.plan as PlanTier) || 'basic';
      const cap = PLAN_DEFINITIONS[plan]?.photoCap ?? 3;
      if (currentCount >= cap) {
        const reducedCount = Math.max(0, currentCount - existingSameKindDocs.length);
        await updateDoc(invRef, { mediaCount: reducedCount, updatedAt: serverTimestamp() });
        preAdjustedCount = reducedCount;
      }
    } catch {
      /* Continue with Storage upload fallback if needed. */
    }
  }

  let resolvedUrl = asset.dataUrl;
  let storagePath: string | undefined;
  if (asset.dataUrl.startsWith('data:')) {
    try {
      const cdnUrl = await uploadMediaBlob(invitationId, mediaId, asset.dataUrl);
      if (cdnUrl.startsWith('https://')) {
        resolvedUrl = cdnUrl;
        storagePath = `invitations/${invitationId}/${mediaId}`;
      }
    } catch {
      /* Fall back to compressed inline WebP if Storage upload fails. */
    }
  }
  const payload = {
    kind: asset.kind,
    dataUrl: resolvedUrl,
    ...(storagePath ? { storagePath } : {}),
    caption: asset.caption.slice(0, 160),
    sortOrder: asset.sortOrder,
    ownerUid: ownerUid || '',
    createdAt: serverTimestamp(),
  };
  try {
    if (isCardPhoto || isSingleSlot || options?.flagReview) {
      const invSnap = await getDoc(invRef);
      const currentCount = preAdjustedCount !== null ? preAdjustedCount : Number(invSnap.data()?.mediaCount || 0);
      const removedCardSlots = preAdjustedCount !== null ? 0 : isCardPhoto ? existingSameKindDocs.length : 0;
      const batch = writeBatch(db);
      existingSameKindDocs.forEach((oldDoc) => {
        batch.delete(doc(db, 'invitations', invitationId, 'media', oldDoc.id));
      });
      batch.set(doc(db, 'invitations', invitationId, 'media', mediaId), payload);
      const parentPatch: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (isCardPhoto) {
        parentPatch.mediaCount = Math.max(0, currentCount - removedCardSlots) + 1;
      }
      if (options?.flagReview) {
        parentPatch.needsReview = true;
        parentPatch.verifiedBadge = false;
        parentPatch.reviewReasons = ['gift_qr'];
      }
      batch.update(invRef, parentPatch);
      await batch.commit();
    } else {
      await setDoc(doc(db, 'invitations', invitationId, 'media', mediaId), payload);
    }
    if (existingSameKindDocs.length > 0) {
      await Promise.allSettled(existingSameKindDocs.map((oldDoc) => deleteStoragePathSafe(oldDoc.storagePath)));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invitations/${invitationId}/media/${mediaId}`);
  }
  return {
    id: mediaId,
    kind: asset.kind,
    dataUrl: resolvedUrl,
    ...(storagePath ? { storagePath } : {}),
    caption: asset.caption,
    sortOrder: asset.sortOrder,
    ownerUid,
    createdAt: new Date().toISOString(),
  };
}

export async function removeMediaAsset(
  invitationId: string,
  mediaId: string,
  decrementCardCount = false,
  storagePath?: string
): Promise<void> {
  try {
    let targetStoragePath = storagePath || '';
    if (!targetStoragePath) {
      try {
        const mediaSnap = await getDoc(doc(db, 'invitations', invitationId, 'media', mediaId));
        targetStoragePath = String(mediaSnap.data()?.storagePath || '');
      } catch {
        targetStoragePath = '';
      }
    }
    if (decrementCardCount) {
      const invRef = doc(db, 'invitations', invitationId);
      const invSnap = await getDoc(invRef);
      const currentCount = Number(invSnap.data()?.mediaCount || 0);
      const batch = writeBatch(db);
      batch.delete(doc(db, 'invitations', invitationId, 'media', mediaId));
      batch.update(invRef, {
        mediaCount: Math.max(0, currentCount - 1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'invitations', invitationId, 'media', mediaId));
    }
    if (targetStoragePath) {
      await deleteStoragePathSafe(targetStoragePath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/media/${mediaId}`);
  }
}

export async function isSlugAvailable(rawSlug: string): Promise<boolean> {
  const cleanSlug = rawSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-|-$/g, '');
  if (!/^[a-z0-9-]{2,80}$/.test(cleanSlug)) return false;
  if (isReservedSlug(cleanSlug)) return false;
  try {
    const snap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!snap.exists()) return true;
    const data = snap.data();
    if (
      data.status === 'reserved' &&
      data.reservedUntil &&
      typeof data.reservedUntil.toDate === 'function' &&
      data.reservedUntil.toDate().getTime() < Date.now()
    ) {
      return true;
    }
    if (
      data.expiresAt &&
      typeof data.expiresAt.toDate === 'function' &&
      data.expiresAt.toDate().getTime() <= Date.now()
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

// --- Admin Console Services ---
export async function fetchAllAdminOrders(): Promise<CommercialOrder[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const o = d.data();
      return {
        id: d.id,
        invitationId: o.invitationId,
        slug: o.slug,
        coupleName: o.coupleName,
        loginEmail: o.loginEmail,
        plan: o.plan as PlanTier,
        priceMmk: Number(o.priceMmk || 0),
        paid: Boolean(o.paid),
        paymentMethod: o.paymentMethod || 'KBZPay',
        expiresAt: toIso(o.expiresAt),
        kind: o.kind || 'plan',
        billingState: o.billingState,
        paymentRef: o.paymentRef || '',
        createdAt: toIso(o.createdAt),
        updatedAt: toIso(o.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function provisionCoupleTenant(input: {
  slug: string;
  loginEmail: string;
  coupleName: string;
  plan: PlanTier;
  priceMmk: number;
  expiresAtIso: string;
  designId: DesignId;
  customDesignTemplate?: DesignTemplate;
  paymentMethod?: string;
  templateSource?: InvitationDoc;
  ownerUidOverride?: string;
  eventType?: InvitationDoc['eventType'];
}): Promise<{ invitationId: string; orderId: string }> {
  const cleanSlug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const invitationId = `inv_${cleanSlug}_${Math.random().toString(36).slice(2, 6)}`;
  const orderId = `ord_${cleanSlug}_${Math.random().toString(36).slice(2, 6)}`;
  const expiresTs = Timestamp.fromDate(new Date(input.expiresAtIso));
  const builtinDemo = DEMO_INVITATIONS[input.designId as BuiltinDesignId];
  const baseTemplate = input.templateSource || builtinDemo || DEMO_INVITATIONS['shwe-maroon'];
  const eventSample =
    !input.templateSource && input.eventType && input.eventType !== 'wedding'
      ? sampleInvitationFor(input.eventType)
      : null;
  const contentTemplate = eventSample
    ? {
        ...baseTemplate,
        content: eventSample.content,
        events: eventSample.events,
        visibleSections: eventSample.visibleSections,
        autoApproveWishes: eventSample.autoApproveWishes,
      }
    : baseTemplate;
  const palette = input.customDesignTemplate
    ? designTemplateToPalette(input.customDesignTemplate)
    : DESIGN_CATALOG[input.designId as BuiltinDesignId]?.palettes[0] ||
      DESIGN_CATALOG['shwe-maroon'].palettes[0];

  const batch = writeBatch(db);

  batch.set(doc(db, 'invitations', invitationId), {
    slug: cleanSlug,
    ownerUid: input.ownerUidOverride || '',
    status: 'active',
    plan: input.plan,
    expiresAt: expiresTs,
    designId: input.designId,
    paletteId: input.customDesignTemplate ? palette.id : baseTemplate.paletteId || palette.id,
    customAccentColor: input.customDesignTemplate ? palette.accent : baseTemplate.customAccentColor || palette.accent,
    autoApproveWishes: contentTemplate.autoApproveWishes ?? true,
    thankYouMode: false,
    visibleSections: contentTemplate.visibleSections || { ...DEFAULT_VISIBLE_SECTIONS },
    content: contentTemplate.content,
    events: contentTemplate.events,
    giftAccounts: baseTemplate.giftAccounts,
    musicConfig: baseTemplate.musicConfig || { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
    videoConfig: baseTemplate.videoConfig || { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
    rsvpConfig: baseTemplate.rsvpConfig,
    eventType: input.eventType || baseTemplate.eventType || 'wedding',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'slugs', cleanSlug), {
    invitationId,
    status: 'active',
    expiresAt: expiresTs,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'coupleAccess', invitationId), {
    email: input.loginEmail.trim().toLowerCase(),
    invitationId,
    uid: input.ownerUidOverride || '',
    role: 'couple',
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'orders', orderId), {
    invitationId,
    slug: cleanSlug,
    coupleName: input.coupleName.trim().slice(0, 140),
    loginEmail: input.loginEmail.trim().toLowerCase(),
    plan: input.plan,
    priceMmk: Math.round(input.priceMmk),
    paid: false,
    paymentMethod: input.paymentMethod || 'KBZPay',
    expiresAt: expiresTs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { invitationId, orderId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function toggleOrderPaidStatus(orderId: string, paid: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      paid,
      billingState: paid ? 'paid' : 'unpaid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function verifyOrderAndActivateInvitation(
  orderId: string,
  invitationId: string,
  slug: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), {
    paid: true,
    billingState: 'paid',
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'invitations', invitationId), {
    status: 'active',
    billingState: 'paid',
    updatedAt: serverTimestamp(),
  });
  if (slug) {
    batch.update(doc(db, 'slugs', slug), {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function extendOrderExpiry(
  orderId: string,
  invitationId: string,
  slug: string,
  currentExpiryIso: string,
  days = 30
): Promise<string> {
  const baseDate = new Date(currentExpiryIso);
  const start = baseDate.getTime() > Date.now() ? baseDate : new Date();
  const next = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  const nextTs = Timestamp.fromDate(next);

  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), { expiresAt: nextTs, updatedAt: serverTimestamp() });
  batch.update(doc(db, 'invitations', invitationId), { expiresAt: nextTs, updatedAt: serverTimestamp() });
  batch.update(doc(db, 'slugs', slug), { expiresAt: nextTs, updatedAt: serverTimestamp() });

  try {
    await batch.commit();
    return next.toISOString();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateInvitationStatusAndPlan(
  orderId: string,
  invitationId: string,
  slug: string,
  updates: { status?: InvitationStatus; plan?: PlanTier }
): Promise<void> {
  const batch = writeBatch(db);
  const invPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  const slugPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  const ordPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (updates.status) {
    invPatch.status = updates.status;
    slugPatch.status = updates.status;
  }
  if (updates.plan) {
    invPatch.plan = updates.plan;
    ordPatch.plan = updates.plan;
    ordPatch.priceMmk = PLAN_DEFINITIONS[updates.plan].priceMmk;
  }

  batch.update(doc(db, 'invitations', invitationId), invPatch);
  if (updates.status) {
    batch.update(doc(db, 'slugs', slug), slugPatch);
  }
  if (updates.plan) {
    batch.update(doc(db, 'orders', orderId), ordPatch);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}`);
  }
}

export async function seedFiveDemoCouples(adminUid: string, adminEmail: string): Promise<number> {
  const designs = Object.keys(DEMO_INVITATIONS) as DesignId[];
  let count = 0;

  for (const designId of designs) {
    const demo = DEMO_INVITATIONS[designId];
    const invId = `inv_${demo.slug}`;
    const orderId = `ord_${demo.slug}`;
    const [existingSlug, existingInv] = await Promise.all([
      getDoc(doc(db, 'slugs', demo.slug)),
      getDoc(doc(db, 'invitations', invId)),
    ]);
    if (existingSlug.exists() || existingInv.exists()) {
      continue;
    }
    const expiresTs = Timestamp.fromDate(
      computePostEventExpiryDate(demo.events, Date.now(), { ensureMinDaysFromNow: true })
    );
    const batch = writeBatch(db);

    batch.set(doc(db, 'invitations', invId), {
      slug: demo.slug,
      ownerUid: adminUid,
      status: 'active',
      plan: 'premium',
      expiresAt: expiresTs,
      designId: demo.designId,
      paletteId: demo.paletteId,
      customAccentColor: demo.customAccentColor,
      autoApproveWishes: true,
      thankYouMode: false,
      visibleSections: demo.visibleSections,
      content: demo.content,
      events: demo.events,
      giftAccounts: demo.giftAccounts,
      musicConfig: demo.musicConfig || { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
      rsvpConfig: demo.rsvpConfig,
      eventType: 'wedding',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'slugs', demo.slug), {
      invitationId: invId,
      status: 'active',
      expiresAt: expiresTs,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'coupleAccess', invId), {
      email: adminEmail.toLowerCase(),
      invitationId: invId,
      uid: adminUid,
      role: 'couple',
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'orders', orderId), {
      invitationId: invId,
      slug: demo.slug,
      coupleName: `${demo.content.en.groomName} & ${demo.content.en.brideName}`,
      loginEmail: adminEmail.toLowerCase(),
      plan: 'premium',
      priceMmk: PLAN_DEFINITIONS.premium.priceMmk,
      paid: true,
      paymentMethod: 'Demo Seed',
      expiresAt: expiresTs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    DEMO_GUESTS.forEach((g) => {
      batch.set(doc(db, 'invitations', invId, 'guests', g.guestCode), {
        guestCode: g.guestCode,
        name: g.name,
        maxSeats: g.maxSeats,
        group: g.group,
        tableNumber: g.tableNumber,
        seatLabel: g.seatLabel,
        rsvpStatus: g.rsvpStatus,
        publicTableLookup: false,
        ownerUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEMO_WISHES.forEach((w, idx) => {
      batch.set(doc(db, 'invitations', invId, 'wishes', `seed_wish_${idx + 1}`), {
        guestName: w.guestName,
        relationship: w.relationship,
        message: w.message,
        approved: true,
        ownerUid: adminUid,
        createdAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
      count += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `invitations/${invId}`);
    }
  }

  return count;
}

function hydrateDesignTemplate(id: string, data: Record<string, unknown>): DesignTemplate {
  const rawGrad = (data.gradient as Partial<GradientSpec>) || {};
  return {
    id: String(data.id || id),
    nameEn: String(data.nameEn || 'Custom Wedding Design'),
    nameMy: String(data.nameMy || ''),
    tagline: data.tagline ? String(data.tagline) : undefined,
    ritualLabel: data.ritualLabel ? String(data.ritualLabel) : undefined,
    motifLabel: data.motifLabel ? String(data.motifLabel) : undefined,
    status: (data.status as 'published' | 'draft') || 'draft',
    tierAccess: (data.tierAccess as 'all' | 'standard' | 'premium') || 'standard',
    baseLayout: (data.baseLayout as BaseLayoutId) || 'editorial',
    gradient: {
      bgFrom: String(rawGrad.bgFrom || '#FDFBF7'),
      bgVia: String(rawGrad.bgVia || '#F7F1E7'),
      bgTo: String(rawGrad.bgTo || '#EDE2D0'),
      angle: typeof rawGrad.angle === 'number' ? rawGrad.angle : 145,
    },
    surface: String(data.surface || '#FFFFFF'),
    text: String(data.text || '#1F1A17'),
    muted: String(data.muted || '#665B53'),
    accent: String(data.accent || '#9A6F2B'),
    accentSecondary: String(data.accentSecondary || '#7E2B38'),
    accentText: String(data.accentText || '#FFFFFF'),
    displayFont: (data.displayFont as DisplayFontId) || 'plus-jakarta',
    bodyFont: (data.bodyFont as BodyFontId) || 'dm-sans',
    borderRadius: (data.borderRadius as BorderRadiusId) || 'subtle-8',
    shadowPreset: (data.shadowPreset as ShadowPresetId) || 'elevated-3d',
    borderStyle: (data.borderStyle as BorderStyleId) || 'hairline',
    kanoteBorderMode: (data.kanoteBorderMode as KanoteBorderMode) || 'none',
    kanotePatternId: String(data.kanotePatternId || 'kanote-lotus-scroll'),
    customSvg: data.customSvg as SanitizedSvgData | undefined,
    ritualStyle: (data.ritualStyle as RitualStyleId) || 'silk-veil',
    presentation: data.presentation as DesignTemplate['presentation'],
    createdByUid: String(data.createdByUid || ''),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function fetchPublishedDesigns(): Promise<DesignTemplate[]> {
  try {
    const q = query(collection(db, 'designs'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateDesignTemplate(d.id, d.data() as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchDesignById(designId: string): Promise<DesignTemplate | null> {
  try {
    const snap = await getDoc(doc(db, 'designs', designId));
    if (!snap.exists()) return null;
    return hydrateDesignTemplate(snap.id, snap.data() as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function fetchAllAdminDesigns(): Promise<DesignTemplate[]> {
  try {
    const snap = await getDocs(collection(db, 'designs'));
    return snap.docs
      .map((d) => hydrateDesignTemplate(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'designs');
    return [];
  }
}

export async function saveDesignTemplate(template: DesignTemplate): Promise<void> {
  const cleanId = template.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const ref = doc(db, 'designs', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      id: cleanId,
      nameEn: template.nameEn.trim().slice(0, 100),
      nameMy: (template.nameMy || '').trim().slice(0, 140),
      tagline: (template.tagline || '').trim().slice(0, 160),
      ritualLabel: (template.ritualLabel || '').trim().slice(0, 140),
      motifLabel: (template.motifLabel || '').trim().slice(0, 140),
      status: template.status,
      tierAccess: template.tierAccess,
      baseLayout: template.baseLayout,
      gradient: {
        bgFrom: template.gradient.bgFrom,
        bgVia: template.gradient.bgVia,
        bgTo: template.gradient.bgTo,
        angle: Number(template.gradient.angle) || 145,
      },
      surface: template.surface,
      text: template.text,
      muted: template.muted,
      accent: template.accent,
      accentSecondary: template.accentSecondary,
      accentText: template.accentText,
      displayFont: template.displayFont,
      bodyFont: template.bodyFont,
      borderRadius: template.borderRadius,
      shadowPreset: template.shadowPreset,
      borderStyle: template.borderStyle,
      kanoteBorderMode: template.kanoteBorderMode,
      kanotePatternId: template.kanotePatternId,
      ritualStyle: template.ritualStyle,
      ...(template.presentation ? { presentation: template.presentation } : {}),
      createdByUid: template.createdByUid,
      updatedAt: serverTimestamp(),
    };

    if (template.customSvg && template.customSvg.elements.length > 0) {
      payload.customSvg = {
        viewBox: template.customSvg.viewBox.slice(0, 64),
        elements: template.customSvg.elements.slice(0, 80),
      };
    }

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      payload.createdAt = existingData.createdAt || serverTimestamp();
      await updateDoc(ref, payload);
    } else {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `designs/${cleanId}`);
  }
}

export async function deleteDesignTemplate(designId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'designs', designId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `designs/${designId}`);
  }
}

async function deleteInvitationSubcollection(
  invitationId: string,
  subcollection: 'guests' | 'rsvps' | 'wishes' | 'media'
): Promise<void> {
  const snap = await getDocs(collection(db, 'invitations', invitationId, subcollection));
  const docs = snap.docs;
  if (subcollection === 'media') {
    await Promise.allSettled(
      docs.map((d) => {
        const path = String(d.data().storagePath || `invitations/${invitationId}/${d.id}`);
        return deleteStoragePathSafe(path);
      })
    );
  }
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/** Hide a wedding from the host studio and guest links while keeping the stored records. */
export async function softDeleteInvitation(params: {
  invitationId: string;
  slug: string;
}): Promise<void> {
  const cleanId = params.invitationId.trim();
  const cleanSlug = params.slug.trim().toLowerCase();
  if (!cleanId || !cleanSlug) {
    throw new Error('Missing invitation id or slug.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'invitations', cleanId), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'slugs', cleanSlug), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${cleanId}`);
  }
}

/** Permanently remove an invitation, its slug, access mapping, storage blobs, pending orders, and subcollections. */
export async function deleteInvitation(params: {
  invitationId: string;
  slug: string;
  orderId?: string;
}): Promise<void> {
  const { invitationId, slug, orderId } = params;
  const cleanId = invitationId.trim();
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanId || !cleanSlug) {
    throw new Error('Missing invitation id or slug.');
  }

  try {
    const userEmail = (auth.currentUser?.email || '').trim().toLowerCase();
    const isAdminCaller = userEmail === ADMIN_EMAIL;
    const orderIdsToDelete = new Set<string>(orderId ? [orderId] : []);
    try {
      const ordersQuery = isAdminCaller
        ? query(collection(db, 'orders'), where('invitationId', '==', cleanId))
        : userEmail
          ? query(
              collection(db, 'orders'),
              where('invitationId', '==', cleanId),
              where('loginEmail', '==', userEmail)
            )
          : null;
      if (ordersQuery) {
        const orderSnap = await getDocs(ordersQuery);
        orderSnap.docs.forEach((d) => {
          if (isAdminCaller || d.data().paid === false) {
            orderIdsToDelete.add(d.id);
          }
        });
      }
    } catch {
      /* Proceed cleanly if no readable matching orders exist. */
    }

    if (orderIdsToDelete.size > 0) {
      const orderBatch = writeBatch(db);
      orderIdsToDelete.forEach((id) => orderBatch.delete(doc(db, 'orders', id)));
      await orderBatch.commit().catch(() => undefined);
    }

    await Promise.all([
      deleteInvitationSubcollection(cleanId, 'guests'),
      deleteInvitationSubcollection(cleanId, 'rsvps'),
      deleteInvitationSubcollection(cleanId, 'wishes'),
      deleteInvitationSubcollection(cleanId, 'media'),
    ]);

    const batch = writeBatch(db);
    batch.delete(doc(db, 'invitations', cleanId));
    batch.delete(doc(db, 'slugs', cleanSlug));
    batch.delete(doc(db, 'coupleAccess', cleanId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${cleanId}`);
  }
}

/** Permanently remove all invitations whose post-event window has ended. */
export async function purgeExpiredInvitations(
  invitations: InvitationDoc[],
  orders: CommercialOrder[] = []
): Promise<number> {
  const expired = invitations.filter((inv) => isTimestampExpired(inv.expiresAt));
  let removed = 0;
  for (const inv of expired) {
    const matchingOrder = orders.find((o) => o.invitationId === inv.id && (!o.kind || o.kind === 'plan'));
    await deleteInvitation({
      invitationId: inv.id,
      slug: inv.slug,
      orderId: matchingOrder?.id,
    });
    removed += 1;
  }
  return removed;
}

export interface FamilyPreview {
  token: string;
  invitation: InvitationDoc;
  coverDataUrl: string;
  expiresAt: string;
}

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function publishFamilyPreview(
  invitation: InvitationDoc,
  coverDataUrl: string
): Promise<string> {
  const cover = coverDataUrl.length <= 80000 ? coverDataUrl : '';
  try {
    const appCheck = await getAppCheckToken();
    const response = await fetch('/api/public', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(appCheck ? { 'X-Firebase-AppCheck': appCheck } : {}),
      },
      body: JSON.stringify({
        action: 'preview',
        slugLabel: (invitation.slug || 'draft').slice(0, 80),
        designId: invitation.designId,
        paletteId: invitation.paletteId,
        customAccentColor: invitation.customAccentColor || '',
        ...(invitation.customSurfaceColors ? { customSurfaceColors: invitation.customSurfaceColors } : {}),
        ...(invitation.displayFont ? { displayFont: invitation.displayFont } : {}),
        ...(invitation.heroStyle ? { heroStyle: invitation.heroStyle } : {}),
        content: invitation.content,
        events: invitation.events.slice(0, 6),
        visibleSections: invitation.visibleSections,
        giftAccounts: invitation.giftAccounts.slice(0, 6),
        eventType: invitation.eventType || 'wedding',
        plan: invitation.plan,
        coverDataUrl: cover,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { token?: string; error?: string };
    if (!response.ok || !body.token) {
      throw new Error(body.error || 'Could not publish family preview.');
    }
    return body.token;
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) throw error;
    handleFirestoreError(error, OperationType.CREATE, 'previews');
  }
}

export async function fetchFamilyPreview(token: string): Promise<FamilyPreview | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(token)) return null;
  try {
    const snap = await getDoc(doc(db, 'previews', token));
    if (!snap.exists()) return null;
    const data = snap.data();
    const expiresAt = toIso(data.expiresAt);
    if (new Date(expiresAt).getTime() < Date.now()) return null;
    const base = createBlankForPreview();
    return {
      token,
      expiresAt,
      coverDataUrl: String(data.coverDataUrl || ''),
      invitation: {
        ...base,
        id: token,
        slug: String(data.slugLabel || 'draft'),
        status: 'draft',
        plan: (data.plan as PlanTier) || 'basic',
        designId: (data.designId as DesignId) || 'shwe-maroon',
        paletteId: String(data.paletteId || base.paletteId),
        customAccentColor: String(data.customAccentColor || ''),
        customSurfaceColors: data.customSurfaceColors as InvitationDoc['customSurfaceColors'],
        displayFont: data.displayFont as InvitationDoc['displayFont'],
        heroStyle: data.heroStyle as InvitationDoc['heroStyle'],
        content: (data.content as InvitationDoc['content']) || base.content,
        events: (data.events as InvitationDoc['events']) || base.events,
        visibleSections: {
          ...base.visibleSections,
          ...((data.visibleSections as InvitationDoc['visibleSections']) || {}),
        },
        giftAccounts: (data.giftAccounts as InvitationDoc['giftAccounts']) || [],
        eventType: (data.eventType as InvitationDoc['eventType']) || 'wedding',
      },
    };
  } catch {
    return null;
  }
}

function createBlankForPreview(): InvitationDoc {
  return {
    id: 'preview',
    slug: 'draft',
    ownerUid: '',
    status: 'draft',
    plan: 'basic',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    designId: 'shwe-maroon',
    paletteId: 'silk-pearl-champagne',
    customAccentColor: '',
    autoApproveWishes: false,
    thankYouMode: false,
    visibleSections: { ...DEFAULT_VISIBLE_SECTIONS },
    content: {
      en: {
        heroGreeting: '',
        brideName: '',
        brideTitle: '',
        brideBio: '',
        brideParents: '',
        groomName: '',
        groomTitle: '',
        groomBio: '',
        groomParents: '',
        monogramLetters: '',
        weddingDateLabel: '',
        lunarDateLabel: '',
        storyTitle: '',
        storyText: '',
        dressCodeTitle: '',
        dressCodeText: '',
        travelText: '',
        faqItems: [],
        liveStreamLabel: '',
        liveStreamUrl: '',
        giftNote: '',
        thankYouMessage: '',
      },
      my: {
        heroGreeting: '',
        brideName: '',
        brideTitle: '',
        brideBio: '',
        brideParents: '',
        groomName: '',
        groomTitle: '',
        groomBio: '',
        groomParents: '',
        monogramLetters: '',
        weddingDateLabel: '',
        lunarDateLabel: '',
        storyTitle: '',
        storyText: '',
        dressCodeTitle: '',
        dressCodeText: '',
        travelText: '',
        faqItems: [],
        liveStreamLabel: '',
        liveStreamUrl: '',
        giftNote: '',
        thankYouMessage: '',
      },
    },
    events: [],
    giftAccounts: [],
    rsvpConfig: { deadlineIso: '', askMeal: false, askNotes: false, maxPartySize: 4 },
  };
}

async function uploadMediaBlob(
  invitationId: string,
  mediaId: string,
  dataUrl: string
): Promise<string> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const storageRef = ref(storage, `invitations/${invitationId}/${mediaId}`);
  await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/webp' });
  return getDownloadURL(storageRef);
}

export async function claimDraftInvitation(input: {
  user: User;
  invitation: InvitationDoc;
  media: Array<{ kind: MediaAsset['kind']; dataUrl: string; caption: string }>;
  paymentMethod?: string;
  paymentRef?: string;
}): Promise<{ invitationId: string; slug: string }> {
  const user = input.user;
  if (!user.email || !user.emailVerified) {
    throw new Error('Verify your email before claiming this invitation.');
  }
  const cleanSlug = input.invitation.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-|-$/g, '');
  if (!/^[a-z0-9-]{2,80}$/.test(cleanSlug)) {
    throw new Error('Choose a link using lowercase letters, numbers, and hyphens.');
  }
  if (isReservedSlug(cleanSlug)) {
    throw new Error('That link is reserved for a system page. Choose another link.');
  }
  const loginEmail = (user.email || '').trim().toLowerCase();
  const invitationId = randomId(`inv_${cleanSlug}`);
  const orderId = randomId(`ord_${cleanSlug}`);
  const planPriceMmk = PLAN_DEFINITIONS[input.invitation.plan].priceMmk;
  const cleanMethod = input.paymentMethod === 'WavePay' ? 'WavePay' : 'KBZPay';
  const cleanRef = (input.paymentRef || '').trim().slice(0, 32);
  const expires = Timestamp.fromDate(
    computePostEventExpiryDate(input.invitation.events, Date.now(), { ensureMinDaysFromNow: true })
  );
  const primary = input.invitation.events[0]?.dateTimeIso
    ? Timestamp.fromDate(new Date(input.invitation.events[0].dateTimeIso))
    : expires;
  const cardMedia = input.media
    .filter((item) => ['hero', 'groom', 'bride', 'gallery', 'album'].includes(item.kind))
    .map((item, index) => ({ ...item, mediaId: randomId('med'), sortOrder: index }));
  if (cardMedia.some((item) => item.dataUrl.length > 235000)) {
    throw new Error('That photo is too large. Choose a smaller one and try again.');
  }

  try {
    await runTransaction(db, async (tx) => {
      const slugRef = doc(db, 'slugs', cleanSlug);
      const existing = await tx.get(slugRef);
      const existingExpires = existing.exists() ? existing.data().expiresAt : null;
      const slugExpired = Boolean(
        existingExpires &&
          typeof existingExpires.toDate === 'function' &&
          existingExpires.toDate().getTime() <= Date.now()
      );
      if (existing.exists() && existing.data().status === 'active' && !slugExpired) {
        throw new Error('That link is already taken. Try another.');
      }
      const reservedUntil = existing.exists() ? existing.data().reservedUntil : null;
      const reservationOpen =
        !existing.exists() ||
        slugExpired ||
        (existing.data().status === 'reserved' &&
          reservedUntil &&
          typeof reservedUntil.toDate === 'function' &&
          reservedUntil.toDate().getTime() < Date.now());
      if (existing.exists() && !reservationOpen && existing.data().status !== 'active') {
        throw new Error('That link is reserved. Try another, or wait for it to expire.');
      }

      tx.set(doc(db, 'invitations', invitationId), {
        slug: cleanSlug,
        ownerUid: user.uid,
        status: 'pending_approval',
        plan: input.invitation.plan,
        expiresAt: expires,
        designId: input.invitation.designId,
        paletteId: input.invitation.paletteId,
        customAccentColor: input.invitation.customAccentColor || '',
        ...(input.invitation.customSurfaceColors ? { customSurfaceColors: input.invitation.customSurfaceColors } : {}),
        ...(input.invitation.displayFont ? { displayFont: input.invitation.displayFont } : {}),
        ...(input.invitation.heroStyle ? { heroStyle: input.invitation.heroStyle } : {}),
        ...(input.invitation.cardPlacements?.length
          ? { cardPlacements: serializeCardPlacements(input.invitation.cardPlacements) }
          : {}),
        autoApproveWishes: Boolean(input.invitation.autoApproveWishes),
        thankYouMode: Boolean(input.invitation.thankYouMode),
        visibleSections: input.invitation.visibleSections,
        content: input.invitation.content,
        events: input.invitation.events,
        giftAccounts: input.invitation.giftAccounts.slice(0, 6),
        musicConfig: input.invitation.musicConfig || { mode: 'chime', title: 'Myanmar Saung Chime', audioUrl: '' },
        videoConfig: input.invitation.videoConfig || { youtubeOrVideoUrl: '', captionEn: '', captionMy: '' },
        rsvpConfig: input.invitation.rsvpConfig,
        eventType: input.invitation.eventType || 'wedding',
        verifiedBadge: false,
        needsReview: false,
        reviewReasons: [],
        mediaCount: cardMedia.length,
        customDomain: input.invitation.customDomain || '',
        guestAlbum: Boolean(input.invitation.guestAlbum),
        billingState: 'unpaid',
        primaryEventAt: primary,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(slugRef, {
        invitationId,
        status: 'pending_approval',
        expiresAt: expires,
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'coupleAccess', invitationId), {
        email: loginEmail,
        invitationId,
        uid: user.uid,
        role: 'couple',
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'orders', orderId), {
        invitationId,
        slug: cleanSlug,
        coupleName: invitationLabel(input.invitation),
        loginEmail,
        plan: input.invitation.plan,
        priceMmk: planPriceMmk,
        paid: false,
        paymentMethod: cleanMethod,
        ...(cleanRef ? { paymentRef: cleanRef } : {}),
        kind: 'plan',
        billingState: 'unpaid',
        expiresAt: expires,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      cardMedia.forEach((item) => {
        tx.set(doc(db, 'invitations', invitationId, 'media', item.mediaId), {
          kind: item.kind,
          dataUrl: item.dataUrl,
          caption: item.caption.slice(0, 160),
          sortOrder: item.sortOrder,
          ownerUid: user.uid,
          createdAt: serverTimestamp(),
        });
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) throw error;
    handleFirestoreError(error, OperationType.WRITE, `invitations/${invitationId}`);
  }

  for (const item of cardMedia) {
    try {
      const url = await uploadMediaBlob(invitationId, item.mediaId, item.dataUrl);
      await updateDoc(doc(db, 'invitations', invitationId, 'media', item.mediaId), {
        storagePath: `invitations/${invitationId}/${item.mediaId}`,
        ...(url.startsWith('https://') ? { dataUrl: url } : {}),
      });
    } catch {
      /* Storage rules may not be deployed yet. The Firestore image still renders. */
    }
  }

  return { invitationId, slug: cleanSlug };
}

export async function setInvitationReview(
  invitationId: string,
  review: { verifiedBadge: boolean; needsReview: boolean; reviewReasons: string[] }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'invitations', invitationId), {
      verifiedBadge: review.verifiedBadge,
      needsReview: review.needsReview,
      reviewReasons: review.reviewReasons,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}`);
  }
}

export async function createAddonOrder(input: {
  invitation: InvitationDoc;
  loginEmail: string;
  kind: 'pre_event' | 'keepsake';
  priceMmk: number;
}): Promise<void> {
  const orderId = randomId(`ord_${input.invitation.slug || 'addon'}`);
  try {
    await setDoc(doc(db, 'orders', orderId), {
      invitationId: input.invitation.id,
      slug: input.invitation.slug,
      coupleName: invitationLabel(input.invitation),
      loginEmail: input.loginEmail.trim().toLowerCase(),
      plan: input.invitation.plan,
      priceMmk: input.priceMmk,
      paid: false,
      paymentMethod: 'paywall_gap',
      kind: input.kind,
      billingState: 'paywall_gap',
      expiresAt: Timestamp.fromDate(new Date(input.invitation.expiresAt)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}
