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
  /** Editor preview keeps empty sections as placeholders. The published page omits them. */
  showEmptyFields?: boolean;
  /** Keep the language switch inside the card when the invite is shown in the editor. */
  embeddedChrome?: boolean;
  /** Defer heavy ambient ornaments until the opening veil finishes. */
  ornamentsReady?: boolean;
}
