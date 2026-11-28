'use client'

import { useMemo, useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  SlidersHorizontal,
  X,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search as SearchIcon,
  LayoutGrid,
  Grid3X3,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { useHead, breadcrumbJsonLd } from '../lib/seo'
import { ProductCard } from '../components/ProductCard'
import { QuickView } from '../components/QuickView'
import { PRODUCTS } from '../data/products'
import { CATEGORIES, COLLECTIONS, FABRICS } from '../data/categories'
import { search as runSearch } from '../lib/search'
import { formatMoney } from '../lib/format'
import type { Product, StockStatus } from '../types'

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'S/M', 'L/XL', '39', '40', '41', '42', '43', '44', '45', 'One Size']
const SWATCHES = [
  { name: 'Obsidian', hex: '#0e0e12' },
  { name: 'Arctic White', hex: '#f5f6fa' },
  { name: 'Storm Grey', hex: '#6b7280' },
  { name: 'Heather Grey', hex: '#9aa0aa', hex2: '#c7ccd4' },
  { name: 'Sand Dune', hex: '#d9c6a5' },
  { name: 'Midnight Navy', hex: '#1c2541' },
  { name: 'Forest Moss', hex: '#3f5e42' },
  { name: 'Olive Field', hex: '#6b6b3a' },
  { name: 'Ember Red', hex: '#e0463e' },
  { name: 'Terracotta', hex: '#c96f44' },
  { name: 'Champagne Gold', hex: '#d4af37' },
  { name: 'Rose Quartz', hex: '#f2a7c4' },
  { name: 'Cobalt Blue', hex: '#2b5cff' },
  { name: 'Cyber Teal', hex: '#12d3e0' },
  { name: 'Aurora Violet', hex: '#7b4dff' },
]
const PRICE_MAX = 900
const PER_PAGE = 15

type Sort = 'newest' | 'popular' | 'priceLow' | 'priceHigh' | 'rating'

