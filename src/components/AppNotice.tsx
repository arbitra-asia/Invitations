import React from 'react';
import { motion } from 'motion/react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export function AppNotice({
  title,
  message,
  actionLabel = 'OK',
  onClose,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onClose: () => void;
}) {
  const trapRef = useFocusTrap(Boolean(message));
  const reduceMotion = usePrefersReducedMotion();
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/55 p-4 sm:items-center" role="alertdialog" aria-modal="true" aria-labelledby="app-notice-title">
      <motion.div
        ref={trapRef}
        initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="app-notice-title" className="text-xl font-semibold text-[#0F2B5B]">
          {title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[44px] rounded-lg bg-[#0F2B5B] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer transition-transform duration-200 active:scale-[0.98]"
        >
          {actionLabel}
        </button>
      </motion.div>
    </div>
  );
}
