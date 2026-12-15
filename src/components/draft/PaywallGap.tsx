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
    <section className="rounded-2xl border border-[#1C1826]/10 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Recommended Plan</p>
          <h2 className="mt-1 font-arbitra-display text-2xl font-medium text-[#1C1826]">{plan.name}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">{plan.audience}</p>
        </div>
        <p className="text-right shrink-0">
          <span className="block text-xl sm:text-2xl font-semibold tabular-nums text-[#1C1826]">{formatMmk(plan.priceMmk)}</span>
          <span className="text-[11px] text-[rgb(var(--muted))]">shown for later</span>
        </p>
      </div>

      <ul className="space-y-1.5 text-sm text-[#1C1826]/80">
        {(downgraded ? ['Names, one event, and up to 3 photos'] : recommendation.reasons).map((reason) => (
          <li key={reason} className="flex items-start gap-2">
            <span aria-hidden="true" className="text-[#8C54A3]">·</span>
            <span>{reason}</span>
          </li>
        ))}
      </ul>

      {recommendation.tier !== 'basic' && (
        <button
          type="button"
          onClick={downgraded ? onKeepRecommended : onDowngrade}
          className="text-left text-sm font-semibold text-[#1C1826] underline decoration-[#8C54A3]/60 underline-offset-4 hover:text-[#8C54A3] cursor-pointer"
        >
          {downgraded
            ? `Keep ${PLAN_DEFINITIONS[recommendation.tier].name}`
            : `Switch to Basic${
                recommendation.downgradeRemovals.length
                  ? ` (removes ${recommendation.downgradeRemovals.join(', ')})`
                  : ''
              }`}
        </button>
      )}

      <div className="rounded-xl border border-dashed border-[#8C54A3]/35 bg-[#FAF8FC] px-4 py-3.5">
        <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Billing</p>
        <p className="mt-1.5 text-sm leading-relaxed text-[rgb(var(--muted))]">
          Online KBZPay and Wave checkout is not enabled yet. Your invitation goes live now with nothing charged today.
        </p>
      </div>
    </section>
  );
};
