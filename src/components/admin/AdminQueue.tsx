import React, { useEffect, useMemo, useState } from 'react';
import type { CommercialOrder, InvitationDoc } from '../../types/invitation';
import { formatMmk } from '../../utils/plans';
import { fetchAnalyticsCounts } from '../../utils/analytics';
import { setInvitationReview } from '../../services/firestoreService';
import { userFacingError } from '../../utils/userFacingError';

interface AdminQueueProps {
  orders: CommercialOrder[];
  invitations: InvitationDoc[];
  onChanged: () => void;
}

export const AdminQueue: React.FC<AdminQueueProps> = ({ orders, invitations, onChanged }) => {
  const [counts, setCounts] = useState({ draft_started: 0, preview_shared: 0, claim_submitted: 0 });
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchAnalyticsCounts()
      .then(setCounts)
      .catch(() => undefined);
  }, [orders.length, invitations.length]);

  const paidPlans = orders.filter((order) => order.paid && (order.kind || 'plan') === 'plan');
  const planMix = (['basic', 'standard', 'premium'] as const).map((tier) => ({
    tier,
    count: orders.filter((order) => (order.kind || 'plan') === 'plan' && order.plan === tier).length,
  }));
  const addonOrders = orders.filter((order) => order.kind === 'pre_event' || order.kind === 'keepsake');
  const planOrders = orders.filter((order) => (order.kind || 'plan') === 'plan');
  const attach =
    planOrders.length === 0 ? 0 : Math.round((addonOrders.filter((order) => order.paid).length / planOrders.length) * 100);
  const conversion =
    counts.draft_started === 0 ? 0 : Math.round((paidPlans.length / counts.draft_started) * 100);

  const reviewRows = useMemo(
    () => invitations.filter((invitation) => invitation.needsReview),
    [invitations]
  );
  const gapRows = orders.filter((order) => order.billingState === 'paywall_gap' && (order.kind || 'plan') === 'plan');

  const review = async (invitation: InvitationDoc, verified: boolean) => {
    try {
      await setInvitationReview(invitation.id, {
        verifiedBadge: verified,
        needsReview: !verified,
        reviewReasons: verified ? [] : invitation.reviewReasons || ['flagged'],
      });
      setNotice(verified ? `Verified ${invitation.slug}. The page stays online.` : `Flagged ${invitation.slug}. The page stays online.`);
      onChanged();
    } catch (error) {
      setNotice(userFacingError(error, 'Could not update the review.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Drafts started', String(counts.draft_started)],
          ['Family links', String(counts.preview_shared)],
          ['Plan mix', planMix.map((item) => `${item.tier.slice(0, 1).toUpperCase()} ${item.count}`).join(' · ')],
          ['Add-on attach', `${attach}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{label}</p>
            <p className="mt-2 text-lg font-semibold text-[#0F2B5B]">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        Draft-to-paid is {conversion}% while the paywall is disconnected. Claims still publish the page.
      </p>
      {notice && <p className="text-sm text-[#0F2B5B]">{notice}</p>}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F2B5B]">Payment gap</h2>
        {gapRows.length === 0 && <p className="text-sm text-slate-500">No self-serve pages are waiting on payment.</p>}
        {gapRows.map((order) => (
          <article key={order.id} className="rounded-2xl border border-dashed border-[#8C54A3]/40 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#0F2B5B]">/{order.slug}</p>
                <p className="text-sm text-slate-500">{order.coupleName}</p>
              </div>
              <p className="text-sm text-slate-500">
                {order.plan} · {formatMmk(order.priceMmk)} · not charged
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F2B5B]">Content review</h2>
        {reviewRows.length === 0 && <p className="text-sm text-slate-500">Nothing is flagged. Verified pages stay online either way.</p>}
        {reviewRows.map((invitation) => (
          <article key={invitation.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#0F2B5B]">/{invitation.slug}</p>
                <p className="text-sm text-slate-500">{(invitation.reviewReasons || []).join(', ') || 'Needs a look'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => review(invitation, true)} className="min-h-[40px] rounded-full bg-[#0F2B5B] px-3 text-xs font-semibold text-white cursor-pointer">
                  Verified & Polished
                </button>
                <button type="button" onClick={() => review(invitation, false)} className="min-h-[40px] rounded-full border border-slate-200 px-3 text-xs font-semibold text-slate-600 cursor-pointer">
                  Flag
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
