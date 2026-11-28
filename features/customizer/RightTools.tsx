'use client'

import { useRef, useState } from 'react'
import {
  Type,
  ImagePlus,
  Layers,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Trash2,
  ShoppingBag,
  Save,
  RotateCcw,
  Lock,
  Unlock,
  Bold,
  Italic,
  Sparkles,
  FileText,
  Clock,
  AlertTriangle,
  Gift,
  Share2,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react'
import {
  CRAFT_METHODS,
  CUSTOMIZER_FONTS,
  FABRIC_META,
  LOCATION_META,
  TEXT_SWATCHES,
} from './config'
import { useCustomizerStore } from './useCustomizerStore'
import { formatMoney } from '../../lib/format'
import type { CraftMethod, CustomizableProduct, CustomLayer, CustomizerLocation } from './types'

const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/svg+xml'])
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10MB

interface RightToolsProps {
  activeProduct: CustomizableProduct
  mounted: boolean
  onAddToCart: () => void
  onSaveDesign: () => void
  onShareDesign: () => void
  onError: (msg: string) => void
}

export function RightTools({
  activeProduct,
  mounted,
  onAddToCart,
  onSaveDesign,
  onShareDesign,
  onError,
}: RightToolsProps) {
  const {
    location,
    layers,
    selectedId,
    selectedFabric,
    craftMethod,
    tailorNote,
    giftWrap,
    giftMessage,
    setCraftMethod,
    setTailorNote,
    setGiftWrap,
    setGiftMessage,
    setLocation,
    setSelectedId,
    addLayer,
    updateLayer,
    toggleVisibility,
    toggleLock,
    moveLayer,
    removeLayer,
    resetLayers,
  } = useCustomizerStore()

  const [textInput, setTextInput] = useState('TAIOMEI')
  const [font, setFont] = useState(CUSTOMIZER_FONTS[0])
  const [fontSize, setFontSize] = useState(26)
  const [fontWeight, setFontWeight] = useState<'normal' | 'bold'>('bold')
  const [fontStyle, setFontStyle] = useState<'normal' | 'italic'>('normal')
  const [textColor, setTextColor] = useState(TEXT_SWATCHES[0])
  const [lowResWarn, setLowResWarn] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const area = activeProduct.printAreas[location] ?? { x: 168, y: 155, width: 164, height: 220 }
  const selectedLayer = layers.find((l) => l.id === selectedId)
  const locationLayers = layers.filter((l) => l.location === location)

  // Live price: basePrice + fabricFee + craftFee + printZones
  const usedLocations = Array.from(
    new Set(layers.filter((l) => l.visible).map((l) => l.location))
  ) as CustomizerLocation[]
  const printCharge = usedLocations.reduce((sum, loc) => sum + (activeProduct.printFees[loc] ?? 15), 0)
  const fabricFee = FABRIC_META[selectedFabric]?.fee ?? 0
  const craftFee = usedLocations.length > 0 ? CRAFT_METHODS[craftMethod].fee : 0
  const giftFee = giftWrap ? 15 : 0
  const totalPrice = activeProduct.basePrice + fabricFee + craftFee + printCharge + giftFee

  // Approximate physical print size in inches (assuming ~11" chest print width)
  const pxPerInch = area.width / 11
  const selectedPhysicalSize = selectedLayer
    ? (() => {
        const wPx =
          selectedLayer.type === 'image'
            ? (selectedLayer.width ?? 120) * selectedLayer.scaleX
            : ((selectedLayer.text?.length ?? 5) * (selectedLayer.fontSize ?? 24) * 0.62) *
              selectedLayer.scaleX
        const hPx =
          selectedLayer.type === 'image'
            ? (selectedLayer.height ?? 120) * selectedLayer.scaleY
            : (selectedLayer.fontSize ?? 24) * 1.15 * selectedLayer.scaleY
        return `${(wPx / pxPerInch).toFixed(1)}" × ${(hPx / pxPerInch).toFixed(1)}"`
      })()
    : null

  const money = (v: number) => (mounted ? formatMoney(v) : `$${Math.round(v * 0.226)}`)

  const handleAddText = () => {
    const clean = textInput.trim() || 'TAIOMEI'
    const newLayer: CustomLayer = {
      id: `lyr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      location,
      visible: true,
      x: area.x + 16,
      y: area.y + area.height / 2 - 14,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      text: clean,
      fontFamily: font,
      fontSize,
      fontWeight,
      fontStyle,
      fill: textColor,
    }
    addLayer(newLayer)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!ALLOWED_MIME.has(file.type)) {
      onError('Only PNG, JPG, or SVG files are supported.')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      onError('Artwork file must be 10MB or smaller.')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setLowResWarn(null)
    const probe = new window.Image()
    probe.onload = () => {
      if (file.type !== 'image/svg+xml' && (probe.naturalWidth < 300 || probe.naturalHeight < 300)) {
        setLowResWarn(
          `${file.name} (${probe.naturalWidth}×${probe.naturalHeight}px) is low-res — may print soft.`
        )
      }
    }
    probe.src = objectUrl

    const newLayer: CustomLayer = {
      id: `lyr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'image',
      location,
      visible: true,
      x: area.x + area.width / 2,
      y: area.y + area.height / 2,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      src: objectUrl,
      fileName: file.name,
    }
    addLayer(newLayer)
  }

  const handleAddMonogram = () => {
    const newLayer: CustomLayer = {
      id: `lyr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      location,
      visible: true,
      x: area.x + area.width / 2 - 28,
      y: area.y + area.height / 2 - 14,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      text: 'T.M',
      fontFamily: 'Cinzel',
      fontSize: 24,
      fontWeight: 'bold',
      fontStyle: 'normal',
      fill: '#C6A87C',
    }
    addLayer(newLayer)
  }

  return (
    <div className="space-y-4">
      {/* Craft & Finish */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
          <Sparkles size={14} className="text-[#E03E36]" />
          Craft &amp; Finish
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(CRAFT_METHODS) as CraftMethod[]).map((m) => {
            const active = craftMethod === m
            const info = CRAFT_METHODS[m]
            return (
              <button
                key={m}
                type="button"
                onClick={() => setCraftMethod(m)}
                title={info.desc}
                aria-pressed={active}
                className={`rounded-xl border p-2 text-center transition-colors ${
                  active
                    ? 'bg-[#E03E36]/15 border-[#E03E36] text-[#F2EFE9]'
                    : 'bg-[#141418] border-white/10 text-[#C7C1B8] hover:border-white/25'
                }`}
              >
                <div className="text-[11px] font-medium truncate">{info.label}</div>
                <div className="text-[9px] font-mono text-[#9E988E] mt-0.5">
                  {info.fee > 0 ? `+${money(info.fee)}` : 'Included'}
                </div>
              </button>
            )
          })}
        </div>
      </div>
      {/* Add Text */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
          <Type size={14} className="text-[#E03E36]" />
          Add Text
        </div>
        <input
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Enter custom text"
          aria-label="Custom text"
          className="input !py-2 text-sm !bg-[#141418] !border-white/12 w-full"
        />
        <select
          value={font}
          onChange={(e) => setFont(e.target.value)}
          aria-label="Font family"
          className="input !py-2 text-xs cursor-pointer !bg-[#141418] !border-white/12 w-full mt-2"
        >
          {CUSTOMIZER_FONTS.map((f) => (
            <option key={f} value={f} className="bg-[#0B0B0E] text-[#F2EFE9]" style={{ fontFamily: f }}>
              {f}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center gap-1.5 flex-1">
            <span className="text-[10px] font-mono text-[#9E988E]">Size</span>
            <input
              type="range"
              min={12}
              max={64}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              aria-label="New text size"
              className="w-full accent-[#E03E36]"
            />
            <span className="text-[10px] font-mono text-[#C7C1B8] w-6 text-right tabular-nums">
              {fontSize}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFontWeight((w) => (w === 'bold' ? 'normal' : 'bold'))}
            aria-label="Toggle bold"
            aria-pressed={fontWeight === 'bold'}
            className={`h-7 w-7 rounded-md border grid place-items-center transition-colors ${
              fontWeight === 'bold'
                ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                : 'bg-[#141418] text-[#C7C1B8] border-white/12 hover:border-white/30'
            }`}
          >
            <Bold size={12} />
          </button>
          <button
            type="button"
            onClick={() => setFontStyle((s) => (s === 'italic' ? 'normal' : 'italic'))}
            aria-label="Toggle italic"
            aria-pressed={fontStyle === 'italic'}
            className={`h-7 w-7 rounded-md border grid place-items-center transition-colors ${
              fontStyle === 'italic'
                ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                : 'bg-[#141418] text-[#C7C1B8] border-white/12 hover:border-white/30'
            }`}
          >
            <Italic size={12} />
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap mt-2.5 p-1">
          {TEXT_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setTextColor(c)}
              aria-label={`Text color ${c}`}
              aria-pressed={textColor === c}
              className={`h-6 w-6 rounded-full border transition-transform ${
                textColor === c
                  ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                  : 'border-white/20 hover:scale-105'
              }`}
              style={{ background: c }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" onClick={handleAddText} className="btn-primary btn-sm">
            <Type size={14} /> Add Text
          </button>
          <button type="button" onClick={handleAddMonogram} className="btn-ghost btn-sm">
            <Sparkles size={13} /> Monogram
          </button>
        </div>
      </div>

      {/* Upload Artwork */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
          <ImagePlus size={14} className="text-[#E03E36]" />
          Upload Artwork
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="btn-ghost btn-sm w-full border-dashed !border-white/20 hover:!border-white/40"
        >
          <ImagePlus size={15} /> Upload PNG, JPG, SVG
        </button>
        <p className="text-[11px] text-[#9E988E] mt-2">
          Max 10MB · Your logo stays on your device.
        </p>
        {lowResWarn && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-2 text-[11px] text-amber-300">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>{lowResWarn}</span>
          </div>
        )}
      </div>

      {/* Selected Text Layer Quick Editor */}
      {selectedLayer && selectedLayer.type === 'text' && (
        <div className="rounded-2xl bg-[#0D0D10] border border-[#E03E36]/35 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-[#F2EFE9]">
            <span>Edit Selected Text</span>
            {selectedPhysicalSize && (
              <span className="text-[10px] text-[#C6A87C] tabular-nums">
                ~{selectedPhysicalSize}
              </span>
            )}
          </div>
          <input
            value={selectedLayer.text ?? ''}
            onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value }, false)}
            aria-label="Edit selected layer text"
            className="input !py-1.5 text-xs !bg-[#141418] !border-white/12 w-full"
          />
          <div className="flex items-center gap-2">
            <select
              value={selectedLayer.fontFamily ?? CUSTOMIZER_FONTS[0]}
              onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value }, true)}
              aria-label="Edit layer font"
              className="input !py-1.5 text-xs !bg-[#141418] !border-white/12 flex-1"
            >
              {CUSTOMIZER_FONTS.map((f) => (
                <option key={f} value={f} className="bg-[#0B0B0E] text-[#F2EFE9]">
                  {f}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={12}
              max={72}
              value={selectedLayer.fontSize ?? 24}
              onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) || 24 }, true)}
              aria-label="Edit font size"
              className="input !py-1.5 text-xs !bg-[#141418] !border-white/12 w-16 tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                updateLayer(
                  selectedLayer.id,
                  { fontWeight: selectedLayer.fontWeight === 'normal' ? 'bold' : 'normal' },
                  true
                )
              }
              aria-label="Toggle selected bold"
              aria-pressed={selectedLayer.fontWeight !== 'normal'}
              className={`h-7 w-7 rounded-md border grid place-items-center transition-colors ${
                selectedLayer.fontWeight !== 'normal'
                  ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                  : 'bg-[#141418] text-[#C7C1B8] border-white/12'
              }`}
            >
              <Bold size={12} />
            </button>
            <button
              type="button"
              onClick={() =>
                updateLayer(
                  selectedLayer.id,
                  { fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' },
                  true
                )
              }
              aria-label="Toggle selected italic"
              aria-pressed={selectedLayer.fontStyle === 'italic'}
              className={`h-7 w-7 rounded-md border grid place-items-center transition-colors ${
                selectedLayer.fontStyle === 'italic'
                  ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                  : 'bg-[#141418] text-[#C7C1B8] border-white/12'
              }`}
            >
              <Italic size={12} />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {TEXT_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateLayer(selectedLayer.id, { fill: c }, true)}
                aria-label={`Layer color ${c}`}
                className={`h-5 w-5 rounded-full border ${
                  selectedLayer.fill === c ? 'ring-2 ring-[#F2EFE9] border-transparent' : 'border-white/20'
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}

      {/* 3D Transform Controls for Any Selected Layer */}
      {selectedLayer && (
        <div className="rounded-2xl bg-[#0D0D10] border border-white/12 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-[#F2EFE9]">
            <span>3D Transform</span>
            <button
              type="button"
              onClick={() =>
                updateLayer(
                  selectedLayer.id,
                  {
                    x: area.x + area.width / 2 - 35,
                    y: area.y + area.height / 2 - 14,
                    rotation: 0,
                  },
                  true
                )
              }
              className="text-[10px] text-[#C6A87C] hover:underline"
            >
              Center
            </button>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-[#9E988E]">
            <span className="w-12 font-mono">Scale</span>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.05}
              value={selectedLayer.scaleX}
              onChange={(e) => {
                const v = Number(e.target.value)
                updateLayer(selectedLayer.id, { scaleX: v, scaleY: v }, true)
              }}
              aria-label="Layer scale"
              className="w-full accent-[#E03E36]"
            />
            <span className="w-9 text-right font-mono tabular-nums text-[#F2EFE9]">
              {selectedLayer.scaleX.toFixed(1)}x
            </span>
          </label>
          <label className="flex items-center gap-2 text-[11px] text-[#9E988E]">
            <span className="w-12 font-mono">Rotate</span>
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={Math.round(selectedLayer.rotation)}
              onChange={(e) =>
                updateLayer(selectedLayer.id, { rotation: Number(e.target.value) }, true)
              }
              aria-label="Layer rotation"
              className="w-full accent-[#E03E36]"
            />
            <span className="w-9 text-right font-mono tabular-nums text-[#F2EFE9]">
              {Math.round(selectedLayer.rotation)}°
            </span>
          </label>
        </div>
      )}

      {/* Layers Panel */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <Layers size={14} className="text-[#E03E36]" />
            Layers ({locationLayers.length})
          </span>
          <span className="text-[10px] font-mono uppercase text-[#9E988E]">
            {LOCATION_META[location].short}
          </span>
        </div>

        {layers.length === 0 ? (
          <p className="text-xs text-[#9E988E]">No layers yet. Add text or upload artwork.</p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto no-scrollbar">
            {layers.map((el) => {
              const active = selectedId === el.id
              return (
                <div
                  key={el.id}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs border transition-colors ${
                    active
                      ? 'bg-[#E03E36]/15 border-[#E03E36]/35 text-[#F2EFE9]'
                      : 'bg-[#141418] border-white/[0.06] text-[#C7C1B8] hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setLocation(el.location)
                      setSelectedId(el.id)
                    }}
                    className="flex items-center gap-2 flex-1 min-w-0 text-left"
                  >
                    {el.type === 'text' ? <Type size={12} /> : <ImagePlus size={12} />}
                    <span className="truncate flex-1">{el.type === 'text' ? el.text : el.fileName || 'Artwork'}</span>
                    <span className="text-[9px] font-mono uppercase text-[#9E988E]">
                      {LOCATION_META[el.location].short}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVisibility(el.id)}
                    aria-label={el.visible ? 'Hide layer' : 'Show layer'}
                    className="p-1 text-[#9E988E] hover:text-[#F2EFE9]"
                  >
                    {el.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLock(el.id)}
                    aria-label={el.locked ? 'Unlock layer' : 'Lock layer'}
                    className={`p-1 ${el.locked ? 'text-[#E2C15A]' : 'text-[#9E988E] hover:text-[#F2EFE9]'}`}
                  >
                    {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(el.id, 'up')}
                    aria-label="Move layer up"
                    className="p-0.5 text-[#9E988E] hover:text-[#F2EFE9]"
                  >
                    <ChevronUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(el.id, 'down')}
                    aria-label="Move layer down"
                    className="p-0.5 text-[#9E988E] hover:text-[#F2EFE9]"
                  >
                    <ChevronDown size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLayer(el.id)}
                    aria-label="Delete layer"
                    className="p-1 text-[#9E988E] hover:text-[#E03E36]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Tailor's Note */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4 space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-2 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <FileText size={14} className="text-[#E03E36]" />
            Tailor&apos;s Note
          </div>
          <textarea
            rows={2}
            value={tailorNote}
            onChange={(e) => setTailorNote(e.target.value)}
            placeholder='e.g. Align crest 2" below collar, relaxed cuff...'
            aria-label="Tailor instructions"
            className="input !py-2 text-xs !bg-[#141418] !border-white/12 w-full resize-none"
          />
        </div>

        {/* Luxury Gifting */}
        <div className="pt-2.5 border-t border-white/10">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-2 text-xs text-[#F2EFE9]">
              <Gift size={13} className="text-[#C6A87C]" />
              Signature Gift Box &amp; Card
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-[#9E988E]">+{money(15)}</span>
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="accent-[#E03E36] h-4 w-4 rounded"
              />
            </div>
          </label>
          {giftWrap && (
            <input
              type="text"
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="Handwritten card message..."
              aria-label="Gift card message"
              className="input !py-1.5 text-xs !bg-[#141418] !border-white/12 w-full mt-2"
            />
          )}
        </div>

        {/* Atelier Provenance & Care */}
        <div className="pt-2.5 border-t border-white/10 flex items-start gap-2 text-[11px] text-[#9E988E]">
          <ShieldCheck size={14} className="text-[#C6A87C] shrink-0 mt-0.5" />
          <div>
            <span className="text-[#F2EFE9] font-medium">Atelier Passport</span> · {selectedFabric} (
            {FABRIC_META[selectedFabric]?.gsm ?? 'Standard'}). Gentle cold wash inside out, steam low.
          </div>
        </div>
      </div>

      {/* Price Summary + Actions */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/12 p-4">
        <div className="flex items-center justify-between text-sm mb-1.5">
          <span className="text-[#9E988E]">{activeProduct.name}</span>
          <span className="text-[#F2EFE9] tabular-nums">{money(activeProduct.basePrice)}</span>
        </div>
        {fabricFee > 0 && (
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-[#9E988E]">Fabric ({selectedFabric})</span>
            <span className="text-[#F2EFE9] tabular-nums">{money(fabricFee)}</span>
          </div>
        )}
        {craftFee > 0 && (
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-[#9E988E]">{CRAFT_METHODS[craftMethod].label}</span>
            <span className="text-[#F2EFE9] tabular-nums">{money(craftFee)}</span>
          </div>
        )}
        {usedLocations.length > 0 && (
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-[#9E988E]">
              Print Charge ({usedLocations.map((l) => LOCATION_META[l].short).join(', ')})
            </span>
            <span className="text-[#F2EFE9] tabular-nums">{money(printCharge)}</span>
          </div>
        )}
        {giftWrap && (
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-[#9E988E]">Signature Gift Box</span>
            <span className="text-[#F2EFE9] tabular-nums">{money(giftFee)}</span>
          </div>
        )}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
          <span className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">Total</span>
          <span className="font-display text-xl font-semibold text-[#F2EFE9] tabular-nums">
            {money(totalPrice)}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#9E988E]">
          <Clock size={12} className="text-[#C6A87C]" />
          <span>Hand-finished in 5–7 business days</span>
        </div>

        <button type="button" onClick={onAddToCart} className="btn-primary w-full mt-3.5">
          <ShoppingBag size={16} /> Add Customized to Cart
        </button>

        <div className="flex gap-2 mt-2">
          <button type="button" onClick={onSaveDesign} className="btn-ghost btn-sm flex-1">
            <Save size={14} /> Save
          </button>
          <button type="button" onClick={onShareDesign} className="btn-ghost btn-sm flex-1">
            <Share2 size={14} /> Share Link
          </button>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={layers.length === 0}
              aria-label="Reset layers"
              title="Reset all layers"
              className="btn-ghost btn-sm px-3 disabled:opacity-30"
            >
              <RotateCcw size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetLayers()
                setConfirmReset(false)
              }}
              onMouseLeave={() => setConfirmReset(false)}
              className="rounded-full bg-[#E03E36] text-white px-3 py-1.5 text-xs font-medium"
            >
              Confirm Reset
            </button>
          )}
        </div>
        {layers.length > 0 && (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Hi TaioMei Atelier, I'd like a tailor review for my custom ${activeProduct.name} (${selectedFabric}, ${CRAFT_METHODS[craftMethod].label}).`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#9E988E] hover:text-[#F2EFE9] py-1 transition-colors"
          >
            <MessageCircle size={12} className="text-[#C6A87C]" />
            Consult an Atelier Tailor
          </a>
        )}
      </div>
    </div>
  )
}
