import { GuestRecord, InvitationDoc, Language, MediaAsset, WishEntry } from '../../../types/invitation';
import { DesignPalette } from '../../../utils/plans';

export interface ThemeRenderProps {
  invitation: InvitationDoc;
  palette: DesignPalette;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  media: MediaAsset[];
  wishes: WishEntry[];
  onWishAdded: (wish: WishEntry) => void;
  matchedGuest: GuestRecord | null;
  publicGuests: GuestRecord[];
  isDemoMode?: boolean;
}
