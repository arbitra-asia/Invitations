import React from 'react';
import { PLAN_DEFINITIONS, formatMmk } from '../../utils/plans';
import type { PlanRecommendation } from '../../utils/recommendPlan';

interface PaywallGapProps {
  recommendation: PlanRecommendation;
  downgraded: boolean;
  onDowngrade: () => void;
  onKeepRecommended: () => void;
}

export const PaywallGap: React.FC<PaywallGapProps> = ({
  recommendation,
  downgraded,
  onDowngrade,
  onKeepRecommended,
}) => {
  const shown = downgraded ? 'basic' : recommendation.tier;
  const plan = PLAN_DEFINITIONS[shown];
  return (
    <section className="rounded-3xl border border-[#0F2B5B]/10 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Plan</p>
          <h2 className="mt-1 font-arbitra-display text-2xl text-[#0F2B5B]">{plan.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{plan.audience}</p>
        </div>
        <p className="text-right">
          <span className="block text-2xl font-semibold tabular-nums text-[#0F2B5B]">{formatMmk(plan.priceMmk)}</span>
          <span className="text-[11px] text-slate-400">shown for later</span>
        </p>
      </div>

      <ul className="space-y-1.5 text-sm text-slate-600">
        {(downgraded ? ['Names, one event, and up to 3 photos'] : recommendation.reasons).map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>

      {recommendation.tier !== 'basic' && (
        <button
          type="button"
          onClick={downgraded ? onKeepRecommended : onDowngrade}
          className="text-left text-sm font-semibold text-[#0F2B5B] underline decoration-[#8C54A3]/50 underline-offset-4 cursor-pointer"
        >
          {downgraded
            ? `Keep ${PLAN_DEFINITIONS[recommendation.tier].name}`
            : `Downgrade to Basic${
                recommendation.downgradeRemovals.length
                  ? ` (removes ${recommendation.downgradeRemovals.join(', ')})`
                  : ''
              }`}
        </button>
      )}

      <div className="rounded-2xl border border-dashed border-[#8C54A3]/40 bg-[#F7F8FB] px-4 py-4">
        <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Payment</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          KBZPay and Wave checkout is still in development. This space is reserved for it.
          Your page can go live now. Nothing is charged.
        </p>
      </div>
    </section>
  );
};
