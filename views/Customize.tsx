'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { useSearchParams, Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Type,
  ImagePlus,
  Trash2,
  Save,
  ShoppingBag,
  RotateCcw,
  Layers,
  ChevronRight,
  Palette,
  Move,
  Grid,
  Sparkles,
} from 'lucide-react'
import { PRODUCTS, PRODUCT_BY_SLUG } from '../data/products'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useAuth } from '../store/auth'
import { useUI } from '../store/ui'
import { useAddToCart } from '../hooks/useAddToCart'
import { Garment } from '../components/Garment'
import { formatMoney } from '../lib/format'
import type { Product, DesignElement, PrintLocation } from '../types'

const FONTS = ['Space Grotesk', 'Inter', 'Georgia', 'Impact', 'Courier New', 'Brush Script MT']
const TEXT_COLORS = ['#F2EFE9', '#09090B', '#C6A87C', '#E03E36', '#9E988E', '#3F5E42', '#1C2541', '#F2A7C4']
const QUICK_MARKS = [
  { label: '禅 Seal', text: '禅', font: 'Georgia', color: '#E03E36' },
  { label: 'TAIOMEI', text: 'TAIOMEI', font: 'Space Grotesk', color: '#F2EFE9' },
  { label: 'FW26', text: 'FW26', font: 'Courier New', color: '#C6A87C' },
]
const LOCATION_LABELS: Record<PrintLocation, string> = {
  front: 'front',
  back: 'back',
  left_chest: 'left_chest',
  right_chest: 'right_chest',
  sleeve: 'sleeve',
  cap_front: 'cap_front',
  bag: 'bag',
}

let uid = 0
const nextId = () => `el-${++uid}-${Math.floor(performance.now())}`

