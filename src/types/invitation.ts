export type PlanTier = 'basic' | 'standard' | 'premium';
export type InvitationStatus = 'active' | 'draft' | 'paused';
export type BuiltinDesignId =
  | 'shwe-maroon'
  | 'emerald-champagne'
  | 'midnight-silver'
  | 'ivory-rosegold'
  | 'noir-deco';
export type DesignId = BuiltinDesignId | string;

export type GuestGroup = 'all' | 'family' | 'friends' | 'vip' | 'colleagues';
export type RsvpStatus = 'pending' | 'attending' | 'declined';
export type Language = 'en' | 'my';

export type DisplayFontId = 'plus-jakarta' | 'outfit' | 'manrope' | 'playfair' | 'cormorant';
export type BodyFontId = 'dm-sans' | 'plus-jakarta' | 'manrope';
export type BorderRadiusId = 'crisp-4' | 'subtle-8' | 'soft-12';
export type ShadowPresetId = 'none' | 'soft-float' | 'elevated-3d';
export type BorderStyleId = 'none' | 'hairline' | 'double-line';
export type KanoteBorderMode = 'none' | 'corners' | 'header-footer' | 'full-frame' | 'custom-svg';
export type RitualStyleId = 'silk-veil' | 'wax-seal' | 'editorial-fade' | 'split-curtain' | 'minimal';
export type BaseLayoutId = 'editorial' | 'silk-card' | 'botanical' | 'evening' | 'archival';

export interface GradientSpec {
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  angle: number;
}

export interface SanitizedSvgElement {
  tag: 'path' | 'circle' | 'ellipse' | 'rect' | 'polygon' | 'polyline' | 'line';
  attrs: Record<string, string>;
}

export interface SanitizedSvgData {
  viewBox: string;
  elements: SanitizedSvgElement[];
}

export interface DesignTemplate {
  id: string;
  nameEn: string;
  nameMy: string;
  tagline?: string;
  ritualLabel?: string;
  motifLabel?: string;
  status: 'published' | 'draft';
  tierAccess: 'all' | 'standard' | 'premium';
  baseLayout: BaseLayoutId;
  gradient: GradientSpec;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentText: string;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  borderRadius: BorderRadiusId;
  shadowPreset: ShadowPresetId;
  borderStyle: BorderStyleId;
  kanoteBorderMode: KanoteBorderMode;
  kanotePatternId: string;
  customSvg?: SanitizedSvgData;
  ritualStyle: RitualStyleId;
  createdByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VisibleSections {
  countdown: boolean;
  ourStory: boolean;
  gallery: boolean;
  dressCode: boolean;
  travelInfo: boolean;
  faq: boolean;
  liveStream: boolean;
  gifts: boolean;
  wishingWell: boolean;
  tableLookup: boolean;
  music: boolean;
  video: boolean;
  lunarDate: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface LocalizedContent {
  heroGreeting: string;
  brideName: string;
  brideTitle: string;
  brideBio: string;
  brideParents: string;
  groomName: string;
  groomTitle: string;
  groomBio: string;
  groomParents: string;
  monogramLetters: string;
  weddingDateLabel: string;
  lunarDateLabel: string;
  storyTitle: string;
  storyText: string;
  dressCodeTitle: string;
  dressCodeText: string;
  travelText: string;
  faqItems: FaqItem[];
  liveStreamLabel: string;
  liveStreamUrl: string;
  giftNote: string;
  thankYouMessage: string;
}

export interface WeddingEvent {
  id: string;
  titleEn: string;
  titleMy: string;
  dateTimeIso: string;
  timeLabelEn: string;
  timeLabelMy: string;
  venueEn: string;
  venueMy: string;
  addressEn: string;
  addressMy: string;
  googleMapsUrl: string;
  targetGroups: GuestGroup[];
}

export interface GiftAccount {
  id: string;
  provider: 'KBZPay' | 'WavePay' | 'CBPay' | 'AYAPay' | 'Bank';
  accountName: string;
  accountNumber: string;
}

export interface MusicConfig {
  mode: 'chime' | 'url';
  title: string;
  audioUrl: string;
}

export interface VideoConfig {
  youtubeOrVideoUrl: string;
  captionEn: string;
  captionMy: string;
}

export interface RsvpConfig {
  deadlineIso: string;
  askMeal: boolean;
  askNotes: boolean;
  maxPartySize: number;
}

export interface CustomSurfaceColors {
  bg: string;
  surface: string;
  text: string;
}

export interface InvitationDoc {
  id: string;
  slug: string;
  ownerUid: string;
  status: InvitationStatus;
  plan: PlanTier;
  expiresAt: string; // ISO string in client model, Timestamp in Firestore
  designId: DesignId;
  paletteId: string;
  customAccentColor: string;
  customSurfaceColors?: CustomSurfaceColors;
  autoApproveWishes: boolean;
  thankYouMode: boolean;
  visibleSections: VisibleSections;
  content: {
    en: LocalizedContent;
    my: LocalizedContent;
  };
  events: WeddingEvent[];
  giftAccounts: GiftAccount[];
  musicConfig?: MusicConfig;
  videoConfig?: VideoConfig;
  rsvpConfig: RsvpConfig;
  counters?: {
    attendingCount: number;
    declinedCount: number;
    totalSeats: number;
    wishCount: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface GuestRecord {
  id: string;
  guestCode: string;
  name: string;
  maxSeats: number;
  group: GuestGroup;
  tableNumber: string;
  seatLabel: string;
  rsvpStatus: RsvpStatus;
  publicTableLookup: boolean;
  ownerUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RsvpSubmission {
  id: string;
  guestName: string;
  phone: string;
  attending: boolean;
  seats: number;
  mealChoice: string;
  notes: string;
  guestCode: string;
  ownerUid: string;
  createdAt?: string;
}

export interface WishEntry {
  id: string;
  guestName: string;
  relationship: string;
  message: string;
  approved: boolean;
  ownerUid: string;
  createdAt?: string;
}

export interface MediaAsset {
  id: string;
  kind: 'hero' | 'groom' | 'bride' | 'gallery' | 'kbzqr' | 'waveqr';
  dataUrl: string;
  caption: string;
  sortOrder: number;
  ownerUid: string;
  createdAt?: string;
}

export interface CommercialOrder {
  id: string;
  invitationId: string;
  slug: string;
  coupleName: string;
  loginEmail: string;
  plan: PlanTier;
  priceMmk: number;
  paid: boolean;
  paymentMethod: string;
  expiresAt: string;
  createdAt?: string;
  updatedAt?: string;
}
