export type PlanTier = 'basic' | 'standard' | 'premium';
export type InvitationStatus = 'active' | 'draft' | 'paused' | 'pending_approval' | 'deleted';
export type BillingState = 'paywall_gap' | 'unpaid' | 'paid';
export type OrderKind = 'plan' | 'pre_event' | 'keepsake';
export type AnalyticsEventType = 'draft_started' | 'preview_shared' | 'claim_submitted';
export type BuiltinDesignId =
  | 'shwe-maroon'
  | 'emerald-champagne'
  | 'midnight-silver'
  | 'ivory-rosegold'
  | 'noir-deco'
  | 'baroque-gold-frame'
  | 'porcelain-toile-floral'
  | 'applique-lace-ivory'
  | 'glass-garden-botanical'
  | 'royal-editorial-luxury';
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

export type EventType = 'wedding' | 'birthday' | 'party' | 'corporate' | 'general';

export type HeroStyle = 'centered' | 'split' | 'overlay' | 'stacked';
export type SectionDensity = 'airy' | 'balanced' | 'compact';
export type CardStyle = 'glass' | 'solid' | 'outline';
export type OrnamentDensity = 'none' | 'subtle' | 'rich';
export type RitualIntensity = 'gentle' | 'standard' | 'dramatic';
export type AmbientEffect = 'none' | 'starfield' | 'sunburst' | 'confetti';
export type MotionLevel = 'still' | 'soft' | 'lively';
export type MonogramMode = 'initials' | 'single' | 'age' | 'mark';

export interface DesignSectionTitles {
  countdownEn?: string;
  countdownMy?: string;
  scheduleEn?: string;
  scheduleMy?: string;
}

/** Data-only presentation tokens. Omitted on the five builtin editions so they keep their current layout. */
export interface DesignPresentation {
  heroStyle: HeroStyle;
  sectionDensity: SectionDensity;
  cardStyle: CardStyle;
  ornamentDensity: OrnamentDensity;
  ritualIntensity: RitualIntensity;
  ambientEffect: AmbientEffect;
  motionLevel: MotionLevel;
  monogramMode: MonogramMode;
  sectionOrder?: string[];
  titles?: DesignSectionTitles;
}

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
  presentation?: DesignPresentation;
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
  /** Flexible names. When empty, wedding cards keep using groom/bride fields. */
  primaryNames?: string;
  secondaryNames?: string;
  hostNames?: string;
  eventTitle?: string;
  rolePrimary?: string;
  roleSecondary?: string;
  countdownTitle?: string;
  scheduleTitle?: string;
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

/** Freeform card overlay kinds (v1 whitelist + future). */
export type CardPlacementKind = 'text' | 'floral' | 'photo' | 'calendar' | 'ornament' | 'monogram';

/** Known text keys for placement payload (hero blocks). */
export type CardPlacementTextKey = 'names' | 'date' | 'greeting';

export interface CardPlacementPayload {
  textKey?: CardPlacementTextKey;
  assetUrl?: string;
  mediaId?: string;
  calendarRef?: string;
  label?: string;
}

/**
 * Couple-authored overlay on the stationery card.
 * Positions are percent of the card box for responsive phones.
 */
export interface CardPlacement {
  id: string;
  kind: CardPlacementKind;
  xPct: number;
  yPct: number;
  wPct?: number;
  hPct?: number;
  zIndex: number;
  /** Reserved for v2; ignored in v1 drag editor. */
  rotationDeg?: number;
  locked?: boolean;
  themeSlotId?: string;
  payload?: CardPlacementPayload;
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
  /** Optional face layered on the chosen edition. */
  displayFont?: DisplayFontId;
  /** Optional hero arrangement layered on the chosen edition. */
  heroStyle?: HeroStyle;
  /**
   * Freeform card overlays (floral, monogram, names/date text, calendar chip).
   * Guest renderer honors these; RSVP/map stay structured sections.
   */
  cardPlacements?: CardPlacement[];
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
  /** Missing values are treated as wedding so existing invitations keep rendering. */
  eventType?: EventType;
  verifiedBadge?: boolean;
  needsReview?: boolean;
  reviewReasons?: string[];
  mediaCount?: number;
  customDomain?: string;
  guestAlbum?: boolean;
  billingState?: BillingState;
  /** Primary event instant used for the 48-hour correction window. */
  primaryEventAt?: string;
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
  kind: 'hero' | 'groom' | 'bride' | 'gallery' | 'kbzqr' | 'waveqr' | 'album';
  dataUrl: string;
  storagePath?: string;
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
  kind?: OrderKind;
  billingState?: BillingState;
  paymentRef?: string;
  createdAt?: string;
  updatedAt?: string;
}
