'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ImagePlus, Upload, X, Sparkles } from 'lucide-react'
import { CATEGORIES, COLLECTIONS, FABRICS } from '../../data/categories'
import { getProductDemoPhotos } from '../../data/productImages'
import { ObsidianSelect } from '../../components/ui/ObsidianSelect'
import type { Product, StockStatus } from '../../types'

export type AdminProduct = Product & { customImage?: string }

const COLOR_PRESETS = [
  { name: 'Obsidian', hex: '#0e0e12' },
  { name: 'Alabaster', hex: '#f2efe9' },
  { name: 'Crimson', hex: '#e03e36' },
  { name: 'Champagne', hex: '#c6a87c' },
  { name: 'Midnight Navy', hex: '#1c2541' },
  { name: 'Forest Moss', hex: '#3f5e42' },
  { name: 'Slate Grey', hex: '#6b7280' },
]

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const FOOTWEAR_SIZES = ['39', '40', '41', '42', '43', '44', '45']

interface Props {
  open: boolean
  product: AdminProduct | null
  currencySymbol: string
  onClose: () => void
  onSave: (p: AdminProduct, isEdit: boolean) => void
}

export function ProductDrawer({ open, product, currencySymbol, onClose, onSave }: Props) {
  const [name, setName] = useState('')
  const [categoryName, setCategoryName] = useState(CATEGORIES[0].name)
  const [price, setPrice] = useState('')
  const [originalPrice, setOriginalPrice] = useState('')
  const [stock, setStock] = useState<StockStatus>('in_stock')
  const [stockCount, setStockCount] = useState('')
  const [gender, setGender] = useState<'unisex' | 'men' | 'women'>('unisex')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState('')
  const [sizes, setSizes] = useState<string[]>([])
  const [colors, setColors] = useState<Array<{ name: string; hex: string }>>([])
  const [fabrics, setFabrics] = useState<string[]>([])
  const [collections, setCollections] = useState<string[]>([])
  const [customizable, setCustomizable] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (product) {
      const cat = CATEGORIES.find((c) => c.id === product.category)
      setName(product.name)
      setCategoryName(cat?.name ?? CATEGORIES[0].name)
      setPrice(String(product.price))
      setOriginalPrice(product.originalPrice ? String(product.originalPrice) : '')
      setStock(product.stock)
      setStockCount(String(product.stockCount ?? 0))
      setGender(product.gender)
      setDescription(product.description || '')
      setImage(product.customImage || '')
      setSizes(product.sizes)
      setColors(product.colors)
      setFabrics(product.fabrics)
      setCollections(product.collections)
      setCustomizable(Boolean(product.customizable))
      setError(null)
    } else {
      setName('')
      setCategoryName(CATEGORIES[0].name)
      setPrice('')
      setOriginalPrice('')
      setStock('in_stock')
      setStockCount('')
      setGender('unisex')
      setDescription('')
      setImage('')
      setSizes([])
      setColors([])
      setFabrics([])
      setCollections([])
      setCustomizable(false)
      setError(null)
    }
  }, [open, product])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const selectedCat = CATEGORIES.find((c) => c.name === categoryName) ?? CATEGORIES[0]
  const sizeOptions = selectedCat.group === 'footwear' ? FOOTWEAR_SIZES : APPAREL_SIZES
  const previewUrl = image || (product ? getProductDemoPhotos(selectedCat.kind, 0)[0] : '')

  const toggleItem = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val])
  }

  const toggleColor = (c: { name: string; hex: string }) => {
    setColors((prev) =>
      prev.some((x) => x.name === c.name)
        ? prev.filter((x) => x.name !== c.name)
        : [...prev, c]
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedPrice = Number(price)
    if (!name.trim()) {
      setError('Product name is required.')
      return
    }
    if (!price || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price greater than 0.')
      return
    }
    setError(null)

    const id = product?.id ?? `adm-${Date.now()}`
    const slug =
      product?.slug ??
      `${name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`

    const finalColors = colors.length ? colors : [COLOR_PRESETS[0]]
    const finalSizes = sizes.length ? sizes : [sizeOptions[1] ?? sizeOptions[0]]
    const finalFabrics = fabrics.length ? fabrics : [FABRICS[0].name]

    const built: AdminProduct = {
      id,
      slug,
      name: name.trim(),
      brand: 'TaioMei',
      category: selectedCat.id,
      collections,
      gender,
      kind: selectedCat.kind,
      description: description.trim() || 'Precision-cut silhouette crafted by TaioMei Atelier.',
      price: parsedPrice,
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      currency: 'MYR',
      rating: product?.rating ?? 5.0,
      reviewCount: product?.reviewCount ?? 0,
      colors: finalColors,
      sizes: finalSizes,
      fabrics: finalFabrics,
      styles:
        product?.styles ??
        ['Signature', 'Minimal', 'Editorial', 'Archive', 'Atelier'].map((st, i) => ({
          id: `s${i}`,
          name: st,
          tagline: 'Studio cut',
          silhouette: selectedCat.kind,
          accent: '#C6A87C',
          fit: 'classic' as const,
        })),
      stock,
      stockCount: stock === 'out_of_stock' ? 0 : Number(stockCount) || 0,
      customizable,
      tags: collections,
      reviews: product?.reviews ?? [],
      createdAt: product?.createdAt ?? new Date().toISOString(),
      popularity: product?.popularity ?? 80,
      palette: [finalColors[0]?.hex || '#0e0e12', '#C6A87C'],
      customImage: image || undefined,
    }

    onSave(built, Boolean(product))
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md"
          />

          <div className="fixed inset-0 z-[91] flex items-center justify-center p-3 sm:p-6 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto w-full max-w-4xl max-h-[88vh] rounded-3xl border border-white/15 bg-[#09090B] shadow-[0_32px_90px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#0B0B0F] shrink-0">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                    {product ? `Editing · ${product.id}` : 'Atelier Catalog Studio'}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-medium text-[#F2EFE9] mt-0.5">
                    {product ? 'Edit Silhouette' : 'Create New Product'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 w-8 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] transition cursor-pointer"
                  aria-label="Close"
                >
                  <X size={15} />
                </button>
              </div>

              {/* 2-Column Body */}
              <form
                onSubmit={handleSubmit}
                className="flex-1 min-h-0 overflow-hidden grid lg:grid-cols-[290px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-white/10"
              >
                {/* Left: Live Storefront Card Preview + Photo Controls */}
                <div className="p-5 bg-[#0B0B0F]/60 space-y-4 overflow-y-auto overscroll-contain">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8880]">
                    Live Storefront Preview
                  </div>

                  {/* Mini Storefront Card */}
                  <div className="rounded-2xl border border-white/10 bg-[#0D0D10] overflow-hidden">
                    <div className="relative aspect-[4/5] bg-[#16161B]">
                      {previewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-6 text-center border-b border-white/5">
                          <div className="h-11 w-11 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] grid place-items-center text-[#8E8880]">
                            <ImagePlus size={18} />
                          </div>
                          <p className="text-xs font-medium text-[#9E988E]">No product photo yet</p>
                          <p className="text-[11px] text-[#6E6860]">Upload or paste an image URL below</p>
                        </div>
                      )}
                      {collections.includes('new') && (
                        <span className="absolute top-2.5 left-2.5 h-8 w-8 rounded-full border border-white/25 bg-[#0B0B0E]/90 grid place-items-center font-mono text-[9px] text-[#F2EFE9]">
                          NEW
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-sm font-medium truncate ${
                            name.trim() ? 'text-[#F2EFE9]' : 'text-[#6E6860]'
                          }`}
                        >
                          {name.trim() || 'Product Name'}
                        </span>
                        {product && (
                          <span className="font-mono text-[11px] text-[#C6A87C]">
                            ★ {product.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`font-medium ${price ? 'text-[#F2EFE9]' : 'text-[#6E6860]'}`}>
                          {price ? `${currencySymbol}${price}` : `${currencySymbol}0.00`}
                        </span>
                        {originalPrice && price && Number(originalPrice) > Number(price) && (
                          <span className="line-through text-[#6E6860]">
                            {currencySymbol}
                            {originalPrice}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 pt-1 min-h-[16px]">
                        {colors.length > 0 ? (
                          colors.slice(0, 5).map((c) => (
                            <span
                              key={c.name}
                              className="h-3 w-3 rounded-full border border-white/25"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))
                        ) : (
                          <span className="text-[10px] text-[#6E6860]">No colors selected</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Upload / URL */}
                  <div className="space-y-2.5">
                    <div className="flex gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-[#C6A87C]/50 transition cursor-pointer">
                        <Upload size={13} className="text-[#C6A87C]" />
                        Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            const reader = new FileReader()
                            reader.onload = () => setImage(String(reader.result || ''))
                            reader.readAsDataURL(f)
                          }}
                        />
                      </label>
                      {image && (
                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="rounded-xl border border-white/10 px-3 py-2 text-xs text-[#9E988E] hover:text-[#E03E36] transition cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <input
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="Or paste image URL..."
                      className="input !py-2 text-xs"
                    />
                  </div>
                </div>

                {/* Right: Structured Studio Form */}
                <div className="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain">
                  {/* 01 Core */}
                  <div className="space-y-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C6A87C]">
                      01 · Core Identity
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="label">Product Name</label>
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Karasu Heavyweight Trench"
                          className="input"
                          required
                        />
                      </div>
                      <div>
                        <label className="label">Category</label>
                        <ObsidianSelect
                          value={categoryName}
                          onChange={setCategoryName}
                          options={CATEGORIES.map((c) => c.name)}
                          searchable
                          searchPlaceholder="Search category..."
                        />
                      </div>
                      <div>
                        <label className="label">Audience</label>
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl border border-white/10 bg-[#121216]">
                          {(['unisex', 'men', 'women'] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setGender(g)}
                              className={`py-2 rounded-xl text-xs capitalize transition cursor-pointer ${
                                gender === g
                                  ? 'bg-[#F2EFE9] text-[#09090B] font-semibold'
                                  : 'text-[#9E988E] hover:text-[#F2EFE9]'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="label">Editorial Description</label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Describe fit, fabric weight, and craftsmanship details..."
                          className="input"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 02 Pricing */}
                  <div className="pt-4 border-t border-white/10 space-y-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C6A87C]">
                      02 · Pricing &amp; Inventory
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="label">Price ({currencySymbol})</label>
                        <input
                          type="number"
                          min={0}
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="0"
                          className="input"
                          required
                        />
                      </div>
                      <div>
                        <label className="label">Compare-at Price</label>
                        <input
                          type="number"
                          min={0}
                          value={originalPrice}
                          onChange={(e) => setOriginalPrice(e.target.value)}
                          placeholder="Optional"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Stock Status</label>
                        <ObsidianSelect
                          value={
                            stock === 'in_stock'
                              ? 'In stock'
                              : stock === 'made_on_request'
                              ? 'Made on request'
                              : 'Out of stock'
                          }
                          onChange={(val) =>
                            setStock(
                              val === 'In stock'
                                ? 'in_stock'
                                : val === 'Made on request'
                                ? 'made_on_request'
                                : 'out_of_stock'
                            )
                          }
                          options={['In stock', 'Made on request', 'Out of stock']}
                        />
                      </div>
                      <div>
                        <label className="label">Units Available</label>
                        <input
                          type="number"
                          min={0}
                          value={stockCount}
                          onChange={(e) => setStockCount(e.target.value)}
                          placeholder="0"
                          className="input"
                        />
                      </div>
                    </div>

                    <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 cursor-pointer">
                      <span className="flex items-center gap-2 text-xs text-[#F2EFE9]">
                        <Sparkles size={14} className="text-[#C6A87C]" />
                        Enable in 3D Bespoke Studio (/customize)
                      </span>
                      <input
                        type="checkbox"
                        checked={customizable}
                        onChange={(e) => setCustomizable(e.target.checked)}
                        className="h-4 w-4 accent-[#C6A87C]"
                      />
                    </label>
                  </div>

                  {/* 03 Variants */}
                  <div className="pt-4 border-t border-white/10 space-y-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C6A87C]">
                      03 · Variants &amp; Collections
                    </div>

                    <div>
                      <label className="label">Sizes</label>
                      <div className="flex flex-wrap gap-1.5">
                        {sizeOptions.map((sz) => {
                          const active = sizes.includes(sz)
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => toggleItem(sizes, setSizes, sz)}
                              className={`px-3 py-1 rounded-xl border text-xs font-mono transition cursor-pointer ${
                                active
                                  ? 'border-[#C6A87C]/70 bg-[#C6A87C]/15 text-[#F2EFE9]'
                                  : 'border-white/10 bg-white/[0.02] text-[#8E8880] hover:text-[#F2EFE9]'
                              }`}
                            >
                              {sz}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="label">Colorways</label>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_PRESETS.map((c) => {
                          const active = colors.some((x) => x.name === c.name)
                          return (
                            <button
                              key={c.name}
                              type="button"
                              onClick={() => toggleColor(c)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition cursor-pointer ${
                                active
                                  ? 'border-[#C6A87C]/70 bg-white/[0.08] text-[#F2EFE9]'
                                  : 'border-white/10 bg-white/[0.02] text-[#8E8880] hover:text-[#F2EFE9]'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-white/25"
                                style={{ backgroundColor: c.hex }}
                              />
                              {c.name}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="label">Fabrics</label>
                      <div className="flex flex-wrap gap-1.5">
                        {FABRICS.slice(0, 8).map((fab) => {
                          const active = fabrics.includes(fab)
                          return (
                            <button
                              key={fab}
                              type="button"
                              onClick={() => toggleItem(fabrics, setFabrics, fab)}
                              className={`px-2.5 py-1 rounded-full border text-[11px] transition cursor-pointer ${
                                active
                                  ? 'border-[#C6A87C]/60 bg-[#C6A87C]/15 text-[#F2EFE9]'
                                  : 'border-white/10 bg-white/[0.02] text-[#8E8880] hover:text-[#F2EFE9]'
                              }`}
                            >
                              {fab}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="label">Collections</label>
                      <div className="flex flex-wrap gap-1.5">
                        {COLLECTIONS.slice(0, 8).map((col) => {
                          const active = collections.includes(col.id)
                          return (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => toggleItem(collections, setCollections, col.id)}
                              className={`px-2.5 py-1 rounded-full border text-[11px] transition cursor-pointer ${
                                active
                                  ? 'border-[#C6A87C]/60 bg-white/[0.08] text-[#F2EFE9]'
                                  : 'border-white/10 bg-white/[0.02] text-[#8E8880] hover:text-[#F2EFE9]'
                              }`}
                            >
                              {col.name}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </form>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-white/10 bg-[#0B0B0F] flex items-center justify-between gap-3 shrink-0">
                <div className="text-xs text-[#E03E36] truncate">
                  {error ?? ''}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-ghost btn-sm text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="btn-primary btn-sm text-xs cursor-pointer"
                  >
                    <Check size={14} />
                    {product ? 'Save Changes' : 'Publish to Catalog'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}
