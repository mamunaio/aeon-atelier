'use client'

import { useMemo, useState } from 'react'
import { ShoppingBag, Palette, Move, Search, Ruler, Scissors } from 'lucide-react'
import { Garment } from '../../components/Garment'
import { formatMoney } from '../../lib/format'
import { useCurrency } from '../../store/currency'
import { customizableProducts, FABRIC_META, LOCATION_META } from './config'
import { useCustomizerStore } from './useCustomizerStore'
import type { CustomizableProduct, CustomizerLocation } from './types'

function ProductThumb({ product }: { product: CustomizableProduct }) {
  const [failed, setFailed] = useState(false)
  if (failed || !product.thumbnail) {
    return (
      <div className="h-full w-full grid place-items-center p-2 bg-[#1B1B21]">
        <Garment
          kind={product.kind}
          color={product.colors[0]?.hex ?? '#27272f'}
          accent="#E03E36"
          className="w-full h-full"
          showDetail={false}
        />
      </div>
    )
  }
  return (
    <img
      src={product.thumbnail}
      alt={product.name}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-center"
    />
  )
}

export function LeftControls({ activeProduct }: { activeProduct: CustomizableProduct }) {
  const {
    productId,
    baseColor,
    trimColor,
    selectedSize,
    selectedStyleId,
    selectedFabric,
    useCustomMeasurements,
    measurements,
    location,
    setProduct,
    setBaseColor,
    setTrimColor,
    setSize,
    setStyleId,
    setFabric,
    setUseCustomMeasurements,
    setMeasurement,
    setLocation,
  } = useCustomizerStore()
  const currencyCode = useCurrency((s) => s.code)
  const [query, setQuery] = useState('')
  const locations = Object.keys(activeProduct.mockups) as CustomizerLocation[]

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customizableProducts
    return customizableProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.kind.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    )
  }, [query])

  return (
    <div className="space-y-4">
      {/* Choose a product */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <ShoppingBag size={14} className="text-[#E03E36]" />
            Choose a product
          </span>
          <span className="text-[10px] font-mono text-[#9E988E]">
            {filteredProducts.length}
          </span>
        </div>

        <div className="relative mb-3">
          <Search
            size={13}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9E988E]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search customizable products"
            className="input !py-1.5 !pl-8 text-xs !bg-[#141418] !border-white/12 w-full"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {filteredProducts.map((p) => {
            const active = productId === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setProduct(p.id)}
                title={p.name}
                aria-label={`Select ${p.name}`}
                aria-pressed={active}
                className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-[border-color,background-color,transform] duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E03E36] active:scale-[0.98] ${
                  active
                    ? 'border-[#E03E36] bg-[#E03E36]/10'
                    : 'border-white/10 bg-[#141418] hover:border-white/25'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#1B1B21]">
                  <ProductThumb product={p} />
                </div>
                <div className="p-2 w-full">
                  <div className="text-[11px] font-medium text-[#F2EFE9] truncate">
                    {p.name}
                  </div>
                  <div className="text-[10px] font-mono text-[#9E988E] mt-0.5 tabular-nums">
                    {formatMoney(p.basePrice, currencyCode)}
                  </div>
                </div>
              </button>
            )
          })}
          {filteredProducts.length === 0 && (
            <p className="col-span-2 py-6 text-center text-xs text-[#9E988E]">
              No matching products found.
            </p>
          )}
        </div>
      </div>

      {/* Base Color */}
      {activeProduct.colors.length > 0 && (
        <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <Palette size={14} className="text-[#E03E36]" />
            Base Color
          </div>
          <div className="flex flex-wrap gap-2.5 p-1">
            {activeProduct.colors.map((c) => {
              const active = baseColor === c.hex
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setBaseColor(c.hex)}
                  title={c.name}
                  aria-label={`Base color ${c.name}`}
                  aria-pressed={active}
                  className={`h-7 w-7 rounded-full border transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E03E36] active:scale-[0.92] ${
                    active
                      ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ background: c.hex }}
                />
              )
            })}
          </div>
          <div className="mt-2 text-[11px] font-mono text-[#9E988E]">
            {activeProduct.colors.find((c) => c.hex === baseColor)?.name ?? 'Custom'}
          </div>

          {/* Collar / Trim Accent */}
          <div className="mt-3 pt-3 border-t border-white/10">
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9E988E] mb-2">
              Collar / Trim Accent
            </div>
            <div className="flex flex-wrap gap-2">
              {[...activeProduct.colors.slice(0, 5), { name: 'Crimson', hex: '#E03E36' }, { name: 'Gold', hex: '#C6A87C' }].map((c) => {
                const active = trimColor === c.hex
                return (
                  <button
                    key={`trim-${c.name}`}
                    type="button"
                    onClick={() => setTrimColor(c.hex)}
                    title={`Trim: ${c.name}`}
                    aria-label={`Trim color ${c.name}`}
                    aria-pressed={active}
                    className={`h-5 w-5 rounded-full border transition-transform ${
                      active
                        ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ background: c.hex }}
                  />
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Size, Fit & Made-to-Measure */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <Ruler size={14} className="text-[#E03E36]" />
            Size &amp; Fit
          </span>
          <button
            type="button"
            onClick={() => setUseCustomMeasurements(!useCustomMeasurements)}
            aria-pressed={useCustomMeasurements}
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono border transition-colors ${
              useCustomMeasurements
                ? 'bg-[#E03E36] text-white border-[#E03E36]'
                : 'bg-[#141418] text-[#9E988E] border-white/12 hover:text-[#F2EFE9]'
            }`}
          >
            {useCustomMeasurements ? 'Made-to-Measure ✓' : 'Custom Fit'}
          </button>
        </div>

        {!useCustomMeasurements ? (
          <div className="flex flex-wrap gap-1.5">
            {activeProduct.sizes.map((sz) => {
              const active = selectedSize === sz
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSize(sz)}
                  aria-pressed={active}
                  className={`min-w-[38px] px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    active
                      ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9] font-semibold'
                      : 'bg-[#141418] border-white/12 text-[#C7C1B8] hover:border-white/30'
                  }`}
                >
                  {sz}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="space-y-2 rounded-xl bg-[#141418] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#9E988E]">
              <span>Tailored Measurements</span>
              <div className="inline-flex rounded-full border border-white/15 overflow-hidden">
                {(['in', 'cm'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setMeasurement('unit', u)}
                    className={`px-2 py-0.5 uppercase ${
                      measurements.unit === u
                        ? 'bg-[#F2EFE9] text-[#09090B] font-semibold'
                        : 'text-[#9E988E]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['chest', 'shoulder', 'length', 'sleeve'] as const).map((field) => (
                <label key={field} className="block">
                  <span className="text-[10px] font-mono uppercase text-[#9E988E]">{field}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={measurements[field]}
                    onChange={(e) => setMeasurement(field, e.target.value)}
                    placeholder={measurements.unit === 'in' ? 'e.g. 40' : 'e.g. 102'}
                    className="input !py-1 !px-2 text-xs !bg-[#0D0D10] !border-white/12 mt-0.5 w-full tabular-nums"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Fit / Cut presets */}
        {activeProduct.styles.length > 0 && (
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9E988E] mb-1.5">
              Silhouette Cut
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeProduct.styles.map((st) => {
                const active = selectedStyleId === st.id
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStyleId(st.id)}
                    title={st.tagline}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                      active
                        ? 'bg-white/15 text-[#F2EFE9] border-white/40'
                        : 'bg-[#141418] text-[#9E988E] border-white/10 hover:text-[#F2EFE9]'
                    }`}
                  >
                    {st.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Fabric & GSM */}
      {activeProduct.fabrics.length > 0 && (
        <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
            <Scissors size={14} className="text-[#E03E36]" />
            Fabric &amp; Weight
          </div>
          <div className="space-y-1.5">
            {activeProduct.fabrics.map((fab) => {
              const active = selectedFabric === fab
              const meta = FABRIC_META[fab] ?? { gsm: 'Standard', fee: 0 }
              return (
                <button
                  key={fab}
                  type="button"
                  onClick={() => setFabric(fab)}
                  aria-pressed={active}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition-colors ${
                    active
                      ? 'bg-[#E03E36]/12 border-[#E03E36]/60 text-[#F2EFE9]'
                      : 'bg-[#141418] border-white/10 text-[#C7C1B8] hover:border-white/25'
                  }`}
                >
                  <span className="font-medium">{fab}</span>
                  <span className="text-[10px] font-mono text-[#9E988E]">
                    {meta.gsm}
                    {meta.fee > 0 ? ` · +${formatMoney(meta.fee)}` : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Print Location */}
      <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9]">
          <Move size={14} className="text-[#E03E36]" />
          Print Location
        </div>
        <div className="flex flex-wrap gap-1.5">
          {locations.map((loc) => {
            const active = location === loc
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setLocation(loc)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E03E36] ${
                  active
                    ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                    : 'bg-[#141418] border-white/12 text-[#C7C1B8] hover:border-white/30 hover:text-[#F2EFE9]'
                }`}
              >
                {LOCATION_META[loc]?.label ?? loc}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
