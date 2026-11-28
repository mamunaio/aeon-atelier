'use client'

import { create } from 'zustand'
import { customizableProducts } from './config'
import type {
  BodyForm,
  CraftMethod,
  CustomLayer,
  CustomMeasurements,
  CustomizerLocation,
  DesignState,
  LightingMood,
  SavedCustomDesign,
} from './types'

const STORAGE_KEY = 'taiomei.customizer.saved'

interface HistorySnapshot {
  layers: CustomLayer[]
}

interface CustomizerStore {
  productId: string
  baseColor: string
  trimColor: string
  lightingMood: LightingMood
  bodyForm: BodyForm
  selectedSize: string
  selectedStyleId: string
  selectedFabric: string
  useCustomMeasurements: boolean
  measurements: CustomMeasurements
  craftMethod: CraftMethod
  tailorNote: string
  giftWrap: boolean
  giftMessage: string
  location: CustomizerLocation
  layers: CustomLayer[]
  selectedId: string | null
  past: HistorySnapshot[]
  future: HistorySnapshot[]
  savedDesigns: SavedCustomDesign[]

  initFromSlug: (slug?: string | null) => void
  setProduct: (productId: string) => void
  setBaseColor: (hex: string) => void
  setTrimColor: (hex: string) => void
  setLightingMood: (mood: LightingMood) => void
  setBodyForm: (form: BodyForm) => void
  setSize: (size: string) => void
  setStyleId: (styleId: string) => void
  setFabric: (fabric: string) => void
  setUseCustomMeasurements: (v: boolean) => void
  setMeasurement: (field: keyof CustomMeasurements, value: string) => void
  setCraftMethod: (method: CraftMethod) => void
  setTailorNote: (note: string) => void
  setGiftWrap: (v: boolean) => void
  setGiftMessage: (msg: string) => void
  loadDesignState: (design: DesignState) => void
  setLocation: (loc: CustomizerLocation) => void
  setSelectedId: (id: string | null) => void

  addLayer: (layer: CustomLayer) => void
  updateLayer: (id: string, patch: Partial<CustomLayer>, recordHistory?: boolean) => void
  toggleVisibility: (id: string) => void
  toggleLock: (id: string) => void
  moveLayer: (id: string, dir: 'up' | 'down') => void
  removeLayer: (id: string) => void
  resetLayers: () => void

  undo: () => void
  redo: () => void
  saveToLocal: (previewDataUrl?: string) => SavedCustomDesign
  loadSavedDesigns: () => void
  getDesignState: () => DesignState
}

const firstProduct = customizableProducts[0]

const defaultMeasurements = (): CustomMeasurements => ({
  unit: 'in',
  chest: '',
  shoulder: '',
  length: '',
  sleeve: '',
})

