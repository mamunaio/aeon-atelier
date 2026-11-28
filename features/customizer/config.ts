import { PRODUCTS } from '../../data/products'
import { getProductDemoPhotos } from '../../data/productImages'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  LOCATION_META,
  getPrintConfigForKind,
  pctToCanvasArea,
} from './printAreas'
import type { CraftMethod, CustomizableProduct, CustomizerLocation, PrintArea } from './types'

export { CANVAS_WIDTH, CANVAS_HEIGHT, LOCATION_META }

export const CRAFT_METHODS: Record<
  CraftMethod,
  { label: string; desc: string; fee: number }
> = {
  dtg: { label: 'DTG Print', desc: 'Soft water-based ink', fee: 0 },
  embroidery: { label: 'Embroidery', desc: 'Bespoke stitched thread', fee: 12 },
  puff: { label: '3D Puff', desc: 'Raised tactile print', fee: 8 },
}

export const FABRIC_META: Record<string, { gsm: string; fee: number }> = {
  'Organic Cotton': { gsm: '220 GSM', fee: 0 },
  'Combed Cotton': { gsm: '200 GSM', fee: 0 },
  'Pima Cotton': { gsm: '260 GSM', fee: 12 },
  'French Terry': { gsm: '380 GSM', fee: 18 },
  'Merino Wool': { gsm: '290 GSM', fee: 25 },
  'Linen Blend': { gsm: '190 GSM', fee: 10 },
  'Tech Knit': { gsm: '250 GSM', fee: 14 },
  'Recycled Poly': { gsm: '210 GSM', fee: 0 },
  Denim: { gsm: '400 GSM', fee: 15 },
  Ripstop: { gsm: '240 GSM', fee: 10 },
  'Premium Leather': { gsm: 'Full-grain', fee: 30 },
  'Vegan Leather': { gsm: 'Matte', fee: 12 },
}

export const CUSTOMIZER_FONTS = [
  'Space Grotesk',
  'Inter',
  'Playfair Display',
  'Bebas Neue',
  'Montserrat',
  'Oswald',
  'Cinzel',
  'Roboto Mono',
  'Lora',
  'Pacifico',
  'Permanent Marker',
]

export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Cinzel:wght@600;700&family=Inter:wght@400;600;700&family=Lora:ital,wght@0,500;0,700;1,500;1,700&family=Montserrat:ital,wght@0,500;0,700;1,500;1,700&family=Oswald:wght@500;700&family=Pacifico&family=Permanent+Marker&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Roboto+Mono:ital,wght@0,400;0,700;1,400&family=Space+Grotesk:wght@500;700&display=swap'

export const TEXT_SWATCHES = [
  '#F2EFE9',
  '#09090B',
  '#C6A87C',
  '#E03E36',
  '#9E988E',
  '#3F5E42',
  '#1C2541',
  '#F2A7C4',
]

export const customizableProducts: CustomizableProduct[] = PRODUCTS.filter((p) => p.customizable).map(
  (p, idx) => {
    const cfg = getPrintConfigForKind(p.kind)
    const printAreas: Partial<Record<CustomizerLocation, PrintArea>> = {}
    const mockups: Partial<Record<CustomizerLocation, string>> = {}
    const printFees: Partial<Record<CustomizerLocation, number>> = {}

    for (const loc of cfg.locations) {
      const pct = cfg.areasPct[loc]
      const mockup = cfg.mockups[loc]
      if (pct && mockup) {
        printAreas[loc] = pctToCanvasArea(pct)
        mockups[loc] = mockup
        printFees[loc] = cfg.fees[loc] ?? 15
      }
    }

    const photos = getProductDemoPhotos(p.kind, idx)

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      kind: p.kind,
      gender: p.gender,
      basePrice: p.price,
      thumbnail: photos[0] ?? '',
      colors: p.colors.map((c) => ({ name: c.name, hex: c.hex })),
      sizes: p.sizes,
      fabrics: p.fabrics,
      styles: p.styles.map((s) => ({
        id: s.id,
        name: s.name,
        fit: s.fit,
        tagline: s.tagline,
      })),
      mockups,
      printAreas,
      printFees,
    }
  }
)
