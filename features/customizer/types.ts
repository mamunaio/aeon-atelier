import type { GarmentKind, Gender } from '../../types'

export type CustomizerLocation =
  | 'front'
  | 'back'
  | 'leftChest'
  | 'rightChest'
  | 'sleeve'
  | 'side'
  | 'wrap'

export interface PrintArea {
  x: number
  y: number
  width: number
  height: number
}

export interface ProductColorSwatch {
  name: string
  hex: string
}

export interface ProductStyleOption {
  id: string
  name: string
  fit: string
  tagline: string
}

export type CraftMethod = 'dtg' | 'embroidery' | 'puff'
export type LightingMood = 'daylight' | 'moody' | 'warm'
export type BodyForm = 'men' | 'women' | 'kids'

export interface CustomMeasurements {
  unit: 'in' | 'cm'
  chest: string
  shoulder: string
  length: string
  sleeve: string
}

export interface CustomizableProduct {
  id: string
  slug: string
  name: string
  category: string
  kind: GarmentKind
  gender: Gender
  basePrice: number
  thumbnail: string
  colors: ProductColorSwatch[]
  sizes: string[]
  fabrics: string[]
  styles: ProductStyleOption[]
  mockups: Partial<Record<CustomizerLocation, string>>
  printAreas: Partial<Record<CustomizerLocation, PrintArea>>
  printFees: Partial<Record<CustomizerLocation, number>>
}

export interface CustomLayer {
  id: string
  type: 'text' | 'image'
  location: CustomizerLocation
  visible: boolean
  locked?: boolean
  x: number
  y: number
  width?: number
  height?: number
  scaleX: number
  scaleY: number
  rotation: number
  // Text properties
  text?: string
  fontFamily?: string
  fontSize?: number
  fontWeight?: 'normal' | 'bold'
  fontStyle?: 'normal' | 'italic'
  fill?: string
  // Image properties (client-side URL.createObjectURL)
  src?: string
  fileName?: string
}

export interface DesignState {
  productId: string
  baseColor: string
  size: string
  styleId: string
  fabric: string
  craftMethod: CraftMethod
  useCustomMeasurements: boolean
  measurements?: CustomMeasurements
  tailorNote?: string
  giftWrap?: boolean
  giftMessage?: string
  location: CustomizerLocation
  layers: CustomLayer[]
}

export interface SavedCustomDesign {
  id: string
  name: string
  design: DesignState
  previewDataUrl?: string
  previewImages?: Partial<Record<CustomizerLocation, string>>
  createdAt: string
}