export default function Shop() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const [quick, setQuick] = useState<Product | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [cols, setCols] = useState<3 | 4>(3)
  const [page, setPage] = useState(1)
  const [hoveredColor, setHoveredColor] = useState<string | null>(null)

  const q = params.get('q') ?? ''
  const [cats, setCats] = useState<string[]>(() => (params.get('category') ? [params.get('category')!] : []))
  const [colls, setColls] = useState<string[]>(() => (params.get('collection') ? [params.get('collection')!] : []))
  const [sizes, setSizes] = useState<string[]>([])
  const [colors, setColors] = useState<string[]>([])
  const [fabrics, setFabrics] = useState<string[]>([])
  const [avail, setAvail] = useState<StockStatus[]>([])
  const [minRating, setMinRating] = useState(0)
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX)
  const [sort, setSort] = useState<Sort>((params.get('sort') as Sort) || 'newest')

  const urlCat = params.get('category') ?? ''
  const urlColl = params.get('collection') ?? ''
  const urlSort = params.get('sort') ?? ''

  // Sync only when category/collection/sort URL params actually change (e.g. from mega-menu)
  useEffect(() => {
    setCats(urlCat ? [urlCat] : [])
    setColls(urlColl ? [urlColl] : [])
    if (urlSort) setSort(urlSort as Sort)
  }, [urlCat, urlColl, urlSort])

  const toggleCategory = (id: string) => {
    if (urlCat === id) {
      setParams((p) => { p.delete('category'); return p }, { replace: true })
    }
    toggle(cats, setCats, id)
  }

  const toggleCollection = (id: string) => {
    if (urlColl === id) {
      setParams((p) => { p.delete('collection'); return p }, { replace: true })
    }
    toggle(colls, setColls, id)
  }

  useEffect(() => {
    if (!drawerOpen) return
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [drawerOpen])

  const toggle = <T,>(list: T[], set: (v: T[]) => void, val: T) =>
    set(list.includes(val) ? list.filter((x) => x !== val) : [...list, val])

  const searchIds = useMemo(() => (q ? new Set(runSearch(q, 200).map((h) => h.product.id)) : null), [q])

  const filtered = useMemo(() => {
    const list = PRODUCTS.filter((p) => {
      if (searchIds && !searchIds.has(p.id)) return false
      if (cats.length && !cats.includes(p.category)) return false
      if (colls.length && !colls.some((c) => p.collections.includes(c))) return false
      if (sizes.length && !sizes.some((s) => p.sizes.includes(s))) return false
      if (colors.length && !colors.some((c) => p.colors.some((pc) => pc.name === c))) return false
      if (fabrics.length && !fabrics.some((f) => p.fabrics.includes(f))) return false
      if (avail.length && !avail.includes(p.stock)) return false
      if (minRating && p.rating < minRating) return false
      if (p.price > maxPrice) return false
      return true
    })
    const sorters: Record<Sort, (a: Product, b: Product) => number> = {
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      popular: (a, b) => b.popularity - a.popularity,
      priceLow: (a, b) => a.price - b.price,
      priceHigh: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
    }
    return [...list].sort(sorters[sort])
  }, [searchIds, cats, colls, sizes, colors, fabrics, avail, minRating, maxPrice, sort])

  useEffect(() => {
    setPage(1)
  }, [q, cats, colls, sizes, colors, fabrics, avail, minRating, maxPrice, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
    [filtered, safePage]
  )

  const goToPage = (next: number) => {
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activeCount =
    cats.length +
    colls.length +
    sizes.length +
    colors.length +
    fabrics.length +
    avail.length +
    (q ? 1 : 0) +
    (minRating ? 1 : 0) +
    (maxPrice < PRICE_MAX ? 1 : 0)

  const clearAll = () => {
    setCats([])
    setColls([])
    setSizes([])
    setColors([])
    setFabrics([])
    setAvail([])
    setMinRating(0)
    setMaxPrice(PRICE_MAX)
    setParams(
      (p) => {
        p.delete('q')
        p.delete('category')
        p.delete('collection')
        return p
      },
      { replace: true }
    )
  }

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [
    ...(q
      ? [
          {
            key: 'query',
            label: `Search: "${q}"`,
            onRemove: () =>
              setParams(
                (p) => {
                  p.delete('q')
                  return p
                },
                { replace: true }
              ),
          },
        ]
      : []),
    ...cats.map((id) => ({
      key: `cat-${id}`,
      label: CATEGORIES.find((c) => c.id === id)?.name ?? id,
      onRemove: () => toggleCategory(id),
    })),
    ...colls.map((id) => ({
      key: `col-${id}`,
      label: COLLECTIONS.find((c) => c.id === id)?.name ?? id,
      onRemove: () => toggleCollection(id),
    })),
    ...sizes.map((s) => ({
      key: `size-${s}`,
      label: `Size ${s}`,
      onRemove: () => toggle(sizes, setSizes, s),
    })),
    ...colors.map((c) => ({
      key: `color-${c}`,
      label: c,
      onRemove: () => toggle(colors, setColors, c),
    })),
    ...fabrics.map((f) => ({
      key: `fab-${f}`,
      label: f,
      onRemove: () => toggle(fabrics, setFabrics, f),
    })),
    ...avail.map((s) => ({
      key: `avail-${s}`,
      label: t(`product.${s === 'in_stock' ? 'inStock' : s === 'made_on_request' ? 'madeOnRequest' : 'outOfStock'}`),
      onRemove: () => toggle(avail, setAvail, s),
    })),
    ...(minRating > 0
      ? [
          {
            key: 'rating',
            label: `${minRating}★ & up`,
            onRemove: () => setMinRating(0),
          },
        ]
      : []),
    ...(maxPrice < PRICE_MAX
      ? [
          {
            key: 'price',
            label: `≤ ${formatMoney(maxPrice)}`,
            onRemove: () => setMaxPrice(PRICE_MAX),
          },
        ]
      : []),
  ]

  useHead({
    title: q ? `${t('search.results', { q })} — TaioMei` : 'Shop All — TaioMei',
    description: 'Browse premium apparel, footwear and accessories with intelligent filtering.',
    path: '/shop',
    jsonLd: breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Shop', path: '/shop' },
    ]),
  })

  const headingTitle = q
    ? t('search.results', { q })
    : cats.length === 1
    ? CATEGORIES.find((c) => c.id === cats[0])?.name
    : colls.length === 1
    ? COLLECTIONS.find((c) => c.id === colls[0])?.name
    : t('nav.shop')

  const FilterBody = (
    <div className="space-y-5">
      <FilterGroup title={t('filter.category')}>
        {CATEGORIES.map((c) => (
          <CheckRow key={c.id} label={c.name} checked={cats.includes(c.id)} onClick={() => toggleCategory(c.id)} />
        ))}
      </FilterGroup>

      <FilterGroup title={t('filter.collection')}>
        {COLLECTIONS.map((c) => (
          <CheckRow
            key={c.id}
            label={c.name}
            checked={colls.includes(c.id)}
            onClick={() => toggleCollection(c.id)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title={t('filter.price')}>
        <div className="px-1">
          <input
            type="range"
            min={50}
            max={PRICE_MAX}
            step={10}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full accent-[#E03E36]"
          />
          <div className="flex justify-between text-[11px] font-mono text-[#9E988E] mt-1.5 tabular-nums">
            <span>{formatMoney(50)}</span>
            <span className="text-[#F2EFE9]">≤ {formatMoney(maxPrice)}</span>
          </div>
        </div>
      </FilterGroup>

      <FilterGroup title={t('filter.size')}>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SIZES.map((s) => {
            const active = sizes.includes(s)
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggle(sizes, setSizes, s)}
                className={`min-w-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] ${
                  active
                    ? 'border-[#E03E36] bg-[#E03E36]/15 text-[#F2EFE9]'
                    : 'border-white/12 bg-white/[0.02] text-[#C7C1B8] hover:border-white/30 hover:text-[#F2EFE9]'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </FilterGroup>

      <FilterGroup title={t('filter.color')}>
        <div className="flex flex-wrap gap-2.5 p-1.5">
          {SWATCHES.map((c) => {
            const active = colors.includes(c.name)
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={c.name}
                onMouseEnter={() => setHoveredColor(c.name)}
                onMouseLeave={() => setHoveredColor(null)}
                onClick={() => toggle(colors, setColors, c.name)}
                className={`h-7 w-7 rounded-full border transition-transform duration-150 active:scale-[0.92] ${
                  active
                    ? 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#0D0D10] border-transparent scale-105'
                    : 'border-white/20 hover:scale-105'
                }`}
                style={{ background: 'hex2' in c && c.hex2 ? `linear-gradient(135deg, ${c.hex}, ${c.hex2})` : c.hex }}
              />
            )
          })}
        </div>
        {(hoveredColor || colors.length > 0) && (
          <div className="px-1.5 pt-1 text-[11px] font-mono text-[#9E988E] truncate">
            {hoveredColor ? hoveredColor : colors.join(', ')}
          </div>
        )}
      </FilterGroup>

      <FilterGroup title={t('filter.fabric')}>
        {FABRICS.map((f) => (
          <CheckRow key={f} label={f} checked={fabrics.includes(f)} onClick={() => toggle(fabrics, setFabrics, f)} />
        ))}
      </FilterGroup>

      <FilterGroup title={t('filter.availability')}>
        {(['in_stock', 'made_on_request', 'out_of_stock'] as StockStatus[]).map((s) => (
          <CheckRow
            key={s}
            label={t(`product.${s === 'in_stock' ? 'inStock' : s === 'made_on_request' ? 'madeOnRequest' : 'outOfStock'}`)}
            checked={avail.includes(s)}
            onClick={() => toggle(avail, setAvail, s)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title={t('filter.rating')}>
        {[4, 3, 0].map((r) => (
          <CheckRow
            key={r}
            label={r === 0 ? t('filter.all') : `${r} ★ ${t('filter.andUp')}`}
            checked={minRating === r}
            onClick={() => setMinRating(r)}
            radio
          />
        ))}
      </FilterGroup>
    </div>
  )

  return (
    <div className="container-max section-pad">
      {/* Breadcrumb */}
      <nav className="text-xs font-mono uppercase tracking-[0.14em] text-[#9E988E] mb-5 flex items-center gap-2">
        <Link to="/" className="hover:text-[#F2EFE9] transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight size={12} className="opacity-50" />
        <span className="text-[#F2EFE9]">{t('nav.shop')}</span>
      </nav>

      {/* Header + Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-8 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#9E988E] mb-2">
            <span className="h-1 w-1 rounded-full bg-[#E03E36]" />
            TaioMei Archive
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#F2EFE9]">
            {headingTitle}
          </h1>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9E988E] mt-1.5 tabular-nums">
            {t('filter.results', { n: filtered.length })}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 px-4 py-2 text-xs font-medium text-[#F2EFE9] active:scale-[0.97] transition-[border-color,transform] duration-150"
          >
            <SlidersHorizontal size={14} />
            {t('filter.title')}
            {activeCount > 0 && (
              <span className="h-4 min-w-[16px] px-1 grid place-items-center rounded-full bg-[#E03E36] text-[10px] font-semibold text-white tabular-nums">
                {activeCount}
              </span>
            )}
          </button>

          {/* Desktop 3 / 4 Column Density Toggle */}
          <div className="hidden md:flex items-center rounded-full bg-[#0E0E12] border border-white/15 p-0.5">
            <button
              type="button"
              onClick={() => setCols(3)}
              aria-label="3 columns"
              className={`h-8 w-8 rounded-full grid place-items-center transition-colors duration-150 ${
                cols === 3 ? 'bg-[#F2EFE9] text-[#09090B]' : 'text-[#9E988E] hover:text-[#F2EFE9]'
              }`}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setCols(4)}
              aria-label="4 columns"
              className={`h-8 w-8 rounded-full grid place-items-center transition-colors duration-150 ${
                cols === 4 ? 'bg-[#F2EFE9] text-[#09090B]' : 'text-[#9E988E] hover:text-[#F2EFE9]'
              }`}
            >
              <Grid3X3 size={14} />
            </button>
          </div>

          <SortSelect sort={sort} onChange={setSort} t={t} />
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#0E0E12] border border-white/15 hover:border-[#E03E36]/60 px-3 py-1 text-xs text-[#F2EFE9] transition-colors duration-150"
            >
              <span>{chip.label}</span>
              <X size={12} className="text-[#9E988E] group-hover:text-[#E03E36] transition-colors" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#E03E36] hover:underline ml-1"
          >
            {t('filter.clearAll')}
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-[260px_1fr] gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-5">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#F2EFE9] flex items-center gap-2">
                <SlidersHorizontal size={14} className="text-[#E03E36]" />
                {t('filter.title')}
              </span>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-[11px] font-mono uppercase tracking-wider text-[#E03E36] hover:underline"
                >
                  {t('filter.clearAll')}
                </button>
              )}
            </div>
            {FilterBody}
          </div>
        </aside>

        {/* Product Grid */}
        <div>
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#0D0D10] border border-white/10 py-20 px-6 text-center">
              <SearchIcon className="mx-auto text-[#9E988E]/50 mb-3" size={36} />
              <p className="text-[#F2EFE9] font-display text-xl">{t('filter.noResults')}</p>
              <p className="text-xs text-[#9E988E] mt-1">Try removing one or more active filters.</p>
              <button type="button" onClick={clearAll} className="btn-primary btn-sm mt-5">
                {t('filter.clearAll')}
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 gap-4 sm:gap-5 ${
                cols === 4 ? 'md:grid-cols-3 xl:grid-cols-4' : 'md:grid-cols-3'
              }`}
            >
              {paged.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  onQuickView={setQuick}
                  lockedColor={colors.find((c) => p.colors.some((pc) => pc.name === c))}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9E988E] tabular-nums">
                Showing {(safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  aria-label="Previous page"
                  className="h-9 w-9 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 text-[#F2EFE9] grid place-items-center disabled:opacity-30 disabled:pointer-events-none active:scale-[0.95] transition-[border-color,opacity,transform] duration-150"
                >
                  <ChevronLeft size={15} />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((n) => {
                  const active = n === safePage
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goToPage(n)}
                      className={`h-9 min-w-[36px] px-2.5 rounded-full text-xs font-mono tabular-nums border transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.95] ${
                        active
                          ? 'bg-[#E03E36] border-[#E03E36] text-white font-semibold'
                          : 'bg-[#0E0E12] border-white/15 text-[#C7C1B8] hover:border-white/35 hover:text-[#F2EFE9]'
                      }`}
                    >
                      {n}
                    </button>
                  )
                })}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  aria-label="Next page"
                  className="h-9 w-9 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 text-[#F2EFE9] grid place-items-center disabled:opacity-30 disabled:pointer-events-none active:scale-[0.95] transition-[border-color,opacity,transform] duration-150"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm lg:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-[61] w-[85%] max-w-sm bg-[#0B0B0E] border-r border-white/15 p-5 overflow-y-auto lg:hidden"
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/10">
                <span className="font-display text-lg font-semibold text-[#F2EFE9]">{t('filter.title')}</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="grid place-items-center h-9 w-9 rounded-full bg-white/5 border border-white/15 text-[#F2EFE9]"
                  aria-label={t('action.close')}
                >
                  <X size={17} />
                </button>
              </div>
              {FilterBody}
              <div className="sticky bottom-0 -mx-5 mt-6 p-4 bg-[#0B0B0E]/95 backdrop-blur-md border-t border-white/10 flex gap-2">
                {activeCount > 0 && (
                  <button type="button" onClick={clearAll} className="btn-ghost btn-sm flex-1">
                    {t('filter.clearAll')}
                  </button>
                )}
                <button type="button" onClick={() => setDrawerOpen(false)} className="btn-primary btn-sm flex-1">
                  {t('filter.results', { n: filtered.length })}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-b border-white/10 pb-4 last:border-0 last:pb-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full text-xs font-mono uppercase tracking-[0.16em] text-[#F2EFE9] mb-3"
      >
        {title}
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${open ? '' : '-rotate-90'} text-[#9E988E]`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function CheckRow({
  label,
  checked,
  onClick,
  radio,
}: {
  label: string
  checked: boolean
  onClick: () => void
  radio?: boolean
}) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 w-full text-left group">
      <span
        className={`grid place-items-center h-4 w-4 ${
          radio ? 'rounded-full' : 'rounded'
        } border transition-[background-color,border-color] duration-150 shrink-0 ${
          checked ? 'bg-[#E03E36] border-[#E03E36]' : 'border-white/25 group-hover:border-white/50'
        }`}
      >
        {checked && <Check size={11} className="text-white" strokeWidth={3} />}
      </span>
      <span className={`text-sm transition-colors ${checked ? 'text-[#F2EFE9] font-medium' : 'text-[#9E988E] group-hover:text-[#F2EFE9]'}`}>
        {label}
      </span>
    </button>
  )
}

function SortSelect({
  sort,
  onChange,
  t,
}: {
  sort: Sort
  onChange: (s: Sort) => void
  t: (k: string) => string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const scheduleClose = () => {
    cancelClose()
    closeTimerRef.current = setTimeout(() => setOpen(false), 120)
  }

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    window.addEventListener('keydown', onEsc)
    return () => {
      cancelClose()
      document.removeEventListener('mousedown', onClick)
      window.removeEventListener('keydown', onEsc)
    }
  }, [])

  const opts: { v: Sort; label: string }[] = [
    { v: 'newest', label: t('filter.sortNewest') },
    { v: 'popular', label: t('filter.sortPopular') },
    { v: 'priceLow', label: t('filter.sortPriceLow') },
    { v: 'priceHigh', label: t('filter.sortPriceHigh') },
    { v: 'rating', label: t('filter.sortRating') },
  ]
  const current = opts.find((o) => o.v === sort) ?? opts[0]

  return (
    <div
      className="relative"
      ref={ref}
      onMouseEnter={() => {
        cancelClose()
        setOpen(true)
      }}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => {
          cancelClose()
          setOpen((o) => !o)
        }}
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 text-xs font-medium text-[#F2EFE9] active:scale-[0.97] transition-[border-color,transform] duration-150"
        aria-label={t('filter.sort')}
        aria-expanded={open}
      >
        <span className="text-[#9E988E]">{t('filter.sort')}:</span>
        <span>{current.label}</span>
        <ChevronDown
          size={13}
          className={`text-[#9E988E] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: 'top right' }}
            onMouseEnter={cancelClose}
            className="absolute right-0 top-full pt-2 w-52 z-40"
          >
            <div className="bg-[#0E0E12] border border-white/15 rounded-2xl p-1.5 shadow-2xl">
              {opts.map((o) => {
                const selected = sort === o.v
                return (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      onChange(o.v)
                      setOpen(false)
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors duration-150 ${
                      selected
                        ? 'bg-white/10 text-[#F2EFE9] font-medium'
                        : 'text-[#B4AEA4] hover:bg-white/5 hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{o.label}</span>
                    {selected && <Check size={14} className="text-[#E03E36] shrink-0" />}
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
