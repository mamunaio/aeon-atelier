import type { GarmentKind } from '../../types'
import type { CustomizerLocation, PrintArea } from './types'

export const CANVAS_WIDTH = 500
export const CANVAS_HEIGHT = 560

/** Percentage-based print area (0–100 relative to canvas width/height) */
export interface PrintAreaPct {
  x: number
  y: number
  width: number
  height: number
}

export interface CategoryPrintConfig {
  locations: CustomizerLocation[]
  areasPct: Partial<Record<CustomizerLocation, PrintAreaPct>>
  fees: Partial<Record<CustomizerLocation, number>>
  mockups: Partial<Record<CustomizerLocation, string>>
}

export const LOCATION_META: Record<CustomizerLocation, { label: string; short: string }> = {
  front: { label: 'Front', short: 'Front' },
  back: { label: 'Back', short: 'Back' },
  leftChest: { label: 'Left Chest', short: 'L. Chest' },
  rightChest: { label: 'Right Chest', short: 'R. Chest' },
  sleeve: { label: 'Sleeve', short: 'Sleeve' },
  side: { label: 'Side', short: 'Side' },
  wrap: { label: 'Wrap', short: 'Wrap' },
}

const APPAREL_AREAS_PCT: Partial<Record<CustomizerLocation, PrintAreaPct>> = {
  front: { x: 33.6, y: 27.5, width: 32.8, height: 39.2 },
  back: { x: 33.6, y: 25.0, width: 32.8, height: 42.0 },
  leftChest: { x: 53.2, y: 28.2, width: 13.2, height: 11.8 },
  rightChest: { x: 33.6, y: 28.2, width: 13.2, height: 11.8 },
  sleeve: { x: 35.0, y: 31.2, width: 28.0, height: 26.8 },
}

const APPAREL_FEES: Partial<Record<CustomizerLocation, number>> = {
  front: 15,
  back: 18,
  leftChest: 12,
  rightChest: 12,
  sleeve: 14,
}

export const PRINT_CONFIG_BY_KIND: Partial<Record<GarmentKind | 'mug', CategoryPrintConfig>> = {
  tshirt: {
    locations: ['front', 'back', 'leftChest', 'rightChest', 'sleeve'],
    areasPct: APPAREL_AREAS_PCT,
    fees: APPAREL_FEES,
    mockups: {
      front: '/mockups/tshirt-front.svg',
      back: '/mockups/tshirt-back.svg',
      leftChest: '/mockups/tshirt-front.svg',
      rightChest: '/mockups/tshirt-front.svg',
      sleeve: '/mockups/tshirt-sleeve.svg',
    },
  },
  polo: {
    locations: ['front', 'back', 'leftChest', 'rightChest', 'sleeve'],
    areasPct: APPAREL_AREAS_PCT,
    fees: APPAREL_FEES,
    mockups: {
      front: '/mockups/tshirt-front.svg',
      back: '/mockups/tshirt-back.svg',
      leftChest: '/mockups/tshirt-front.svg',
      rightChest: '/mockups/tshirt-front.svg',
      sleeve: '/mockups/tshirt-sleeve.svg',
    },
  },
  shirt: {
    locations: ['front', 'back', 'leftChest', 'rightChest', 'sleeve'],
    areasPct: APPAREL_AREAS_PCT,
    fees: APPAREL_FEES,
    mockups: {
      front: '/mockups/tshirt-front.svg',
      back: '/mockups/tshirt-back.svg',
      leftChest: '/mockups/tshirt-front.svg',
      rightChest: '/mockups/tshirt-front.svg',
      sleeve: '/mockups/tshirt-sleeve.svg',
    },
  },
  hoodie: {
    locations: ['front', 'back', 'leftChest', 'rightChest', 'sleeve'],
    areasPct: {
      ...APPAREL_AREAS_PCT,
      front: { x: 34.4, y: 29.0, width: 31.2, height: 32.0 },
    },
    fees: APPAREL_FEES,
    mockups: {
      front: '/mockups/hoodie-front.svg',
      back: '/mockups/hoodie-back.svg',
      leftChest: '/mockups/hoodie-front.svg',
      rightChest: '/mockups/hoodie-front.svg',
      sleeve: '/mockups/tshirt-sleeve.svg',
    },
  },
  sweatshirt: {
    locations: ['front', 'back', 'leftChest', 'rightChest', 'sleeve'],
    areasPct: APPAREL_AREAS_PCT,
    fees: APPAREL_FEES,
    mockups: {
      front: '/mockups/hoodie-front.svg',
      back: '/mockups/hoodie-back.svg',
      leftChest: '/mockups/hoodie-front.svg',
      rightChest: '/mockups/hoodie-front.svg',
      sleeve: '/mockups/tshirt-sleeve.svg',
    },
  },
  cap: {
    locations: ['front'],
    areasPct: {
      front: { x: 36.4, y: 31.2, width: 27.2, height: 15.2 },
    },
    fees: { front: 12 },
    mockups: {
      front: '/mockups/cap-front.svg',
    },
  },
  hat: {
    locations: ['front'],
    areasPct: {
      front: { x: 36.4, y: 31.2, width: 27.2, height: 15.2 },
    },
    fees: { front: 12 },
    mockups: {
      front: '/mockups/cap-front.svg',
    },
  },
  bag: {
    locations: ['front', 'back'],
    areasPct: {
      front: { x: 31.0, y: 40.2, width: 38.0, height: 33.0 },
      back: { x: 31.0, y: 40.2, width: 38.0, height: 33.0 },
    },
    fees: { front: 16, back: 16 },
    mockups: {
      front: '/mockups/bag-front.svg',
      back: '/mockups/bag-front.svg',
    },
  },
  mug: {
    locations: ['wrap', 'side'],
    areasPct: {
      wrap: { x: 25.0, y: 32.0, width: 50.0, height: 36.0 },
      side: { x: 35.0, y: 32.0, width: 30.0, height: 36.0 },
    },
    fees: { wrap: 14, side: 10 },
    mockups: {
      wrap: '/mockups/bag-front.svg',
      side: '/mockups/bag-front.svg',
    },
  },
}

const DEFAULT_CONFIG: CategoryPrintConfig = PRINT_CONFIG_BY_KIND.tshirt!

export function getPrintConfigForKind(kind: GarmentKind): CategoryPrintConfig {
  return PRINT_CONFIG_BY_KIND[kind] ?? DEFAULT_CONFIG
}

export function pctToCanvasArea(pct: PrintAreaPct, width = CANVAS_WIDTH, height = CANVAS_HEIGHT): PrintArea {
  return {
    x: Math.round((pct.x / 100) * width),
    y: Math.round((pct.y / 100) * height),
    width: Math.round((pct.width / 100) * width),
    height: Math.round((pct.height / 100) * height),
  }
}
