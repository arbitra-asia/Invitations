import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** When set, the user must type this exact string (case-insensitive) to enable confirm. */
  requireMatch?: string;
  requireMatchLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  requireMatch,
  requireMatchLabel,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  const [typed, setTyped] = useState('');
  const expected = requireMatch?.trim().toLowerCase() || '';
  const matchOk = !expected || typed.trim().toLowerCase() === expected;
  const trapRef = useFocusTrap(true);
  const reduceMotion = usePrefersReducedMotion();

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/55 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => !busy && onCancel()}
    >
      <motion.div
        ref={trapRef}
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-modal-title" className="text-lg font-semibold text-[#0F2B5B]">
          {title}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 whitespace-pre-line">{message}</p>

        {requireMatch && (
          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {requireMatchLabel || `Type "${requireMatch}" to confirm:`}
            </label>
            <input
              type="text"
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireMatch}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2B5B]"
            />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[42px] px-4 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy || !matchOk}
            onClick={() => onConfirm()}
            className={`min-h-[42px] px-4 rounded-lg text-sm font-semibold text-white cursor-pointer disabled:opacity-40 ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#0F2B5B] hover:bg-[#173A78]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
