import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db, getAppCheckToken } from '../firebase';
import type { AnalyticsEventType, PlanTier } from '../types/invitation';

const SESSION_PREFIX = 'arbitra-analytics-';

export async function recordAnalyticsEvent(
  type: AnalyticsEventType,
  plan?: PlanTier
): Promise<void> {
  try {
    if (sessionStorage.getItem(SESSION_PREFIX + type) === '1' && type === 'draft_started') return;
    const appCheck = await getAppCheckToken();
    const res = await fetch('/api/public', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(appCheck ? { 'X-Firebase-AppCheck': appCheck } : {}),
      },
      body: JSON.stringify({
        action: 'analytics',
        type,
        ...(plan ? { plan } : {}),
      }),
    });
    if (res.ok && type === 'draft_started') sessionStorage.setItem(SESSION_PREFIX + type, '1');
  } catch {
    /* Analytics are best-effort; the draft still works. */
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
