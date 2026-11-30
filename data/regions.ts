import type { CurrencyCode } from '../store/currency'

export type RegionCode = 'us' | 'sg' | 'my' | 'cn' | 'bd' | 'eu' | 'en'

export interface RegionConfig {
  code: RegionCode
  label: string
  country: string
  currency: CurrencyCode
  eyebrow: string
  culturalHeadline: string
  culturalSub: string
  localOffer: string
  promoCode: string
  defaultChapterIdx: number
  deliveryHighlight: string
}

export const SUPPORTED_REGIONS: RegionCode[] = ['us', 'sg', 'my', 'cn', 'bd', 'eu', 'en']

export const REGION_MAP: Record<RegionCode, RegionConfig> = {
  us: {
    code: 'us',
    label: 'US',
    country: 'United States',
    currency: 'USD',
    eyebrow: 'NEW YORK & WEST COAST EDIT',
    culturalHeadline: 'Architectural outerwear & heavyweight jersey.',
    culturalSub: 'Tailored for crisp city evenings — complimentary DHL Express with zero US import duties.',
    localOffer: 'Complimentary Express DHL · 15% Off First Order',
    promoCode: 'USVIP15',
    defaultChapterIdx: 1,
    deliveryHighlight: 'Express US 2–4 Day DHL',
  },
  sg: {
    code: 'sg',
    label: 'SG',
    country: 'Singapore',
    currency: 'SGD',
    eyebrow: 'MARINA BAY TROPICAL EDIT',
    culturalHeadline: 'Breathable Pima cotton & ultra-light layering.',
    culturalSub: 'Engineered for Singapore humidity — next-day islandwide courier with GST included.',
    localOffer: 'Next-Day SG Courier · GST Included',
    promoCode: 'SGATELIER',
    defaultChapterIdx: 2,
    deliveryHighlight: 'Next-Day Singapore Courier',
  },
  my: {
    code: 'my',
    label: 'MY',
    country: 'Malaysia',
    currency: 'MYR',
    eyebrow: 'KUALA LUMPUR FLAGSHIP EDIT',
    culturalHeadline: 'Studio heritage & modern Malaysian craft.',
    culturalSub: 'Designed in Kuala Lumpur — same-day Klang Valley dispatch and bespoke atelier fittings.',
    localOffer: 'Same-Day KL Courier · Flagship Privilege',
    promoCode: 'KLSTUDIO',
    defaultChapterIdx: 0,
    deliveryHighlight: 'Same-Day KL Dispatch',
  },
  cn: {
    code: 'cn',
    label: 'CN',
    country: 'China',
    currency: 'CNY',
    eyebrow: 'SHANGHAI CRIMSON ATELIER',
    culturalHeadline: 'Crimson silk-lined silhouettes & Lunar archive.',
    culturalSub: 'Curated for Shanghai & Beijing — priority SF Express delivery with all duties settled.',
    localOffer: 'Priority SF Express · Duties Included',
    promoCode: 'CRIMSON88',
    defaultChapterIdx: 0,
    deliveryHighlight: 'Priority SF Express',
  },
  bd: {
    code: 'bd',
    label: 'BD',
    country: 'Bangladesh',
    currency: 'BDT',
    eyebrow: 'DHAKA HERITAGE & MONSOON EDIT',
    culturalHeadline: 'Fine breathable weaves & ceremonial tailoring.',
    culturalSub: 'Crafted with Bengal textile heritage in mind — express Dhaka courier & custom event commissions.',
    localOffer: 'Express Dhaka Delivery · Free Over ৳8,000',
    promoCode: 'DHAKA15',
    defaultChapterIdx: 2,
    deliveryHighlight: 'Express Dhaka Courier',
  },
  eu: {
    code: 'eu',
    label: 'EU',
    country: 'European Union',
    currency: 'EUR',
    eyebrow: 'PARIS & MILAN ARCHIVE EDIT',
    culturalHeadline: '540gsm Biella virgin wool & Goodyear-welted leather.',
    culturalSub: 'European atelier standards — Delivered Duty Paid across all 27 EU member states.',
    localOffer: 'EU Delivered Duty Paid · VAT Included',
    promoCode: 'EUROARCHIVE',
    defaultChapterIdx: 1,
    deliveryHighlight: 'EU DDP 2–4 Day Air',
  },
  en: {
    code: 'en',
    label: 'EN',
    country: 'Global / UK',
    currency: 'GBP',
    eyebrow: 'LONDON & GLOBAL FLAGSHIP',
    culturalHeadline: 'Timeless silhouettes, personalized for you.',
    culturalSub: 'Our international flagship edit — express global courier with transparent duties.',
    localOffer: 'Global Express DDP · 14-Day Returns',
    promoCode: 'WELCOME',
    defaultChapterIdx: 3,
    deliveryHighlight: 'Global Express DDP',
  },
}

const EU_COUNTRIES = new Set([
  'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'AT', 'PT', 'SE', 'DK', 'FI', 'IE', 'PL', 'CZ', 'GR', 'HU', 'RO',
])

export function countryToRegion(countryCode?: string | null): RegionCode {
  const c = (countryCode || '').trim().toUpperCase()
  if (c === 'US') return 'us'
  if (c === 'SG') return 'sg'
  if (c === 'MY') return 'my'
  if (c === 'CN' || c === 'HK' || c === 'TW') return 'cn'
  if (c === 'BD') return 'bd'
  if (EU_COUNTRIES.has(c)) return 'eu'
  if (c === 'GB' || c === 'UK') return 'en'
  return 'en'
}

export function isRegionCode(seg: string): seg is RegionCode {
  return (SUPPORTED_REGIONS as string[]).includes(seg.toLowerCase())
}

export function extractRegionFromPath(pathname: string): {
  region: RegionCode | null
  cleanPath: string
} {
  const parts = pathname.split('/').filter(Boolean)
  if (parts.length > 0 && isRegionCode(parts[0])) {
    const region = parts[0].toLowerCase() as RegionCode
    const rest = '/' + parts.slice(1).join('/')
    return { region, cleanPath: rest === '/' ? '/' : rest }
  }
  return { region: null, cleanPath: pathname || '/' }
}
