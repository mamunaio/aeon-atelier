'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams, Link } from '../../lib/router'
import { ChevronRight, Move, Undo2, Redo2, Target, Eye, Sun, User } from 'lucide-react'
import { PRODUCTS } from '../../data/products'
import { useAddToCart } from '../../hooks/useAddToCart'
import { useAuth } from '../../store/auth'
import { useUI } from '../../store/ui'
import { useI18n } from '../../i18n'
import { useHead } from '../../lib/seo'
import {
  CRAFT_METHODS,
  customizableProducts,
  FABRIC_META,
  GOOGLE_FONTS_HREF,
  LOCATION_META,
} from './config'
import { useCustomizerStore } from './useCustomizerStore'
import { LeftControls } from './LeftControls'
import { RightTools } from './RightTools'
import { AnglePreviewModal, type AngleSlide } from './AnglePreviewModal'
import type { StudioCanvasHandle } from './StudioCanvas'
import type { BodyForm, CustomizerLocation, LightingMood } from './types'

const Garment3DStudio = dynamic(() => import('./Garment3DStudio'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] sm:h-[520px] w-full rounded-xl bg-white/20 animate-pulse grid place-items-center text-xs font-mono text-[#3F3F46]">
      Loading 3D Studio...
    </div>
  ),
})

function stageToneForColor(hex: string): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return '#DFDDD6'
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  // Light garments get a deeper warm stone stage; dark garments get a luminous neutral stage
  if (lum > 0.72) return '#C9C4B9'
  if (lum < 0.25) return '#E8E4DC'
  return '#DDD9D0'
}

