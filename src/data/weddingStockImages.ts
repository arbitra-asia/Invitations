import coupleHeroImg from '../assets/images/wedding_couple_hero_1796040918580.jpg';
import groomPortraitImg from '../assets/images/groom_editorial_portrait_1796040918740.jpg';
import bridePortraitImg from '../assets/images/bride_editorial_portrait_1796040919119.jpg';
import ceremonyFloralImg from '../assets/images/wedding_ceremony_floral_1796040919475.jpg';
import ringsStationeryImg from '../assets/images/wedding_rings_stationery_1796040919520.jpg';
import receptionCandlesImg from '../assets/images/wedding_reception_candles_1796040920764.jpg';
import stationeryWaxHeroImg from '../assets/images/stationery_wax_hero_1797272083771.jpg';
import birthdayDinnerImg from '../assets/images/birthday_editorial_dinner_1797272084136.jpg';
import partySoireeImg from '../assets/images/party_evening_soiree_1797272084962.jpg';
import corporateGalaImg from '../assets/images/corporate_gala_keynote_1797272085017.jpg';

export const WEDDING_STOCK_PHOTOS = {
  coupleHero: coupleHeroImg,
  groomPortrait: groomPortraitImg,
  bridePortrait: bridePortraitImg,
  ceremonyFloral: ceremonyFloralImg,
  ringsStationery: ringsStationeryImg,
  receptionCandles: receptionCandlesImg,
} as const;

export const CELEBRATION_SHOWCASE_PHOTOS = {
  stationeryHero: stationeryWaxHeroImg,
  wedding: coupleHeroImg,
  birthday: birthdayDinnerImg,
  party: partySoireeImg,
  corporate: corporateGalaImg,
} as const;

export interface StockGalleryPhoto {
  id: string;
  src: string;
  captionEn: string;
  captionMy: string;
}

export const STOCK_GALLERY_ITEMS: StockGalleryPhoto[] = [
  {
    id: 'stock-couple',
    src: coupleHeroImg,
    captionEn: 'Together Beneath the Sunlit Archway',
    captionMy: 'နေရောင်ခြည်အောက်မှ ကြည်နူးဖွယ် အမှတ်တရ',
  },
  {
    id: 'stock-ceremony',
    src: ceremonyFloralImg,
    captionEn: 'Conservatory Floral Arch & Candlelight',
    captionMy: 'ပန်းအလှများနှင့် ဖယောင်းတိုင်မီးရောင်စုံ ခန်းမ',
  },
  {
    id: 'stock-rings',
    src: ringsStationeryImg,
    captionEn: 'Golden Bands, Jasmine & Wax-Sealed Keepsake',
    captionMy: 'ရွှေလက်စွပ်နှင့် စံပယ်ပန်း ဖိတ်စာအမှတ်တရ',
  },
  {
    id: 'stock-reception',
    src: receptionCandlesImg,
    captionEn: 'Evening Banquet & Champagne Toast',
    captionMy: 'ညနေခင်း မင်္ဂလာညစာစားပွဲနှင့် ဂုဏ်ပြုညစာ',
  },
];

export function getEditionShowcasePhoto(designId: string): { src: string; alt: string } {
  switch (designId) {
    case 'shwe-maroon':
      return { src: coupleHeroImg, alt: 'Warm Champagne Bride & Groom Wedding Portrait' };
    case 'emerald-champagne':
      return { src: ceremonyFloralImg, alt: 'Eucalyptus Sage Garden Conservatory Ceremony' };
    case 'midnight-silver':
      return { src: ringsStationeryImg, alt: 'Coastal Sapphire Wedding Rings & Wax Seal Stationery' };
    case 'ivory-rosegold':
      return { src: bridePortraitImg, alt: 'Rose Blush Bridal Silk Portrait with White Orchids' };
    case 'noir-deco':
      return { src: receptionCandlesImg, alt: 'Obsidian Velvet Candlelit Ballroom Banquet' };
    case 'baroque-gold-frame':
      return { src: ringsStationeryImg, alt: 'Baroque Gold Foil Frame Stationery with Peony Sprays' };
    case 'porcelain-toile-floral':
      return { src: ceremonyFloralImg, alt: 'Porcelain Toile Floral Conservatory Ceremony' };
    case 'applique-lace-ivory':
      return { src: bridePortraitImg, alt: 'Ivory Lace Applique Bridal Portrait' };
    case 'glass-garden-botanical':
      return { src: ceremonyFloralImg, alt: 'Glass Garden Botanical Conservatory Florals' };
    case 'royal-editorial-luxury':
      return { src: receptionCandlesImg, alt: 'Royal Editorial Luxury Candlelit Banquet' };
    default:
      return { src: coupleHeroImg, alt: 'Luxury Editorial Wedding Showcase Portrait' };
  }
}
