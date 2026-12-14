import { addDoc, collection, getDocs, limit, query, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import type { AnalyticsEventType, PlanTier } from '../types/invitation';

const SESSION_PREFIX = 'arbitra-analytics-';

export async function recordAnalyticsEvent(
  type: AnalyticsEventType,
  plan?: PlanTier
): Promise<void> {
  try {
    if (sessionStorage.getItem(SESSION_PREFIX + type) === '1' && type === 'draft_started') return;
    await addDoc(collection(db, 'analyticsEvents'), {
      type,
      ...(plan ? { plan } : {}),
      createdAt: serverTimestamp(),
    });
    if (type === 'draft_started') sessionStorage.setItem(SESSION_PREFIX + type, '1');
  } catch {
    /* App Check or rules may not be deployed yet. The draft still works. */
  }
}

export async function fetchAnalyticsCounts(): Promise<Record<AnalyticsEventType, number>> {
  const counts: Record<AnalyticsEventType, number> = {
    draft_started: 0,
    preview_shared: 0,
    claim_submitted: 0,
  };
  const snap = await getDocs(query(collection(db, 'analyticsEvents'), limit(500)));
  snap.forEach((docSnap) => {
    const type = docSnap.data().type as AnalyticsEventType;
    if (type in counts) counts[type] += 1;
  });
  return counts;
}
