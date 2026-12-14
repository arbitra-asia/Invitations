import type { InvitationDoc, MediaAsset } from '../types/invitation';
import { createBlankDraft } from './blankDraft';

const LS_KEY = 'arbitra-draft-v1';
const DB_NAME = 'arbitra-draft';
const STORE = 'media';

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
