import type { InvitationDoc, MediaAsset } from '../types/invitation';
import { createBlankDraft } from './blankDraft';

const LS_KEY = 'arbitra-draft-v1';
const STEP_KEY = 'arbitra-draft-step';
const DB_NAME = 'arbitra-draft';
const STORE = 'media';

export type DraftStep = 'gathering' | 'who' | 'when' | 'look' | 'ready' | 'confirm';

const STEPS: DraftStep[] = ['gathering', 'who', 'when', 'look', 'ready', 'confirm'];

export interface LocalMedia {
  id: string;
  kind: MediaAsset['kind'];
  caption: string;
  sortOrder: number;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function loadDraftJson(): InvitationDoc {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return createBlankDraft();
    const parsed = JSON.parse(raw) as InvitationDoc;
    if (!parsed?.content?.en || !parsed?.content?.my) return createBlankDraft();
    return { ...createBlankDraft(), ...parsed, id: 'local-draft', status: 'draft' };
  } catch {
    return createBlankDraft();
  }
}

export function loadDraftStep(draft: InvitationDoc): DraftStep {
  try {
    const raw = localStorage.getItem(STEP_KEY);
    if (raw && STEPS.includes(raw as DraftStep)) return raw as DraftStep;
  } catch {
    /* ignore */
  }
  const en = draft.content.en;
  if (en.groomName || en.brideName || en.primaryNames || en.eventTitle || en.hostNames || en.weddingDateLabel) {
    return 'ready';
  }
  return 'gathering';
}

/**
 * The question screens are for a guest starting a card.
 * A signed-in host mostly belongs in the studio, unless they chose "Create an invitation"
 * or they are on checkout finishing a draft they already built.
 *
 * Exception: keep the Date & Place (`when`) step so hosts can pin a venue on Google Maps
 * before the studio — that map picker is not a text-only question.
 */
export function shouldLeaveOnboarding(signedIn: boolean, step: DraftStep, explicitNew: boolean): boolean {
  if (!signedIn || explicitNew) return false;
  if (step === 'confirm' || step === 'when') return false;
  return true;
}

export function saveDraftStep(step: DraftStep): void {
  try {
    localStorage.setItem(STEP_KEY, step);
  } catch {
    /* ignore */
  }
}

export function saveDraftJson(invitation: InvitationDoc): void {
  const { id: _id, ownerUid: _owner, ...rest } = invitation;
  localStorage.setItem(
    LS_KEY,
    JSON.stringify({ ...rest, id: 'local-draft', ownerUid: '', status: 'draft' })
  );
}

export async function loadDraftMedia(): Promise<LocalMedia[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as LocalMedia[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

export async function saveDraftMedia(media: LocalMedia[]): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    store.clear();
    media.forEach((item) => store.put(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearDraftStore(): Promise<void> {
  localStorage.removeItem(LS_KEY);
  localStorage.removeItem(STEP_KEY);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
}
