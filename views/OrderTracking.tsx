'use client'

import { useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from '../lib/router'
import { motion } from 'framer-motion'
import {
  Search,
  Package,
  CheckCircle2,
  Cog,
  Box,
  Truck,
  MapPin,
  Home,
  XCircle,
  Clock,
  ChevronRight,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { useOrders, ORDER_FLOW } from '../store/orders'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { getProductDemoPhotos } from '../data/productImages'
import { formatMoney, estDeliveryDate } from '../lib/format'
import type { OrderStatus, Order } from '../types'

const STATUS_ICON: Record<OrderStatus, typeof Package> = {
  placed: Package,
  confirmed: CheckCircle2,
  processing: Cog,
  packed: Box,
  shipped: Truck,
  out_for_delivery: MapPin,
  delivered: Home,
  cancelled: XCircle,
}

export default function OrderTracking() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t } = useI18n()
  const { orders, advance } = useOrders()
  const [query, setQuery] = useState(id ?? '')

  const order = useMemo(
    () => (id ? orders.find((o) => o.id.toLowerCase() === id.toLowerCase()) : undefined),
    [id, orders]
  )

  useHead({
    title: `${t('action.trackOrder')} — TaioMei`,
    description: t('delivery.tracking'),
    path: id ? `/track/${id}` : '/track',
  })

  const lookup = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) navigate(`/track/${query.trim().toUpperCase()}`)
  }

  if (order) return <OrderTimeline order={order} onAdvance={() => advance(order.id)} />

  return (
    <div className="container-max section-pad">
      <div className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-[#0b0b0f] p-7 sm:p-10 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
          Live Dispatch · 8 Stages
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#F2EFE9] mt-3">
          {t('action.trackOrder')}{' '}
          <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
            in real time.
          </span>
        </h1>
        <p className="text-sm text-[#9E988E] mt-2">{t('delivery.tracking')}</p>

        <form onSubmit={lookup} className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E988E]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter order number e.g. TM-100001"
              className="input !pl-10 text-xs"
            />
          </div>
          <button type="submit" className="btn-primary text-xs cursor-pointer">
            Track <ArrowRight size={14} />
          </button>
        </form>

        {id && !order && (
          <div className="mt-4 rounded-2xl border border-[#E03E36]/30 bg-[#E03E36]/10 p-3.5 text-xs text-[#F2EFE9]">
            No order found for &ldquo;{id}&rdquo;. Check the number and try again.
          </div>
        )}
      </div>

      {/* Recent orders shortcut */}
      {orders.length > 0 && (
        <div className="max-w-xl mx-auto mt-10">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9E988E] mb-3">
            Your Recent Orders
          </h2>
          <div className="space-y-2.5">
            {orders.slice(0, 5).map((o) => (
              <Link
                key={o.id}
                to={`/track/${o.id}`}
                className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 flex items-center gap-3.5 hover:border-[#C6A87C]/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
              >
                <div className="h-10 w-10 rounded-xl border border-white/10 bg-white/[0.03] grid place-items-center shrink-0">
                  <Package size={16} className="text-[#C6A87C]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-sm font-medium text-[#F2EFE9]">{o.id}</div>
                  <div className="text-xs text-[#9E988E]">
                    {o.items.length} {o.items.length === 1 ? t('cart.item') : t('cart.items')} ·{' '}
                    {formatMoney(o.total)}
                  </div>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#F2EFE9]">
                  {t(`status.${o.status}`)}
                </span>
                <ChevronRight size={15} className="text-[#9E988E]" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function OrderTimeline({ order, onAdvance }: { order: Order; onAdvance: () => void }) {
  const { t } = useI18n()
  const cancelled = order.status === 'cancelled'
  const currentIdx = ORDER_FLOW.indexOf(order.status)
  const eventAt = (s: OrderStatus) => order.timeline.find((e) => e.status === s)?.at
  const isDelivered = order.status === 'delivered'

  return (
    <div className="container-max section-pad">
      <div className="flex items-center gap-2 text-xs text-[#9E988E] mb-5">
        <Link to="/" className="hover:text-[#F2EFE9] transition">
          {t('nav.home')}
        </Link>
        <span>/</span>
        <Link to="/track" className="hover:text-[#F2EFE9] transition">
          {t('action.trackOrder')}
        </Link>
        <span>/</span>
        <span className="text-[#F2EFE9]">{order.id}</span>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">
        <div>
          {/* Header */}
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 relative overflow-hidden">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="font-mono text-[10px] text-[#9E988E] uppercase tracking-[0.2em]">
                  {t('checkout.orderNumber')}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-medium text-[#C6A87C] mt-1">
                  {order.id}
                </div>
                <div className="text-xs text-[#9E988E] mt-1.5">
                  Placed{' '}
                  {new Date(order.placedAt).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${
                    cancelled
                      ? 'text-[#E03E36] border-[#E03E36]/40 bg-[#E03E36]/10'
                      : isDelivered
                      ? 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10'
                      : 'text-[#C6A87C] border-[#C6A87C]/40 bg-[#C6A87C]/10'
                  }`}
                >
                  {t(`status.${order.status}`)}
                </span>
                {!cancelled && !isDelivered && (
                  <div className="text-xs text-[#9E988E] mt-2 flex items-center gap-1.5 justify-end">
                    <Clock size={12} className="text-[#C6A87C]" />
                    Est. {estDeliveryDate(order.estDeliveryMax)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 mt-5">
            <h2 className="font-display text-lg font-medium text-[#F2EFE9] mb-6">
              Delivery Progress
            </h2>
            {cancelled ? (
              <div className="flex items-center gap-3 text-sm text-[#E03E36]">
                <XCircle size={20} /> This order was cancelled.
              </div>
            ) : (
              <div className="relative">
                {ORDER_FLOW.map((status, i) => {
                  const Icon = STATUS_ICON[status]
                  const done = i < currentIdx
                  const active = i === currentIdx
                  const at = eventAt(status)
                  return (
                    <div key={status} className="relative flex gap-4 pb-7 last:pb-0">
                      {i < ORDER_FLOW.length - 1 && (
                        <div
                          className={`absolute left-[19px] top-10 bottom-0 w-0.5 ${
                            done ? 'bg-[#C6A87C]' : 'bg-white/10'
                          }`}
                        />
                      )}
                      <motion.div
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.04 }}
                        className={`relative z-10 h-10 w-10 rounded-full grid place-items-center shrink-0 border ${
                          done
                            ? 'bg-[#C6A87C]/15 border-[#C6A87C]/50 text-[#C6A87C]'
                            : active
                            ? 'bg-[#E03E36]/15 border-[#E03E36]/60 text-[#E03E36]'
                            : 'bg-white/[0.03] border-white/10 text-[#6E6860]'
                        }`}
                      >
                        {active && (
                          <span className="absolute inset-0 rounded-full border border-[#E03E36]/50 animate-ping" />
                        )}
                        <Icon size={16} />
                      </motion.div>
                      <div className="pt-1.5">
                        <div
                          className={`text-sm font-medium ${
                            done || active ? 'text-[#F2EFE9]' : 'text-[#6E6860]'
                          }`}
                        >
                          {t(`status.${status}`)}
                        </div>
                        {at ? (
                          <div className="text-xs text-[#9E988E] mt-0.5">
                            {new Date(at).toLocaleString('en-US', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        ) : active ? (
                          <div className="text-xs text-[#C6A87C] mt-0.5">In progress…</div>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {!cancelled && !isDelivered && (
              <button
                type="button"
                onClick={onAdvance}
                className="btn-ghost btn-sm mt-5 text-xs cursor-pointer"
              >
                <RefreshCw size={13} /> Simulate Next Stage
              </button>
            )}
            {isDelivered && (
              <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 text-xs text-emerald-400">
                <CheckCircle2 size={18} /> Delivered — we hope you love your TaioMei pieces.
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5">
            <h3 className="font-display text-sm font-medium text-[#F2EFE9] mb-3.5">
              {order.items.length} {order.items.length === 1 ? t('cart.item') : t('cart.items')}
            </h3>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="h-14 w-12 rounded-xl bg-[#141418] border border-white/10 shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewImage || getProductDemoPhotos(item.kind, 0)[0]}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#F2EFE9] truncate">{item.name}</div>
                    <div className="text-[11px] text-[#9E988E] truncate">
                      {item.colorName} · {item.size} · ×{item.qty}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-[#F2EFE9]">
                    {formatMoney(item.price * item.qty)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5">
            <h3 className="font-display text-sm font-medium text-[#F2EFE9] mb-2 flex items-center gap-2">
              <MapPin size={14} className="text-[#C6A87C]" /> Delivery To
            </h3>
            <p className="text-xs font-medium text-[#F2EFE9]">{order.customer.name}</p>
            <p className="text-xs text-[#9E988E] mt-1">
              {order.customer.address}, {order.customer.city} {order.customer.postal}
            </p>
            <p className="text-xs text-[#9E988E]">{order.customer.country}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#9E988E]">{t('cart.subtotal')}</span>
                <span className="text-[#F2EFE9]">{formatMoney(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#9E988E]">{t('cart.discount')}</span>
                  <span className="text-emerald-400">− {formatMoney(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#9E988E]">{t('cart.shipping')}</span>
                <span className="text-[#F2EFE9]">
                  {order.shipping === 0 ? t('cart.free') : formatMoney(order.shipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9E988E]">Duties &amp; Taxes</span>
                <span className="text-[#C6A87C]">Included (DDP)</span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-white/10">
                <span className="text-sm font-medium text-[#F2EFE9]">{t('cart.total')}</span>
                <span className="font-display text-lg font-medium text-[#F2EFE9]">
                  {formatMoney(order.total)}
                </span>
              </div>
            </div>
            <div className="text-[11px] text-[#9E988E] mt-3">Paid via {order.payment}</div>
          </div>

          <Link to="/shop" className="btn-ghost w-full text-xs">
            {t('checkout.continueShopping')}
          </Link>
        </div>
      </div>
    </div>
  )
}
