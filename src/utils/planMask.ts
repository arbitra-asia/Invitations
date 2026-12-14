import type { InvitationDoc, MediaAsset, PlanTier } from '../types/invitation';
import { PLAN_DEFINITIONS } from './plans';
import { fitInvitationToPlan } from './recommendPlan';

const CARD_KINDS = new Set(['hero', 'groom', 'bride', 'gallery', 'album']);

/** Guest renderer ignores fields the current plan does not include. */
export function applyPlanMask(
  invitation: InvitationDoc,
  media: MediaAsset[]
): { invitation: InvitationDoc; media: MediaAsset[] } {
  const tier = (invitation.plan || 'basic') as PlanTier;
  const plan = PLAN_DEFINITIONS[tier] || PLAN_DEFINITIONS.basic;
  const fitted = fitInvitationToPlan(invitation, tier);
  let photos = 0;
  const maskedMedia = media.filter((item) => {
    if (item.kind === 'album' && !fitted.guestAlbum) return false;
    if (!CARD_KINDS.has(item.kind)) return true;
    if (photos >= plan.photoCap) return false;
    photos += 1;
    return true;
  });
  return { invitation: fitted, media: maskedMedia };
}
