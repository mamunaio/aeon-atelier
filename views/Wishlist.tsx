'use client'

import { useMemo, useState, useEffect } from 'react'
import { Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, Trash2, ArrowLeftRight, X, ShoppingBag } from 'lucide-react'
import { useWishlist } from '../store/wishlist'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useAddToCart } from '../hooks/useAddToCart'
import { PRODUCT_BY_ID } from '../data/products'
import { getProductDemoPhotos } from '../data/productImages'
import { ProductCard } from '../components/ProductCard'
import { QuickView } from '../components/QuickView'
import { SectionHeader } from '../components/Section'
import { Stars } from '../components/ui/bits'
import { formatMoney } from '../lib/format'
import { recommend } from '../lib/recommend'
import type { Product } from '../types'

export default function Wishlist() {
  const { t } = useI18n()
  const { ids: rawIds, clear, compareIds: rawCompareIds, toggleCompare, clearCompare } = useWishlist()
  const addToCart = useAddToCart()
  const [quick, setQuick] = useState<Product | null>(null)
  const [mounted, setMounted] = useState(false)
  const [showCompare, setShowCompare] = useState(true)

  useEffect(() => {
    setMounted(true)
  }, [])

  const ids = mounted ? rawIds : []
  const compareIds = mounted ? rawCompareIds : []

  const products = useMemo(() => ids.map((id) => PRODUCT_BY_ID[id]).filter(Boolean) as Product[], [ids])
  const compareProducts = useMemo(
    () => compareIds.map((id) => PRODUCT_BY_ID[id]).filter(Boolean) as Product[],
    [compareIds]
  )
  const recos = useMemo(() => recommend({ wishlistIds: ids }, 4, ids), [ids])

  useHead({ title: `${t('wishlist.title')} — TaioMei`, description: t('wishlist.emptySub'), path: '/wishlist' })

  if (products.length === 0 && compareProducts.length === 0) {
    return (
      <div className="container-max section-pad">
        <div className="rounded-2xl bg-[#0D0D10] border border-white/10 py-20 px-6 text-center max-w-lg mx-auto">
          <div className="h-16 w-16 rounded-full bg-[#E03E36]/10 border border-[#E03E36]/25 grid place-items-center mx-auto mb-5">
            <Heart size={28} className="text-[#E03E36]" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#F2EFE9]">{t('wishlist.empty')}</h1>
          <p className="text-[#9E988E] text-sm mt-2">{t('wishlist.emptySub')}</p>
          <Link to="/shop" className="btn-primary mt-6">
            {t('action.shopNow')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container-max section-pad">
      <div className="flex items-end justify-between gap-4 mb-8 pb-6 border-b border-white/10 flex-wrap">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#9E988E] mb-2">
            <span className="h-1 w-1 rounded-full bg-[#E03E36]" />
            Saved &amp; Compare
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F2EFE9] flex items-center gap-3">
            <Heart className="text-[#E03E36]" fill="currentColor" size={26} /> {t('wishlist.title')}
          </h1>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9E988E] mt-1.5 tabular-nums">
            {products.length} {products.length === 1 ? t('cart.item') : t('cart.items')} saved
            {compareProducts.length > 0 ? ` · ${compareProducts.length} in compare` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {compareProducts.length >= 2 && (
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              className={`rounded-full px-4 py-2 text-xs font-medium border transition-colors ${
                showCompare
                  ? 'bg-[#F2EFE9] text-[#09090B] border-[#F2EFE9]'
                  : 'bg-[#0E0E12] text-[#F2EFE9] border-white/15 hover:border-white/35'
              } inline-flex items-center gap-2`}
            >
              <ArrowLeftRight size={14} /> {t('action.compare')} ({compareProducts.length})
            </button>
          )}
          {products.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className="btn-ghost btn-sm text-[#9E988E] hover:text-[#E03E36]"
            >
              <Trash2 size={14} /> {t('action.clear')}
            </button>
          )}
        </div>
      </div>

      {/* Single compare item prompt */}
      {compareProducts.length === 1 && (
        <div className="mb-8 rounded-2xl bg-[#0D0D10] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ArrowLeftRight size={18} className="text-[#E03E36] shrink-0" />
            <div>
              <div className="text-sm font-medium text-[#F2EFE9]">
                {compareProducts[0].name} is in Compare
              </div>
              <div className="text-xs text-[#9E988E]">
                Select at least 1 more item with the Compare (⇄) button to view side-by-side comparison.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              className="btn-ghost btn-sm text-[#9E988E] hover:text-[#E03E36]"
            >
              {t('action.clear')}
            </button>
            <Link to="/shop" className="btn-primary btn-sm">
              {t('action.shopNow')}
            </Link>
          </div>
        </div>
      )}

      {/* Compare table */}
      <AnimatePresence>
        {showCompare && compareProducts.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden mb-10"
          >
            <div className="rounded-2xl bg-[#0D0D10] border border-white/12 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <h2 className="font-display text-lg font-semibold text-[#F2EFE9] flex items-center gap-2">
                  <ArrowLeftRight size={16} className="text-[#E03E36]" /> Compare {compareProducts.length} items
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearCompare()
                    setShowCompare(false)
                  }}
                  className="text-xs font-mono uppercase tracking-wider text-[#9E988E] hover:text-[#E03E36] flex items-center gap-1 transition-colors"
                >
                  <X size={13} /> {t('action.clear')}
                </button>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full min-w-[560px] text-sm">
                  <tbody>
                    <tr>
                      <th className="text-left text-xs text-[#9E988E] font-normal w-32 align-bottom pb-3" />
                      {compareProducts.map((p, idx) => {
                        const photo = getProductDemoPhotos(p.kind, idx)[0]
                        return (
                          <td key={p.id} className="p-2 align-bottom">
                            <div className="relative rounded-xl bg-[#141418] border border-white/10 p-3">
                              <button
                                type="button"
                                onClick={() => toggleCompare(p.id)}
                                className="absolute top-2 right-2 z-10 h-6 w-6 rounded-full bg-black/60 border border-white/15 grid place-items-center text-[#9E988E] hover:text-[#E03E36] transition-colors"
                                aria-label="Remove from compare"
                              >
                                <X size={12} />
                              </button>
                              <Link to={`/product/${p.slug}`} className="block aspect-[4/5] rounded-lg overflow-hidden bg-[#191920]">
                                <img
                                  src={photo}
                                  alt={p.name}
                                  className="h-full w-full object-cover object-top"
                                />
                              </Link>
                              <Link
                                to={`/product/${p.slug}`}
                                className="text-xs font-medium text-[#F2EFE9] hover:text-[#E03E36] line-clamp-2 mt-2.5 block transition-colors"
                              >
                                {p.name}
                              </Link>
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                    <CompareRow
                      label={t('filter.price')}
                      cells={compareProducts.map((p) => (
                        <span key={p.id} className="font-display font-semibold text-[#F2EFE9] tabular-nums">
                          {formatMoney(p.price)}
                        </span>
                      ))}
                    />
                    <CompareRow
                      label={t('product.rating')}
                      cells={compareProducts.map((p) => (
                        <div key={p.id} className="flex items-center gap-1.5">
                          <Stars rating={p.rating} size={11} />
                          <span className="text-xs font-mono text-[#9E988E] tabular-nums">{p.rating}</span>
                        </div>
                      ))}
                    />
                    <CompareRow
                      label={t('filter.color')}
                      cells={compareProducts.map((p) => (
                        <span key={p.id} className="text-xs text-[#C7C1B8]">
                          {p.colors.length} colors
                        </span>
                      ))}
                    />
                    <CompareRow
                      label={t('product.fabric')}
                      cells={compareProducts.map((p) => (
                        <span key={p.id} className="text-xs text-[#C7C1B8]">
                          {p.fabrics.join(', ')}
                        </span>
                      ))}
                    />
                    <CompareRow
                      label={t('filter.style')}
                      cells={compareProducts.map((p) => (
                        <span key={p.id} className="text-xs text-[#C7C1B8]">
                          {p.styles.length} styles
                        </span>
                      ))}
                    />
                    <CompareRow
                      label={t('filter.availability')}
                      cells={compareProducts.map((p) => (
                        <span
                          key={p.id}
                          className={`text-xs font-mono ${
                            p.stock === 'in_stock'
                              ? 'text-emerald-400'
                              : p.stock === 'made_on_request'
                              ? 'text-[#C6A87C]'
                              : 'text-[#E03E36]'
                          }`}
                        >
                          {p.stock === 'in_stock'
                            ? t('product.inStock')
                            : p.stock === 'made_on_request'
                            ? t('product.madeOnRequest')
                            : t('product.outOfStock')}
                        </span>
                      ))}
                    />
                    <tr className="border-t border-white/10">
                      <th className="text-left text-xs font-mono uppercase tracking-wider text-[#9E988E] font-normal align-middle py-3">
                        Action
                      </th>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="p-2">
                          <button
                            type="button"
                            onClick={() => addToCart(p)}
                            disabled={p.stock === 'out_of_stock'}
                            className="btn-primary btn-sm w-full disabled:opacity-40"
                          >
                            <ShoppingBag size={13} /> {t('action.addToCart')}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wishlist grid */}
      {products.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p, i) => (
            <div key={p.id} className="relative">
              <ProductCard product={p} index={i} onQuickView={setQuick} />
              <button
                type="button"
                onClick={() => addToCart(p)}
                disabled={p.stock === 'out_of_stock'}
                className="btn-ghost btn-sm w-full mt-2 disabled:opacity-40"
              >
                <ShoppingBag size={14} /> {t('wishlist.moveToCart')}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* You may also like */}
      {recos.length > 0 && (
        <section className="mt-14">
          <SectionHeader title={t('product.related')} sub={t('home.recommendedSub')} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recos.map(({ product, reasons }, i) => (
              <ProductCard key={product.id} product={product} index={i} reason={reasons[0]} onQuickView={setQuick} />
            ))}
          </div>
        </section>
      )}

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  )
}

function CompareRow({ label, cells }: { label: string; cells: React.ReactNode[] }) {
  return (
    <tr className="border-t border-white/10">
      <th className="text-left text-xs font-mono uppercase tracking-wider text-[#9E988E] font-normal align-middle py-3 pr-2">
        {label}
      </th>
      {cells.map((c, i) => (
        <td key={i} className="p-2 py-3 align-middle">
          {c}
        </td>
      ))}
    </tr>
  )
}