export const useCustomizerStore = create<CustomizerStore>((set, get) => ({
  productId: firstProduct?.id ?? '',
  baseColor: firstProduct?.colors[0]?.hex ?? '#0e0e12',
  trimColor: firstProduct?.colors[0]?.hex ?? '#0e0e12',
  lightingMood: 'daylight',
  bodyForm: firstProduct?.gender === 'women' ? 'women' : 'men',
  selectedSize: firstProduct?.sizes[Math.floor((firstProduct?.sizes.length ?? 0) / 2)] ?? 'M',
  selectedStyleId: firstProduct?.styles[0]?.id ?? 'style-0',
  selectedFabric: firstProduct?.fabrics[0] ?? 'Organic Cotton',
  useCustomMeasurements: false,
  measurements: defaultMeasurements(),
  craftMethod: 'dtg',
  tailorNote: '',
  giftWrap: false,
  giftMessage: '',
  location: 'front',
  layers: [],
  selectedId: null,
  past: [],
  future: [],
  savedDesigns: [],

  initFromSlug: (slug) => {
    if (!slug) return
    const found = customizableProducts.find((p) => p.slug === slug || p.id === slug)
    if (!found) return
    const validLocs = Object.keys(found.mockups) as CustomizerLocation[]
    set({
      productId: found.id,
      baseColor: found.colors[0]?.hex ?? '#0e0e12',
      trimColor: found.colors[0]?.hex ?? '#0e0e12',
      bodyForm: found.gender === 'women' ? 'women' : 'men',
      selectedSize: found.sizes[Math.floor(found.sizes.length / 2)] ?? found.sizes[0] ?? 'M',
      selectedStyleId: found.styles[0]?.id ?? 'style-0',
      selectedFabric: found.fabrics[0] ?? 'Organic Cotton',
      location: validLocs[0] ?? 'front',
      layers: [],
      selectedId: null,
      past: [],
      future: [],
    })
  },

  setProduct: (productId) => {
    const found = customizableProducts.find((p) => p.id === productId)
    if (!found) return
    const validLocs = Object.keys(found.mockups) as CustomizerLocation[]
    set({
      productId: found.id,
      baseColor: found.colors[0]?.hex ?? '#0e0e12',
      trimColor: found.colors[0]?.hex ?? '#0e0e12',
      bodyForm: found.gender === 'women' ? 'women' : 'men',
      selectedSize: found.sizes[Math.floor(found.sizes.length / 2)] ?? found.sizes[0] ?? 'M',
      selectedStyleId: found.styles[0]?.id ?? 'style-0',
      selectedFabric: found.fabrics[0] ?? 'Organic Cotton',
      location: validLocs.includes(get().location) ? get().location : validLocs[0] ?? 'front',
      layers: [],
      selectedId: null,
      past: [],
      future: [],
    })
  },

  setBaseColor: (baseColor) => set({ baseColor, trimColor: baseColor }),
  setTrimColor: (trimColor) => set({ trimColor }),
  setLightingMood: (lightingMood) => set({ lightingMood }),
  setBodyForm: (bodyForm) => set({ bodyForm }),
  setSize: (selectedSize) => set({ selectedSize }),
  setStyleId: (selectedStyleId) => set({ selectedStyleId }),
  setFabric: (selectedFabric) => set({ selectedFabric }),
  setUseCustomMeasurements: (useCustomMeasurements) => set({ useCustomMeasurements }),
  setMeasurement: (field, value) =>
    set((s) => ({
      measurements: { ...s.measurements, [field]: value },
    })),
  setCraftMethod: (craftMethod) => set({ craftMethod }),
  setTailorNote: (tailorNote) => set({ tailorNote }),
  setGiftWrap: (giftWrap) => set({ giftWrap }),
  setGiftMessage: (giftMessage) => set({ giftMessage }),
  loadDesignState: (d) =>
    set({
      productId: d.productId,
      baseColor: d.baseColor,
      trimColor: d.baseColor,
      selectedSize: d.size || 'M',
      selectedStyleId: d.styleId || 'style-0',
      selectedFabric: d.fabric || 'Organic Cotton',
      craftMethod: d.craftMethod || 'dtg',
      useCustomMeasurements: Boolean(d.useCustomMeasurements),
      measurements: d.measurements ?? defaultMeasurements(),
      tailorNote: d.tailorNote ?? '',
      giftWrap: Boolean(d.giftWrap),
      giftMessage: d.giftMessage ?? '',
      location: d.location || 'front',
      layers: Array.isArray(d.layers) ? d.layers : [],
      selectedId: null,
      past: [],
      future: [],
    }),

  setLocation: (location) => set({ location, selectedId: null }),

  setSelectedId: (selectedId) => set({ selectedId }),

  addLayer: (layer) =>
    set((s) => ({
      past: [...s.past.slice(-29), { layers: s.layers }],
      future: [],
      layers: [...s.layers, layer],
      selectedId: layer.id,
    })),

  updateLayer: (id, patch, recordHistory = true) =>
    set((s) => ({
      past: recordHistory ? [...s.past.slice(-29), { layers: s.layers }] : s.past,
      future: recordHistory ? [] : s.future,
      layers: s.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    })),

  toggleVisibility: (id) =>
    set((s) => ({
      past: [...s.past.slice(-29), { layers: s.layers }],
      future: [],
      layers: s.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),

  toggleLock: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),

  moveLayer: (id, dir) =>
    set((s) => {
      const idx = s.layers.findIndex((l) => l.id === id)
      if (idx < 0) return s
      const target = dir === 'up' ? idx + 1 : idx - 1
      if (target < 0 || target >= s.layers.length) return s
      const next = [...s.layers]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return {
        past: [...s.past.slice(-29), { layers: s.layers }],
        future: [],
        layers: next,
      }
    }),

  removeLayer: (id) =>
    set((s) => ({
      past: [...s.past.slice(-29), { layers: s.layers }],
      future: [],
      layers: s.layers.filter((l) => l.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  resetLayers: () =>
    set((s) => ({
      past: s.layers.length > 0 ? [...s.past.slice(-29), { layers: s.layers }] : s.past,
      future: [],
      layers: [],
      selectedId: null,
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s
      const previous = s.past[s.past.length - 1]
      return {
        past: s.past.slice(0, -1),
        future: [{ layers: s.layers }, ...s.future],
        layers: previous.layers,
        selectedId: null,
      }
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s
      const next = s.future[0]
      return {
        past: [...s.past, { layers: s.layers }],
        future: s.future.slice(1),
        layers: next.layers,
        selectedId: null,
      }
    }),

  getDesignState: () => {
    const s = get()
    return {
      productId: s.productId,
      baseColor: s.baseColor,
      size: s.useCustomMeasurements ? 'Custom' : s.selectedSize,
      styleId: s.selectedStyleId,
      fabric: s.selectedFabric,
      craftMethod: s.craftMethod,
      useCustomMeasurements: s.useCustomMeasurements,
      measurements: s.useCustomMeasurements ? s.measurements : undefined,
      tailorNote: s.tailorNote.trim() || undefined,
      giftWrap: s.giftWrap,
      giftMessage: s.giftWrap ? s.giftMessage.trim() || undefined : undefined,
      location: s.location,
      layers: s.layers,
    }
  },

  saveToLocal: (previewDataUrl) => {
    const s = get()
    const prod = customizableProducts.find((p) => p.id === s.productId)
    const entry: SavedCustomDesign = {
      id: `dsn-${Date.now().toString(36)}`,
      name: `${prod?.name ?? 'Custom'} — ${new Date().toLocaleDateString()}`,
      design: s.getDesignState(),
      previewDataUrl,
      createdAt: new Date().toISOString(),
    }
    const next = [entry, ...s.savedDesigns].slice(0, 15)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* ignore quota errors */
    }
    set({ savedDesigns: next })
    return entry
  },

  loadSavedDesigns: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as SavedCustomDesign[]
      if (Array.isArray(parsed)) set({ savedDesigns: parsed })
    } catch {
      /* ignore malformed storage */
    }
  },
}))