export default function Customize() {
  const { t } = useI18n()
  const [params] = useSearchParams()
  const addToCart = useAddToCart()
  const { user, saveDesign } = useAuth()
  const { pushToast, setStep } = useUI()

  const customizables = useMemo(() => PRODUCTS.filter((p) => p.customizable), [])
  const initial = params.get('product') ? PRODUCT_BY_SLUG[params.get('product')!] : undefined
  const [product, setProduct] = useState<Product | undefined>(initial ?? customizables[0])
  const [colorIdx, setColorIdx] = useState(0)
  const [location, setLocation] = useState<PrintLocation>('front')
  const [elements, setElements] = useState<DesignElement[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [text, setText] = useState('TAIOMEI')
  const [font, setFont] = useState(FONTS[0])
  const [textColor, setTextColor] = useState('#F2EFE9')
  const [showGrid, setShowGrid] = useState(true)
  const [mounted, setMounted] = useState(false)

  const canvasRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMounted(true)
    setStep('customize')
  }, [setStep])

  useEffect(() => {
    if (product?.printLocations?.length && !product.printLocations.includes(location)) {
      setLocation(product.printLocations[0])
    }
  }, [product, location])

  useHead({ title: `${t('customize.title')} — TaioMei`, description: t('customize.sub'), path: '/customize' })

  if (!product) return null
  const color = product.colors[colorIdx]
  const locations = product.printLocations ?? ['front']
  const visibleEls = elements.filter((e) => e.location === location)

  const addText = (override?: { text: string; font: string; color: string }) => {
    const el: DesignElement = {
      id: nextId(),
      type: 'text',
      location,
      x: 0.5,
      y: 0.5,
      scale: 1,
      rotation: 0,
      text: override?.text ?? (text || 'TEXT'),
      font: override?.font ?? font,
      color: override?.color ?? textColor,
    }
    setElements((els) => [...els, el])
    setSelected(el.id)
  }

  const onUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const el: DesignElement = {
        id: nextId(),
        type: 'image',
        location,
        x: 0.5,
        y: 0.5,
        scale: 1,
        rotation: 0,
        src: reader.result as string,
      }
      setElements((els) => [...els, el])
      setSelected(el.id)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const update = (id: string, patch: Partial<DesignElement>) =>
    setElements((els) => els.map((e) => (e.id === id ? { ...e, ...patch } : e)))
  const removeEl = (id: string) => {
    setElements((els) => els.filter((e) => e.id !== id))
    if (selected === id) setSelected(null)
  }

  const startDrag = (e: React.PointerEvent, id: string) => {
    e.stopPropagation()
    setSelected(id)
    const zone = canvasRef.current?.querySelector('[data-zone]') as HTMLElement | null
    if (!zone) return
    const move = (ev: PointerEvent) => {
      const r = zone.getBoundingClientRect()
      update(id, {
        x: Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)),
        y: Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)),
      })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const sel = elements.find((e) => e.id === selected)
  const customizationCount = elements.length
  const extraCost = customizationCount * 15

  const handleAddToCart = () => {
    const r = canvasRef.current?.getBoundingClientRect()
    addToCart(product, {
      colorIdx,
      customization: elements,
      customizationLabel: `${customizationCount} print${customizationCount !== 1 ? 's' : ''} · ${
        locations.length > 1 ? 'multi-location' : location
      }`,
      origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined,
    })
  }

  const handleSave = () => {
    if (!user) {
      pushToast({ kind: 'info', title: 'Sign in to save designs', desc: 'Your design is ready to add to cart.' })
      return
    }
    saveDesign({
      id: nextId(),
      productId: product.id,
      name: `${product.name} — Custom`,
      elements,
      colorName: color.name,
      createdAt: new Date().toISOString(),
    })
    pushToast({ kind: 'success', title: t('customize.savedToast') })
  }

  const money = (amount: number) => (mounted ? formatMoney(amount) : `$${Math.round(amount * 0.226)}`)

  return (
    <div className="container-max section-pad">
      {/* Breadcrumb */}
      <nav className="text-xs font-mono uppercase tracking-[0.14em] text-[#9E988E] mb-5 flex items-center gap-2">
        <Link to="/" className="hover:text-[#F2EFE9] transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight size={12} className="opacity-50" />
        <span className="text-[#F2EFE9]">{t('nav.customize')}</span>
      </nav>

      {/* Studio Header */}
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

        <button
          type="button"
          onClick={() => setShowGrid((g) => !g)}
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-mono uppercase tracking-wider border transition-colors ${
            showGrid
              ? 'bg-white/[0.06] border-white/25 text-[#F2EFE9]'
              : 'bg-[#0E0E12] border-white/12 text-[#9E988E] hover:text-[#F2EFE9]'
          }`}
        >
          <Grid size={13} className={showGrid ? 'text-[#E03E36]' : ''} />
          Drafting Grid
        </button>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr_310px] gap-6 items-start">
        {/* LEFT: Garment, Base Color & Placement */}
        <div className="space-y-4 order-2 lg:order-1">
          <Panel title={t('customize.pickProduct')} icon={ShoppingBag}>
            <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto no-scrollbar pr-0.5">
              {customizables.map((p) => {
                const active = product.id === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProduct(p)
                      setColorIdx(0)
                      setElements([])
                      setSelected(null)
                    }}
                    className={`rounded-xl border p-2 transition-[border-color,background-color,transform] duration-150 active:scale-[0.96] ${
                      active
                        ? 'border-[#E03E36] bg-[#E03E36]/10'
                        : 'border-white/10 bg-[#141418] hover:border-white/25'
                    }`}
                    title={p.name}
                  >
                    <Garment
                      kind={p.kind}
                      color={p.colors[0].hex}
                      accent={p.styles[0].accent}
                      className="w-full"
                      showDetail={false}
                    />
                  </button>
                )
              })}
            </div>
            <Link
              to={`/product/${product.slug}`}
              className="mt-3 text-xs font-mono text-[#C7C1B8] hover:text-[#E03E36] inline-flex items-center gap-1 transition-colors"
            >
              {product.name} <ChevronRight size={12} />
            </Link>
          </Panel>

          <Panel title={t('customize.baseColor')} icon={Palette}>
            <div className="flex flex-wrap gap-2.5 p-1">
              {product.colors.map((c, i) => {
                const active = colorIdx === i
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColorIdx(i)}
                    title={c.name}
                    aria-label={c.name}
                    className={`h-7 w-7 rounded-full border transition-transform duration-150 active:scale-[0.92] ${
                      active
                        ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ background: c.hex2 ? `linear-gradient(135deg, ${c.hex}, ${c.hex2})` : c.hex }}
                  />
                )
              })}
            </div>
            <div className="mt-2 text-[11px] font-mono text-[#9E988E]">{color.name}</div>
          </Panel>

          <Panel title={t('customize.location')} icon={Move}>
            <div className="flex flex-wrap gap-1.5">
              {locations.map((loc) => {
                const active = location === loc
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors duration-150 ${
                      active
                        ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                        : 'bg-[#141418] border-white/12 text-[#C7C1B8] hover:border-white/30 hover:text-[#F2EFE9]'
                    }`}
                  >
                    {t(`customize.${LOCATION_LABELS[loc]}`)}
                  </button>
                )
              })}
            </div>
          </Panel>
        </div>

        {/* CENTER: Architectural Drafting Canvas */}
        <div className="order-1 lg:order-2">
          <div
            ref={canvasRef}
            onPointerDown={() => setSelected(null)}
            className="relative aspect-square rounded-2xl bg-[#09090B] border border-white/12 overflow-hidden grid place-items-center p-8"
          >
            {showGrid && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />
            )}

            {/* Top-left canvas telemetry */}
            <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-[#9E988E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
                {product.name}
              </span>
              <span>{t(`customize.${LOCATION_LABELS[location]}`)}</span>
            </div>

            <div className="relative w-full max-w-md z-10">
              <Garment
                kind={product.kind}
                color={color.hex}
                color2={color.hex2}
                accent={product.styles[0].accent}
                className="w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.85)]"
              />

              {/* Print zone overlay */}
              <div data-zone className="absolute" style={printZoneStyle(location)}>
                <div className="absolute inset-0 rounded-lg border border-dashed border-white/25 pointer-events-none" />
                {visibleEls.map((el) => (
                  <div
                    key={el.id}
                    onPointerDown={(e) => startDrag(e, el.id)}
                    className={`absolute cursor-move select-none ${
                      selected === el.id ? 'ring-1 ring-[#E03E36] ring-offset-2 ring-offset-transparent rounded' : ''
                    }`}
                    style={{
                      left: `${el.x * 100}%`,
                      top: `${el.y * 100}%`,
                      transform: `translate(-50%,-50%) scale(${el.scale}) rotate(${el.rotation}deg)`,
                    }}
                  >
                    {el.type === 'text' ? (
                      <span
                        style={{
                          fontFamily: el.font,
                          color: el.color,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          fontSize: '18px',
                        }}
                      >
                        {el.text}
                      </span>
                    ) : (
                      <img src={el.src} alt="art" draggable={false} style={{ width: 64, height: 64, objectFit: 'contain' }} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#9E988E] flex items-center gap-1.5 whitespace-nowrap">
              <Move size={11} className="text-[#E03E36]" /> Drag inside frame to position
            </div>
          </div>

          {/* Selected element controls */}
          <AnimatePresence>
            {sel && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl bg-[#0D0D10] border border-white/12 p-4 mt-3"
              >
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
                  <span className="text-xs font-mono uppercase tracking-[0.14em] text-[#F2EFE9] flex items-center gap-2">
                    {sel.type === 'text' ? <Type size={13} className="text-[#E03E36]" /> : <ImagePlus size={13} className="text-[#E03E36]" />}
                    {sel.type === 'text' ? sel.text : 'Artwork'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeEl(sel.id)}
                    className="text-[#9E988E] hover:text-[#E03E36] transition-colors"
                    aria-label="Remove layer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <Slider label={t('customize.scale')} min={0.4} max={2.5} step={0.05} value={sel.scale} onChange={(v) => update(sel.id, { scale: v })} />
                <Slider label={t('customize.rotate')} min={-180} max={180} step={1} value={sel.rotation} onChange={(v) => update(sel.id, { rotation: v })} />
                {sel.type === 'text' && (
                  <div className="mt-2 flex flex-wrap gap-2 p-1">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => update(sel.id, { color: c })}
                        className={`h-6 w-6 rounded-full border transition-transform ${
                          sel.color === c
                            ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                            : 'border-white/20 hover:scale-105'
                        }`}
                        style={{ background: c }}
                        aria-label={`Set color ${c}`}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT: Monogram Presets, Tools, Layers & Checkout */}
        <div className="space-y-4 order-3">
          {/* Quick Maison Marks */}
          <Panel title="Quick Monograms" icon={Sparkles}>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_MARKS.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => addText({ text: m.text, font: m.font, color: m.color })}
                  className="rounded-xl bg-[#141418] border border-white/10 hover:border-white/30 py-2 px-2 text-center transition-colors"
                >
                  <div className="text-sm font-semibold" style={{ fontFamily: m.font, color: m.color }}>
                    {m.text}
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-wider text-[#9E988E] mt-0.5">
                    + Add
                  </div>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title={t('customize.addText')} icon={Type}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('customize.yourText')}
              className="input !py-2.5 text-sm !bg-[#141418] !border-white/12"
            />
            <div className="mt-2.5">
              <select
                value={font}
                onChange={(e) => setFont(e.target.value)}
                className="input !py-2 text-xs cursor-pointer !bg-[#141418] !border-white/12 w-full"
              >
                {FONTS.map((f) => (
                  <option key={f} value={f} className="bg-[#0B0B0E] text-[#F2EFE9]" style={{ fontFamily: f }}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap mt-2.5 p-1">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTextColor(c)}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    textColor === c
                      ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ background: c }}
                  aria-label={`Text color ${c}`}
                />
              ))}
            </div>
            <button type="button" onClick={() => addText()} className="btn-primary btn-sm w-full mt-3">
              <Type size={14} /> {t('customize.addText')}
            </button>
          </Panel>

          <Panel title={t('customize.uploadImage')} icon={ImagePlus}>
            <input ref={fileRef} type="file" accept="image/*" onChange={onUpload} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-ghost btn-sm w-full border-dashed !border-white/20 hover:!border-white/40"
            >
              <ImagePlus size={15} /> {t('customize.uploadImage')}
            </button>
            <p className="text-[11px] text-[#9E988E] mt-2">PNG, JPG or SVG. Processed locally on your device.</p>
          </Panel>

          <Panel title={t('customize.layers')} icon={Layers}>
            {elements.length === 0 ? (
              <p className="text-xs text-[#9E988E]">{t('customize.noLayers')}</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
                {elements.map((el) => (
                  <div
                    key={el.id}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors ${
                      selected === el.id ? 'bg-[#E03E36]/15 text-[#F2EFE9] border border-[#E03E36]/30' : 'text-[#C7C1B8] hover:bg-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(el.id)
                        setLocation(el.location)
                      }}
                      className="flex items-center gap-2 flex-1 min-w-0 text-left"
                    >
                      {el.type === 'text' ? <Type size={13} /> : <ImagePlus size={13} />}
                      <span className="truncate flex-1">{el.type === 'text' ? el.text : 'Artwork'}</span>
                      <span className="text-[10px] font-mono text-[#9E988E]">{t(`customize.${LOCATION_LABELS[el.location]}`)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEl(el.id)}
                      className="text-[#9E988E] hover:text-[#E03E36] transition-colors shrink-0"
                      aria-label="Remove layer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <div className="rounded-2xl bg-[#0D0D10] border border-white/12 p-4">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-[#9E988E]">{product.name}</span>
              <span className="text-[#F2EFE9] tabular-nums">{money(product.price)}</span>
            </div>
            {customizationCount > 0 && (
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="text-[#9E988E]">Bespoke Print ×{customizationCount}</span>
                <span className="text-[#F2EFE9] tabular-nums">{money(extraCost)}</span>
              </div>
            )}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
              <span className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">{t('cart.total')}</span>
              <span className="font-display text-xl font-semibold text-[#F2EFE9] tabular-nums">
                {money(product.price + extraCost)}
              </span>
            </div>
            <button type="button" onClick={handleAddToCart} className="btn-primary w-full mt-3.5">
              <ShoppingBag size={16} /> {t('customize.addToCartCustom')}
            </button>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={handleSave} className="btn-ghost btn-sm flex-1">
                <Save size={14} /> {t('customize.saveDesign')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setElements([])
                  setSelected(null)
                }}
                className="btn-ghost btn-sm px-3"
                title={t('customize.reset')}
                aria-label={t('customize.reset')}
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function printZoneStyle(loc: PrintLocation): React.CSSProperties {
  const zones: Record<PrintLocation, React.CSSProperties> = {
    front: { left: '34%', top: '32%', width: '32%', height: '34%' },
    back: { left: '34%', top: '30%', width: '32%', height: '36%' },
    left_chest: { left: '30%', top: '30%', width: '16%', height: '14%' },
    right_chest: { left: '54%', top: '30%', width: '16%', height: '14%' },
    sleeve: { left: '16%', top: '34%', width: '14%', height: '18%' },
    cap_front: { left: '34%', top: '40%', width: '32%', height: '20%' },
    bag: { left: '32%', top: '38%', width: '36%', height: '30%' },
  }
  return { ...zones[loc], position: 'absolute' }
}

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof Type; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
      <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
        <Icon size={14} className="text-[#E03E36]" /> {title}
      </div>
      {children}
    </div>
  )
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="mb-2.5">
      <div className="flex justify-between text-[11px] font-mono text-[#9E988E] mb-1">
        <span>{label}</span>
        <span className="tabular-nums text-[#F2EFE9]">{value.toFixed(step < 1 ? 2 : 0)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#E03E36]"
      />
    </div>
  )
}
