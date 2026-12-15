import React, { useState } from 'react';
import type { InvitationDoc } from '../../types/invitation';
import { KEEPSAKE_PACK_MMK, PRE_EVENT_PACK_MMK, formatMmk } from '../../utils/plans';
import { createAddonOrder } from '../../services/firestoreService';

interface LifecyclePromptsProps {
  invitation: InvitationDoc;
  loginEmail: string;
}

export const LifecyclePrompts: React.FC<LifecyclePromptsProps> = ({ invitation, loginEmail }) => {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const primary = invitation.events[0]?.dateTimeIso ? new Date(invitation.events[0].dateTimeIso) : null;
  if (!primary || Number.isNaN(primary.getTime())) return null;
  const days = Math.round((primary.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  const pack =
    days < 0
      ? {
          kind: 'keepsake' as const,
          title: 'Keepsake pack',
          body: 'Guest album and a thank-you page, bundled as one upgrade. No online charge is taken right now — submitting reserves your request.',
          price: KEEPSAKE_PACK_MMK,
        }
      : days <= 14
        ? {
            kind: 'pre_event' as const,
            title: 'Pre-event pack',
            body: 'Seating and meal export, plus a reminder handoff, bundled as one upgrade. No online charge is taken right now.',
            price: PRE_EVENT_PACK_MMK,
          }
        : null;
  if (!pack) return null;

  const requestPack = async () => {
    setBusy(true);
    try {
      await createAddonOrder({
        invitation,
        loginEmail,
        kind: pack.kind,
        priceMmk: pack.price,
      });
      setNotice('Request saved for our team. Nothing is charged right now.');
    } catch {
      setNotice('Could not save that request yet.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#8C54A3]/25 bg-white p-5">
      <p className="font-arbitra-label text-[10px] text-[#8C54A3]">Complete your invitation</p>
      <h2 className="mt-1 text-lg font-semibold text-[#0F2B5B]">{pack.title}</h2>
      <p className="mt-2 text-sm text-slate-600">{pack.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={requestPack}
          disabled={busy}
          className="min-h-[44px] rounded-full bg-[#0F2B5B] px-4 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Saving…' : `Add ${formatMmk(pack.price)}`}
        </button>
        {notice && <p className="text-sm text-slate-500">{notice}</p>}
      </div>
    </section>
  );
};