export default function CustomizerStudio() {
  const { t } = useI18n()
  const [params] = useSearchParams()
  const addToCart = useAddToCart()
  const { user, saveDesign: saveAuthDesign } = useAuth()
  const { pushToast, setStep } = useUI()

  const {
    productId,
    baseColor,
    trimColor,
    selectedFabric,
    lightingMood,
    bodyForm,
    location,
    layers,
    selectedId,
    past,
    future,
    initFromSlug,
    setLocation,
    setLightingMood,
    setBodyForm,
    setSelectedId,
    updateLayer,
    undo,
    redo,
    saveToLocal,
    loadSavedDesigns,
    loadDesignState,
    getDesignState,
  } = useCustomizerStore()

  const [mounted, setMounted] = useState(false)
  const [mobileTab, setMobileTab] = useState<'product' | 'tools'>('tools')
  const [showHotspots, setShowHotspots] = useState(true)
  const [anglePreviewOpen, setAnglePreviewOpen] = useState(false)
  const [angleSlides, setAngleSlides] = useState<AngleSlide[]>([])
  const canvasHandleRef = useRef<StudioCanvasHandle | null>(null)
  const canvasBoxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    setStep('customize')
    loadSavedDesigns()
  }, [setStep, loadSavedDesigns])

  useEffect(() => {
    const slug = params.get('product')
    if (slug) initFromSlug(slug)
    const designId = params.get('designId')
    if (designId) {
      fetch(`/api/customizer/designs?id=${encodeURIComponent(designId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.design) {
            loadDesignState(data.design)
            pushToast({ kind: 'info', title: 'Shared Design Loaded', desc: 'Ready to edit in 3D' })
          }
        })
        .catch(() => {})
    }
  }, [params, initFromSlug, loadDesignState, pushToast])

  useHead({
    title: `${t('customize.title')} — TaioMei`,
    description: t('customize.sub'),
    path: '/customize',
  })

  const activeProduct =
    customizableProducts.find((p) => p.id === productId) ?? customizableProducts[0]
  if (!activeProduct) return null

  const mockupSrc =
    activeProduct.mockups[location] ??
    activeProduct.mockups.front ??
    '/mockups/tshirt-front.svg'
  const printArea = activeProduct.printAreas[location] ?? {
    x: 168,
    y: 155,
    width: 164,
    height: 220,
  }
  const locationLayers = layers.filter((l) => l.location === location)

  const handleAddToCart = async () => {
    const catalogProduct = PRODUCTS.find((p) => p.id === activeProduct.id) ?? PRODUCTS[0]
    const designJson = getDesignState()
    const usedLocations = Array.from(
      new Set(layers.filter((l) => l.visible).map((l) => l.location))
    )
    const printCharge = usedLocations.reduce(
      (sum, loc) => sum + (activeProduct.printFees[loc] ?? 15),
      0
    )

    // Capture a PNG thumbnail for each used location (and fallback to current view)
    const previewImages: Partial<Record<CustomizerLocation, string>> = {}
    const originalLoc = location
    if (usedLocations.length > 0) {
      for (const loc of usedLocations) {
        if (loc !== useCustomizerStore.getState().location) {
          useCustomizerStore.getState().setLocation(loc)
          await new Promise((r) => setTimeout(r, 90))
        }
        const shot = canvasHandleRef.current?.exportPng()
        if (shot) previewImages[loc] = shot
      }
      if (useCustomizerStore.getState().location !== originalLoc) {
        useCustomizerStore.getState().setLocation(originalLoc)
      }
    }
    const previewDataUrl =
      previewImages[originalLoc] ??
      Object.values(previewImages)[0] ??
      canvasHandleRef.current?.exportPng() ??
      undefined

    // Best-effort client preview PNG upload to /api/customizer/upload (local/R2)
    let uploadedPreviewUrl = previewDataUrl
    if (previewDataUrl) {
      try {
        const blob = await (await fetch(previewDataUrl)).blob()
        const form = new FormData()
        form.append('file', new File([blob], `${activeProduct.slug}-preview.png`, { type: 'image/png' }))
        const res = await fetch('/api/customizer/upload', { method: 'POST', body: form })
        if (res.ok) {
          const data = (await res.json()) as { url?: string }
          if (data.url) uploadedPreviewUrl = data.url
        }
      } catch {
        /* keep dataUrl preview fallback */
      }
    }

    const r = canvasBoxRef.current?.getBoundingClientRect()
    const colorIdx = Math.max(
      0,
      catalogProduct.colors.findIndex((c) => c.hex === baseColor)
    )
    const st = useCustomizerStore.getState()
    const fabricFee = FABRIC_META[st.selectedFabric]?.fee ?? 0
    const craftFee = usedLocations.length > 0 ? CRAFT_METHODS[st.craftMethod].fee : 0
    const giftFee = st.giftWrap ? 15 : 0
    const craftLabel = CRAFT_METHODS[st.craftMethod].label
    const zoneLabel =
      usedLocations.length > 0
        ? `${layers.length} layer${layers.length !== 1 ? 's' : ''} (${usedLocations.map((l) => LOCATION_META[l].short).join(', ')})`
        : 'Base Garment'

    addToCart(catalogProduct, {
      colorIdx,
      styleId: st.selectedStyleId,
      size: st.useCustomMeasurements ? 'Made-to-Measure' : st.selectedSize,
      fabric: st.selectedFabric,
      priceOverride: activeProduct.basePrice + fabricFee + craftFee + printCharge + giftFee,
      customizationLabel: `${craftLabel} · ${zoneLabel}${st.tailorNote.trim() ? ' · Note' : ''}${st.giftWrap ? ' · Gift Box' : ''}`,
      previewImage: uploadedPreviewUrl,
      designJson: { ...designJson, previewImages },
      origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined,
    })
  }

  const handleSaveDesign = () => {
    const preview = canvasHandleRef.current?.exportPng() ?? undefined
    const saved = saveToLocal(preview)
    if (user) {
      saveAuthDesign({
        id: saved.id,
        name: `${activeProduct.name} · ${LOCATION_META[location].short}`,
        productId: activeProduct.id,
        colorName: activeProduct.colors.find((c) => c.hex === baseColor)?.name ?? 'Custom',
        elements: [],
        createdAt: saved.createdAt,
        thumbnail: preview,
      })
    }
    pushToast({ kind: 'success', title: t('customize.savedToast'), desc: activeProduct.name })
  }

  const handleShareDesign = async () => {
    try {
      const res = await fetch('/api/customizer/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design: getDesignState() }),
      })
      if (!res.ok) throw new Error('Share failed')
      const { id } = (await res.json()) as { id: string }
      const url = `${window.location.origin}/customize?designId=${id}`
      await navigator.clipboard?.writeText(url).catch(() => {})
      pushToast({ kind: 'success', title: 'Share Link Copied', desc: url })
    } catch {
      pushToast({ kind: 'error', title: 'Share Error', desc: 'Could not generate share link.' })
    }
  }

  const handleOpenAnglePreview = async () => {
    const validLocs = Object.keys(activeProduct.mockups) as CustomizerLocation[]
    const originalLoc = location
    const slides: AngleSlide[] = []

    for (const loc of validLocs) {
      if (useCustomizerStore.getState().location !== loc) {
        useCustomizerStore.getState().setLocation(loc)
        await new Promise((r) => setTimeout(r, 90))
      }
      const imageUrl = canvasHandleRef.current?.exportPng()
      if (imageUrl) {
        slides.push({
          location: loc,
          label: LOCATION_META[loc]?.label ?? loc,
          imageUrl,
          layerCount: layers.filter((l) => l.location === loc && l.visible).length,
        })
      }
    }

    if (useCustomizerStore.getState().location !== originalLoc) {
      useCustomizerStore.getState().setLocation(originalLoc)
    }

    if (slides.length > 0) {
      setAngleSlides(slides)
      setAnglePreviewOpen(true)
    }
  }

  return (
    <div className="container-max section-pad">
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      {/* Breadcrumb */}
      <nav className="text-xs font-mono uppercase tracking-[0.14em] text-[#9E988E] mb-5 flex items-center gap-2">
        <Link to="/" className="hover:text-[#F2EFE9] transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight size={12} className="opacity-50" />
        <span className="text-[#F2EFE9]">{t('nav.customize')}</span>
      </nav>

      {/* Studio Header + Undo/Redo */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-8 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#9E988E] mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
            TaioMei Bespoke Studio
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#F2EFE9]">
            {t('customize.title')}
          </h1>
          <p className="text-sm text-[#9E988E] mt-1">{t('customize.sub')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 px-3.5 py-2 text-xs font-mono text-[#F2EFE9] disabled:opacity-30 transition-colors"
          >
            <Undo2 size={13} /> Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 px-3.5 py-2 text-xs font-mono text-[#F2EFE9] disabled:opacity-30 transition-colors"
          >
            <Redo2 size={13} /> Redo
          </button>
        </div>
      </div>

      {/* 3-Column Desktop Layout (Mobile: Preview top + Tabbed controls below) */}
      <div className="grid lg:grid-cols-[290px_1fr_310px] gap-6 items-start">
        {/* Desktop Left Controls */}
        <div className="hidden lg:block">
          <LeftControls activeProduct={activeProduct} />
        </div>

        {/* Center Live 3D Studio Canvas */}
        <div>
          {(() => {
            const validLocations = Object.keys(activeProduct.mockups) as CustomizerLocation[]
            const locIndex = Math.max(0, validLocations.indexOf(location))
            const stageTone =
              lightingMood === 'moody'
                ? '#2B2B32'
                : lightingMood === 'warm'
                ? '#DFD3BE'
                : stageToneForColor(baseColor)
            const isDarkStage = lightingMood === 'moody'
            return (
              <div
                ref={canvasBoxRef}
                className="relative rounded-2xl border border-white/15 p-4 sm:p-6 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                style={{
                  backgroundColor: stageTone,
                  transition: 'background-color 0.9s cubic-bezier(0.65, 0, 0.15, 1)',
                }}
              >
                {/* Overhead spotlight + subtle bottom vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isDarkStage
                      ? 'radial-gradient(65% 70% at 50% 34%, rgba(255,255,255,0.14), transparent 72%), linear-gradient(180deg, transparent 62%, rgba(0,0,0,0.35))'
                      : 'radial-gradient(65% 70% at 50% 34%, rgba(255,255,255,0.68), transparent 72%), linear-gradient(180deg, transparent 62%, rgba(0,0,0,0.08))',
                  }}
                />

                {/* Diagonal runway floor light beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{
                    background:
                      'linear-gradient(100deg, rgba(255,255,255,0.42), rgba(255,255,255,0.05) 70%)',
                    clipPath: 'polygon(8% 100%, 74% 100%, 93% 68%, 84% 68%)',
                  }}
                />

                {/* Subtle film grain */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-multiply"
                  style={{
                    backgroundImage:
                      'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'220\' height=\'220\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0\'/%3E%3C/filter%3E%3Crect width=\'220\' height=\'220\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
                  }}
                />

                {/* Editorial Watermark Numeral behind garment */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
                >
                  <span
                    className="font-serif italic text-[clamp(180px,28vw,320px)] leading-none text-white/45 mix-blend-soft-light transition-transform duration-700 ease-out"
                    style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                  >
                    {String(locIndex + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Top Stage Bar */}
                <div
                  className={`relative z-10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.16em] mb-2 ${
                    isDarkStage ? 'text-[#C7C1B8]' : 'text-[#3F3F46]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      isDarkStage ? 'text-[#F2EFE9]' : 'text-[#18181B]'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
                    {activeProduct.name} · 3D
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center rounded-full border border-black/15 bg-white/50 p-0.5 text-[9px] text-[#18181B]">
                      <User size={10} className="mx-1 opacity-70" />
                      {(['men', 'women', 'kids'] as BodyForm[]).map((bf) => (
                        <button
                          key={bf}
                          type="button"
                          onClick={() => setBodyForm(bf)}
                          className={`px-2 py-0.5 rounded-full capitalize transition-colors ${
                            bodyForm === bf ? 'bg-[#18181B] text-white' : 'hover:bg-white/70'
                          }`}
                        >
                          {bf}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex items-center rounded-full border border-black/15 bg-white/50 p-0.5 text-[9px] text-[#18181B]">
                      <Sun size={10} className="mx-1 opacity-70" />
                      {(['daylight', 'warm', 'moody'] as LightingMood[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setLightingMood(m)}
                          className={`px-2 py-0.5 rounded-full capitalize transition-colors ${
                            lightingMood === m ? 'bg-[#18181B] text-white' : 'hover:bg-white/70'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenAnglePreview}
                      title="Preview all customized angles"
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-black/15 bg-white/55 text-[#18181B] hover:bg-white text-[9px] transition-colors"
                    >
                      <Eye size={10} />
                      Angles
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHotspots((v) => !v)}
                      aria-pressed={showHotspots}
                      title="Toggle print zone guide"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] transition-colors ${
                        showHotspots
                          ? 'bg-[#18181B] text-[#F2EFE9] border-[#18181B]'
                          : 'bg-white/40 text-[#3F3F46] border-black/15 hover:bg-white/70'
                      }`}
                    >
                      <Target size={10} />
                      Zones
                    </button>
                  </div>
                </div>

                {/* Direct Interactive 3D Studio */}
                <div className="relative z-10 w-full max-w-[540px] mx-auto">
                  <Garment3DStudio
                    ref={canvasHandleRef}
                    kind={activeProduct.kind}
                    bodyForm={bodyForm}
                    baseColor={baseColor}
                    trimColor={trimColor}
                    fabric={selectedFabric}
                    lightingMood={lightingMood}
                    location={location}
                    printArea={printArea}
                    layers={layers}
                    selectedId={selectedId}
                    showZones={showHotspots}
                    onSelect={setSelectedId}
                    onUpdateLayer={updateLayer}
                  />
                </div>

                <div
                  className={`relative z-10 mt-2 flex items-center justify-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.16em] ${
                    isDarkStage ? 'text-[#C7C1B8]' : 'text-[#52525B]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block w-8 h-px bg-current origin-left animate-[studioDraw_2.4s_cubic-bezier(0.65,0,0.15,1)_infinite]"
                  />
                  <Move size={12} className="text-[#E03E36]" />
                  Drag garment to orbit 360° · Drag text/art to move
                </div>
                <style jsx global>{`
                  @keyframes studioDraw {
                    0% { transform: scaleX(0); opacity: 0.9; }
                    50% { transform: scaleX(1); opacity: 0.9; }
                    100% { transform: scaleX(1); opacity: 0; }
                  }
                `}</style>
              </div>
            )
          })()}

          {/* Mobile Tab Switcher (only visible below lg) */}
          <div className="lg:hidden mt-5">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#0E0E12] border border-white/12 mb-4">
              <button
                type="button"
                onClick={() => setMobileTab('product')}
                className={`py-2 rounded-full text-xs font-medium transition-colors ${
                  mobileTab === 'product' ? 'bg-[#F2EFE9] text-[#09090B]' : 'text-[#9E988E]'
                }`}
              >
                Product &amp; Location
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('tools')}
                className={`py-2 rounded-full text-xs font-medium transition-colors ${
                  mobileTab === 'tools' ? 'bg-[#F2EFE9] text-[#09090B]' : 'text-[#9E988E]'
                }`}
              >
                Text, Art &amp; Layers
              </button>
            </div>
            {mobileTab === 'product' ? (
              <LeftControls activeProduct={activeProduct} />
            ) : (
              <RightTools
                activeProduct={activeProduct}
                mounted={mounted}
                onAddToCart={handleAddToCart}
                onSaveDesign={handleSaveDesign}
                onShareDesign={handleShareDesign}
                onError={(msg) => pushToast({ kind: 'error', title: 'Upload Error', desc: msg })}
              />
            )}
          </div>
        </div>

        {/* Desktop Right Tools */}
        <div className="hidden lg:block">
          <RightTools
            activeProduct={activeProduct}
            mounted={mounted}
            onAddToCart={handleAddToCart}
            onSaveDesign={handleSaveDesign}
            onShareDesign={handleShareDesign}
            onError={(msg) => pushToast({ kind: 'error', title: 'Upload Error', desc: msg })}
          />
        </div>
      </div>

      <AnglePreviewModal
        open={anglePreviewOpen}
        productName={activeProduct.name}
        stageTone={stageToneForColor(baseColor)}
        slides={angleSlides}
        initialLocation={location}
        onClose={() => setAnglePreviewOpen(false)}
        onSelectLocation={(loc) => setLocation(loc)}
      />
    </div>
  )
}
