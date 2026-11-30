'use client'

import { useState, useMemo } from 'react'
import { Link, useNavigate, useRegion } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Tag,
  ArrowRight,
  ArrowLeft,
  Truck,
  Wand2,
  X,
  Check,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'
import { useCart } from '../store/cart'
import { useConfig, evaluateCoupon } from '../store/config'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { formatMoney } from '../lib/format'
import { PRODUCT_BY_ID } from '../data/products'
import { getProductDemoPhotos } from '../data/productImages'
import { ProductCard } from '../components/ProductCard'
import { QuickView } from '../components/QuickView'
import { SectionHeader } from '../components/Section'
import { recommend } from '../lib/recommend'
import type { Product } from '../types'

export default function Cart() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { config: regionConfig } = useRegion()
  const { items, setQty, remove, subtotal } = useCart()
  const { config, coupons } = useConfig()
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState<{ code: string; discount: number; freeShip: boolean } | null>(null)
  const [couponError, setCouponError] = useState('')
  const [quick, setQuick] = useState<Product | null>(null)

  const sub = subtotal()
  const discount = applied?.discount ?? 0
  const freeShipCoupon = applied?.freeShip ?? false
  const shipping =
    sub === 0 ? 0 : freeShipCoupon || sub - discount >= config.freeShippingThreshold ? 0 : config.flatShipping
  const total = Math.max(0, sub - discount) + shipping
  const hasRequestItem = items.some((i) => i.stock === 'made_on_request')
  const hasCustomItem = items.some((i) => Boolean(i.customizationLabel || i.customization))

  const recos = useMemo(
    () => recommend({ cartProductIds: items.map((i) => i.productId) }, 4),
    [items]
  )

  const applyCoupon = () => {
    setCouponError('')
    const res = evaluateCoupon(code, sub, coupons)
    if (!res.ok) {
      setApplied(null)
      setCouponError(
        res.reason === 'minSpend'
          ? t('cart.couponInvalid') + ` (min ${formatMoney(res.min!)})`
          : t('cart.couponInvalid')
      )
      return
    }
    setApplied({
      code: code.toUpperCase(),
      discount: res.discount ?? 0,
      freeShip: res.freeShip ?? false,
    })
  }

  useHead({ title: `${t('cart.title')} — TaioMei`, description: 'Your shopping bag.', path: '/cart' })

  if (items.length === 0) {
    return (
      <div className="container-max section-pad">
        <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] py-20 px-6 text-center max-w-lg mx-auto shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
          <div className="h-16 w-16 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center mx-auto mb-5">
            <ShoppingBag size={26} className="text-[#C6A87C]" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9]">
            {t('cart.empty')}
          </h1>
          <p className="text-sm text-[#9E988E] mt-2">{t('cart.emptySub')}</p>
          <Link to="/shop" className="btn-primary mt-6 text-xs">
            {t('action.shopNow')} <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    )
  }

  const totalCount = items.reduce((n, i) => n + i.qty, 0)
  const shipPct = Math.min(100, (sub / config.freeShippingThreshold) * 100)

  return (
    <div className="container-max section-pad">
      <div className="mb-8">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-xs text-[#9E988E] hover:text-[#F2EFE9] mb-3 transition"
        >
          <ArrowLeft size={13} />
          {t('checkout.continueShopping')}
        </Link>
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#9E988E]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
          {regionConfig.country} · Delivered Duty Paid
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#F2EFE9] mt-2">
          {t('cart.title')}
        </h1>
        <p className="text-sm text-[#9E988E] mt-1">
          {totalCount} {totalCount === 1 ? t('cart.item') : t('cart.items')}
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        {/* Lines */}
        <div className="space-y-3.5">
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const p = PRODUCT_BY_ID[item.productId]
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -30, height: 0, marginBottom: 0 }}
                  className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 sm:p-5 flex gap-4 hover:border-white/20 transition-colors"
                >
                  <Link
                    to={p ? `/product/${p.slug}` : '/shop'}
                    className="relative h-24 w-20 sm:h-28 sm:w-24 rounded-xl bg-[#141418] border border-white/10 shrink-0 overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewImage || getProductDemoPhotos(item.kind, 0)[0]}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                    {(item.customization || item.customizationLabel) && (
                      <span className="absolute top-1.5 right-1.5 h-5 w-5 grid place-items-center rounded-full bg-[#E03E36] text-white">
                        <Wand2 size={10} />
                      </span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={p ? `/product/${p.slug}` : '/shop'}
                          className="font-display text-sm sm:text-base font-medium text-[#F2EFE9] hover:text-[#C6A87C] truncate block transition"
                        >
                          {item.name}
                        </Link>
                        <div className="text-xs text-[#9E988E] mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>{item.styleName}</span>
                          <span className="flex items-center gap-1">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-white/25"
                              style={{ background: item.colorHex }}
                            />
                            {item.colorName}
                          </span>
                          <span>
                            {t('product.size')}: {item.size}
                          </span>
                          <span>{item.fabric}</span>
                        </div>
                        {item.customizationLabel && (
                          <div className="mt-1.5 text-[11px] font-mono text-[#E03E36] flex items-center gap-1">
                            <Wand2 size={11} /> {item.customizationLabel}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        className="text-[#9E988E] hover:text-[#E03E36] p-1 shrink-0 transition cursor-pointer"
                        aria-label={t('cart.removeItem')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#121216]">
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty - 1)}
                          className="h-8 w-8 grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] transition cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-7 text-center text-xs font-medium text-[#F2EFE9] tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty + 1)}
                          className="h-8 w-8 grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] transition cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-sm sm:text-base font-medium text-[#F2EFE9]">
                          {formatMoney(item.price * item.qty)}
                        </div>
                        {item.qty > 1 && (
                          <div className="text-[11px] text-[#9E988E]">
                            {formatMoney(item.price)} {t('misc.each')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs text-[#9E988E] hover:text-[#F2EFE9] mt-2 transition"
          >
            ← {t('checkout.continueShopping')}
          </Link>
        </div>

        {/* Sticky Summary */}
        <div className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-medium text-[#F2EFE9]">
                {t('checkout.orderSummary')}
              </h2>
              <Link
                to="/shop"
                className="text-xs text-[#C6A87C] hover:text-[#F2EFE9] transition"
              >
                Add More
              </Link>
            </div>

            {/* Coupon */}
            <div className="mb-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E988E]" />
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={t('cart.coupon')}
                    className="input !pl-9 !py-2.5 text-xs uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="rounded-2xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-[#F2EFE9] hover:border-[#C6A87C]/50 transition cursor-pointer"
                >
                  {t('action.apply')}
                </button>
              </div>
              {applied && (
                <div className="mt-2 flex items-center justify-between text-xs text-emerald-400">
                  <span className="flex items-center gap-1">
                    <Check size={12} /> {applied.code} — {t('cart.couponApplied')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setApplied(null)
                      setCode('')
                    }}
                    className="text-[#9E988E] hover:text-[#E03E36] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              {couponError && <p className="mt-2 text-xs text-[#E03E36]">{couponError}</p>}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {coupons
                  .filter((c) => c.active)
                  .slice(0, 3)
                  .map((c) => (
                    <button
                      type="button"
                      key={c.code}
                      onClick={() => setCode(c.code)}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-[#9E988E] hover:border-[#C6A87C]/40 hover:text-[#F2EFE9] transition cursor-pointer"
                    >
                      {c.code}
                    </button>
                  ))}
              </div>
            </div>

            <div className="space-y-2.5 text-xs border-t border-white/10 pt-4">
              <Row label={t('cart.subtotal')} value={formatMoney(sub)} />
              {discount > 0 && (
                <Row
                  label={t('cart.discount')}
                  value={`− ${formatMoney(discount)}`}
                  accent="text-emerald-400"
                />
              )}
              <Row
                label={t('cart.shipping')}
                value={shipping === 0 ? t('cart.free') : formatMoney(shipping)}
                accent={shipping === 0 ? 'text-emerald-400' : undefined}
              />
              <Row label="Duties & Import Taxes" value="Included (DDP)" accent="text-[#C6A87C]" />
            </div>

            {sub < config.freeShippingThreshold && !freeShipCoupon && (
              <div className="mt-4 text-xs text-[#9E988E]">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Truck size={13} className="text-[#C6A87C]" />
                  Add {formatMoney(config.freeShippingThreshold - sub)} for free express shipping
                </div>
                <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#E03E36] rounded-full transition-all duration-300"
                    style={{ width: `${shipPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
              <span className="text-sm font-medium text-[#F2EFE9]">{t('cart.total')}</span>
              <span className="font-display text-2xl font-medium text-[#F2EFE9]">
                {formatMoney(total)}
              </span>
            </div>

            <div className="mt-2 text-xs text-[#9E988E] flex items-center gap-1.5">
              <Truck size={13} className="text-[#C6A87C]" />
              {t('cart.estDelivery')}:{' '}
              {hasRequestItem
                ? `${config.requestMinDays}–${config.requestMaxDays}`
                : `${config.inStockMinDays}–${config.inStockMaxDays}`}{' '}
              {t('product.days')} · {regionConfig.deliveryHighlight}
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/checkout', { state: applied ? { coupon: applied } : undefined })
              }
              className="btn-primary w-full mt-5 text-xs cursor-pointer"
            >
              {t('cart.proceed')} <ArrowRight size={14} />
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 text-[11px] text-[#9E988E] space-y-2">
            <p className="flex items-center gap-2">
              <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
              Delivered Duty Paid — zero customs fees at delivery
            </p>
            <p className="flex items-center gap-2">
              <RefreshCw size={13} className="text-[#C6A87C] shrink-0" />
              {hasCustomItem
                ? 'First-Order Fit Guarantee for bespoke items'
                : '14-Day Free Size Exchange & unworn returns'}
            </p>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {recos.length > 0 && (
        <section className="mt-14">
          <SectionHeader title={t('home.recommended')} sub={t('home.recommendedSub')} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {recos.map(({ product, reasons }, i) => (
              <ProductCard
                key={product.id}
                product={product}
                index={i}
                reason={reasons[0]}
                onQuickView={setQuick}
              />
            ))}
          </div>
        </section>
      )}

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  )
}

function Row({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#9E988E]">{label}</span>
      <span className={accent ?? 'text-[#F2EFE9]'}>{value}</span>
    </div>
  )
}
