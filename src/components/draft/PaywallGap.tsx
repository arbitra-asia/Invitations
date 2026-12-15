import React from 'react';
import { PLAN_DEFINITIONS, formatMmk } from '../../utils/plans';
import type { PlanRecommendation } from '../../utils/recommendPlan';

interface PaywallGapProps {
  recommendation: PlanRecommendation;
  downgraded: boolean;
  onDowngrade: () => void;
  onKeepRecommended: () => void;
  paymentMethod: 'KBZPay' | 'WavePay';
  onPaymentMethodChange: (method: 'KBZPay' | 'WavePay') => void;
  paymentRef: string;
  onPaymentRefChange: (ref: string) => void;
}

export const PaywallGap: React.FC<PaywallGapProps> = ({
  recommendation,
  downgraded,
  onDowngrade,
  onKeepRecommended,
  paymentMethod,
  onPaymentMethodChange,
  paymentRef,
  onPaymentRefChange,
}) => {
  const shown = downgraded ? 'basic' : recommendation.tier;
  const plan = PLAN_DEFINITIONS[shown];
  return (
    <section className="rounded-2xl border border-[#1C1826]/10 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Selected Plan</p>
          <h2 className="mt-1 font-arbitra-display text-2xl font-medium text-[#1C1826]">{plan.name}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">{plan.audience}</p>
        </div>
        <p className="text-right shrink-0">
          <span className="block text-xl sm:text-2xl font-semibold tabular-nums text-[#1C1826]">{formatMmk(plan.priceMmk)}</span>
          <span className="text-[11px] text-[rgb(var(--muted))]">one-time fee</span>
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

      <div className="rounded-xl border border-[#8C54A3]/25 bg-[#FAF8FC] px-4 py-4 space-y-3">
        <div>
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Payment Verification</p>
          <p className="mt-1 text-xs leading-relaxed text-[rgb(var(--muted))]">
            Choose KBZPay or WavePay and optionally enter your transfer reference. Your invitation saves now and your public guest link activates once Arbitra verifies payment.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['KBZPay', 'WavePay'] as const).map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => onPaymentMethodChange(method)}
              className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                paymentMethod === method
                  ? 'border-[#8C54A3] bg-[#8C54A3] text-white'
                  : 'border-black/15 bg-white text-[#1C1826] hover:border-[#8C54A3]/45'
              }`}
            >
              {method}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#1C1826] mb-1">
            {paymentMethod} transaction ID / last 6 digits (optional)
          </label>
          <input
            type="text"
            maxLength={32}
            value={paymentRef}
            onChange={(e) => onPaymentRefChange(e.target.value)}
            placeholder="e.g. TXN-482910"
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-black/15 bg-white text-xs text-[#1C1826] focus:outline-none focus:border-[#8C54A3]"
          />
        </div>
      </div>
    </section>
  );
};
