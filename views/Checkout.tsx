'use client'

import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link, useRegion } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CreditCard,
  Building2,
  Wallet,
  Banknote,
  Smartphone,
  ShieldCheck,
  Check,
  Lock,
  ArrowRight,
  ArrowLeft,
  Truck,
  Globe,
  RefreshCw,
  Tag,
} from 'lucide-react'
import { useCart } from '../store/cart'
import { useConfig } from '../store/config'
import { useAuth } from '../store/auth'
import { useOrders } from '../store/orders'
import { useUI } from '../store/ui'
import { useCurrency, getCurrencyMeta } from '../store/currency'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { Garment } from '../components/Garment'
import { getProductDemoPhotos } from '../data/productImages'
import { COUNTRIES } from '../data/countries'
import { ObsidianSelect } from '../components/ui/ObsidianSelect'
import { formatMoney, deliveryWindow } from '../lib/format'
import type { PaymentMethodConfig } from '../types'

const PAY_ICON: Record<PaymentMethodConfig['kind'], typeof CreditCard> = {
  card: CreditCard,
  bank: Building2,
  ewallet: Wallet,
  cod: Banknote,
  gateway: Smartphone,
}

export default function Checkout() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const { config: regionConfig } = useRegion()
  const currencyCode = useCurrency((s) => s.code)
  const currencyMeta = getCurrencyMeta(currencyCode)

  const { items, subtotal, clear } = useCart()
  const { config } = useConfig()
  const { user, startOtp, verifyOtp, pendingOtp } = useAuth()
  const { createOrder, guestOrderCount } = useOrders()
  const { setStep, setMood, pushToast } = useUI()

  const initialCoupon = (location.state as { coupon?: { code: string; discount: number; freeShip: boolean } } | null)?.coupon
  const [appliedCoupon, setAppliedCoupon] = useState(initialCoupon)
  const [promoInput, setPromoInput] = useState('')

  const [form, setForm] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    email: user?.email ?? '',
    address: '',
    city: '',
    postal: '',
    country: regionConfig.country,
    notes: '',
  })
  const [payment, setPayment] = useState('')
  const [otpOpen, setOtpOpen] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpError, setOtpError] = useState('')
  const [placing, setPlacing] = useState(false)
  const [done, setDone] = useState<{ id: string; min: number; max: number } | null>(null)

  const enabledPayments = config.payments.filter((p) => p.enabled)
  useEffect(() => {
    if (!payment && enabledPayments[0]) setPayment(enabledPayments[0].id)
  }, [enabledPayments, payment])

  useEffect(() => {
    setStep('checkout')
  }, [setStep])

  const sub = subtotal()
  const discount = appliedCoupon?.discount ?? 0
  const shipping =
    sub === 0
      ? 0
      : appliedCoupon?.freeShip || sub - discount >= config.freeShippingThreshold
      ? 0
      : config.flatShipping
  const total = Math.max(0, sub - discount) + shipping
  const hasRequestItem = items.some((i) => i.stock === 'made_on_request')
  const hasCustomItem = items.some((i) => Boolean(i.customizationLabel))
  const dw = deliveryWindow(hasRequestItem ? 'made_on_request' : 'in_stock', config)

  const accountRequired = total > config.guestOrderMaxValue
  const guestBlocked = !user && guestOrderCount >= config.maxGuestOrders
  const mustVerify = !user && config.requireOtp && (accountRequired || guestBlocked)

  const formValid = form.name && form.phone && form.address && form.city && form.postal && payment

  useHead({ title: `${t('checkout.title')} — TaioMei`, description: 'Secure DDP checkout.', path: '/checkout' })

  const applyPromoCode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase()
    if (!code) return
    if (code === regionConfig.promoCode || code === 'WELCOME' || code === 'TAIOMEI15') {
      const d = Math.round(sub * 0.15)
      setAppliedCoupon({ code, discount: d, freeShip: false })
      setPromoInput('')
      pushToast({ kind: 'success', title: `Privilege ${code} applied`, desc: `15% off (${formatMoney(d)})` })
    } else {
      pushToast({ kind: 'error', title: 'Invalid privilege code', desc: `Try ${regionConfig.promoCode}` })
    }
  }

  const place = () => {
    if (!formValid) {
      pushToast({ kind: 'error', title: 'Please complete all required fields' })
      return
    }
    if (mustVerify) {
      startOtp(form.phone)
      setOtpOpen(true)
      return
    }
    finalize()
  }

  const finalize = () => {
    setPlacing(true)
    const order = createOrder({
      items,
      subtotal: sub,
      shipping,
      discount,
      total,
      currency: 'MYR',
      customer: {
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        city: form.city,
        postal: form.postal,
        country: form.country,
        notes: form.notes,
      },
      payment: enabledPayments.find((p) => p.id === payment)?.label ?? payment,
      couponCode: appliedCoupon?.code,
      estDeliveryMin: dw.min,
      estDeliveryMax: dw.max,
      guest: !user,
    })
    setTimeout(() => {
      clear()
      setStep('delivery')
      setMood('celebrate')
      setTimeout(() => setMood('idle'), 2500)
      setDone({ id: order.id, min: dw.min, max: dw.max })
      setPlacing(false)
    }, 900)
  }

  const verify = () => {
    setOtpError('')
    const ok = verifyOtp(otpCode, { name: form.name, phone: form.phone, email: form.email })
    if (!ok) {
      setOtpError('Incorrect code. Try again.')
      return
    }
    setOtpOpen(false)
    finalize()
  }

  // ---- Success Screen ----
  if (done) {
    return (
      <div className="container-max section-pad">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-8 sm:p-12 max-w-lg mx-auto text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        >
          <div className="h-14 w-14 rounded-full border border-emerald-500/30 bg-emerald-500/10 grid place-items-center mx-auto mb-5">
            <Check size={26} className="text-emerald-400" />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C6A87C]">
            Order Confirmed · DDP Settled
          </p>
          <h1 className="font-display text-3xl font-medium text-[#F2EFE9] mt-2">
            {t('checkout.success')}
          </h1>
          <p className="text-sm text-[#9E988E] mt-2 leading-relaxed">{t('checkout.successSub')}</p>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 mt-6">
            <div className="font-mono text-[10px] text-[#9E988E] uppercase tracking-[0.2em]">
              {t('checkout.orderNumber')}
            </div>
            <div className="font-display text-2xl font-medium text-[#C6A87C] mt-1">{done.id}</div>
            <div className="mt-2.5 text-xs text-[#9E988E] flex items-center justify-center gap-1.5">
              <Truck size={14} className="text-[#C6A87C]" />
              {t('product.estDelivery')}: {done.min}–{done.max} {t('product.days')} ·{' '}
              {regionConfig.deliveryHighlight}
            </div>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={`/track/${done.id}`} className="btn-primary flex-1 text-xs">
              {t('action.trackOrder')}
              <ArrowRight size={14} />
            </Link>
            <Link to="/shop" className="btn-ghost flex-1 text-xs">
              {t('checkout.continueShopping')}
            </Link>
          </div>
        </motion.div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container-max section-pad text-center">
        <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-12 max-w-md mx-auto">
          <p className="text-[#9E988E] text-base">{t('cart.empty')}</p>
          <Link to="/shop" className="btn-primary mt-5 text-xs">
            {t('action.shopNow')}
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container-max section-pad">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs text-[#9E988E] hover:text-[#F2EFE9] mb-3 transition"
          >
            <ArrowLeft size={13} />
            Back to Bag
          </Link>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#9E988E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
            {regionConfig.country} · Delivered Duty Paid
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#F2EFE9] mt-2 flex items-center gap-3">
            <Lock size={24} className="text-[#C6A87C]" /> {t('checkout.title')}
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C6A87C]/35 bg-[#C6A87C]/10 px-4 py-2 text-xs text-[#F2EFE9]">
          <Globe size={14} className="text-[#C6A87C]" />
          <span>{currencyMeta.dutyNote}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_410px] gap-8 items-start">
        <div className="space-y-6">
          {/* Contact */}
          <Section title={t('checkout.contact')} step="01">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label={t('checkout.name')}
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
                required
              />
              <Field
                label={t('checkout.phone')}
                value={form.phone}
                onChange={(v) => setForm({ ...form, phone: v })}
                required
                placeholder="+60 12-345 6789"
              />
              <div className="sm:col-span-2">
                <Field
                  label={`${t('checkout.email')} (${t('misc.optional')})`}
                  value={form.email}
                  onChange={(v) => setForm({ ...form, email: v })}
                  type="email"
                />
              </div>
            </div>
            {!user && (
              <p className="mt-3 text-xs text-[#9E988E]">
                {t('checkout.guestNote')} ·{' '}
                <Link to="/account/signin" className="text-[#C6A87C] hover:text-[#F2EFE9] transition">
                  {t('action.signIn')}
                </Link>
              </p>
            )}
          </Section>

          {/* Delivery */}
          <Section title={t('checkout.delivery')} step="02">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Field
                  label={t('checkout.address')}
                  value={form.address}
                  onChange={(v) => setForm({ ...form, address: v })}
                  required
                />
              </div>
              <Field
                label={t('checkout.city')}
                value={form.city}
                onChange={(v) => setForm({ ...form, city: v })}
                required
              />
              <Field
                label={t('checkout.postal')}
                value={form.postal}
                onChange={(v) => setForm({ ...form, postal: v })}
                required
              />
              <div className="sm:col-span-2">
                <label className="label">{t('checkout.country')}</label>
                <ObsidianSelect
                  value={form.country}
                  onChange={(v) => setForm({ ...form, country: v })}
                  options={COUNTRIES}
                  searchable
                  searchPlaceholder="Search country..."
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">{t('checkout.notes')}</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={t('checkout.notesPh')}
                  rows={2}
                  className="input"
                />
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9E988E]">
              <div className="flex items-center gap-2">
                <Truck size={15} className="text-[#C6A87C]" />
                <span>
                  {t('product.estDelivery')}:{' '}
                  <strong className="text-[#F2EFE9] font-medium">
                    {dw.label} {t('product.days')}
                  </strong>
                </span>
                <span>· {hasRequestItem ? t('delivery.request') : regionConfig.deliveryHighlight}</span>
              </div>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 font-mono text-[10px] text-emerald-400">
                DDP · Zero Surprise Fees
              </span>
            </div>
          </Section>

          {/* Payment */}
          <Section title={t('checkout.payMethod')} step="03">
            <div className="grid sm:grid-cols-2 gap-3">
              {enabledPayments.map((p) => {
                const Icon = PAY_ICON[p.kind]
                const active = payment === p.id
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPayment(p.id)}
                    className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-[transform,border-color,background-color,box-shadow] duration-200 cursor-pointer hover:-translate-y-0.5 ${
                      active
                        ? 'border-[#C6A87C]/65 bg-white/[0.07] shadow-[0_10px_24px_rgba(0,0,0,0.4)]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon size={18} className={active ? 'text-[#C6A87C]' : 'text-[#9E988E]'} />
                    <span className={`text-xs font-medium ${active ? 'text-[#F2EFE9]' : 'text-[#C8C2B8]'}`}>
                      {p.label}
                    </span>
                    {active && <Check size={15} className="ml-auto text-[#C6A87C]" />}
                  </button>
                )
              })}
            </div>
            {enabledPayments.length === 0 && (
              <p className="text-sm text-[#E03E36]">No payment methods are currently enabled.</p>
            )}
            <p className="mt-4 text-xs text-[#9E988E] flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-emerald-400" />
              256-bit encrypted checkout · No real charge in demo mode.
            </p>
          </Section>
        </div>

        {/* Sticky Order Summary */}
        <div className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-medium text-[#F2EFE9]">
                {t('checkout.orderSummary')}
              </h2>
              <Link
                to="/cart"
                className="text-xs text-[#C6A87C] hover:text-[#F2EFE9] transition"
              >
                Edit Bag
              </Link>
            </div>

            <div className="space-y-3 max-h-60 overflow-y-auto no-scrollbar pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="relative h-14 w-14 rounded-xl bg-[#141418] border border-white/10 grid place-items-center shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewImage || getProductDemoPhotos(item.kind, 0)[0]}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute -top-1.5 -right-1.5 h-5 w-5 grid place-items-center rounded-full bg-[#09090B] border border-white/20 text-[10px] text-[#F2EFE9]">
                      {item.qty}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#F2EFE9] truncate">{item.name}</div>
                    <div className="text-[11px] text-[#9E988E] truncate">
                      {item.styleName} · {item.colorName} · {item.size}
                    </div>
                    {item.customizationLabel && (
                      <div className="text-[10px] font-mono text-[#E03E36] truncate mt-0.5">
                        {item.customizationLabel}
                      </div>
                    )}
                  </div>
                  <div className="text-xs font-medium text-[#F2EFE9]">
                    {formatMoney(item.price * item.qty)}
                  </div>
                </div>
              ))}
            </div>

            {/* Regional Privilege Code */}
            {!appliedCoupon && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#9E988E] inline-flex items-center gap-1">
                    <Tag size={12} className="text-[#C6A87C]" />
                    {regionConfig.country} Privilege
                  </span>
                  <button
                    type="button"
                    onClick={() => applyPromoCode(regionConfig.promoCode)}
                    className="font-mono text-[10px] text-[#C6A87C] hover:text-[#F2EFE9] underline underline-offset-2 cursor-pointer"
                  >
                    Apply {regionConfig.promoCode} (15% off)
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code"
                    className="input !py-2 !rounded-xl text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => applyPromoCode(promoInput)}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-[#F2EFE9] hover:border-[#C6A87C]/50 transition cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs border-t border-white/10 mt-4 pt-4">
              <div className="flex justify-between">
                <span className="text-[#9E988E]">{t('cart.subtotal')}</span>
                <span className="text-[#F2EFE9]">{formatMoney(sub)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#9E988E]">
                    {t('cart.discount')} ({appliedCoupon?.code})
                  </span>
                  <span className="text-emerald-400">− {formatMoney(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#9E988E]">{t('cart.shipping')}</span>
                <span className={shipping === 0 ? 'text-emerald-400' : 'text-[#F2EFE9]'}>
                  {shipping === 0 ? t('cart.free') : formatMoney(shipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9E988E]">Duties &amp; Import Taxes</span>
                <span className="text-[#C6A87C] font-medium">Included (DDP)</span>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
              <span className="text-sm font-medium text-[#F2EFE9]">{t('cart.total')}</span>
              <span className="font-display text-2xl font-medium text-[#F2EFE9]">
                {formatMoney(total)}
              </span>
            </div>

            {accountRequired && !user && (
              <div className="mt-4 rounded-xl border border-[#C6A87C]/30 bg-[#C6A87C]/10 p-3 text-xs text-[#F2EFE9] flex items-start gap-2">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#C6A87C]" />
                {t('checkout.accountRequired', { amount: formatMoney(config.guestOrderMaxValue) })}
              </div>
            )}

            <button
              type="button"
              onClick={place}
              disabled={placing || !formValid}
              className="btn-primary w-full mt-5 text-xs cursor-pointer"
            >
              {placing ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-[#09090B]/30 border-t-[#09090B] animate-spin" />
                  Processing…
                </span>
              ) : mustVerify ? (
                <>
                  <ShieldCheck size={15} /> Verify &amp; {t('checkout.placeOrder')}
                </>
              ) : (
                <>
                  <Lock size={15} /> {t('checkout.placeOrder')} · {formatMoney(total)}
                </>
              )}
            </button>

            {/* Fit & DDP Guarantee */}
            <div className="mt-5 pt-4 border-t border-white/10 space-y-2 text-[11px] text-[#9E988E]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
                <span>Delivered Duty Paid — zero customs fees at your door</span>
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw size={13} className="text-[#C6A87C] shrink-0" />
                <span>
                  {hasCustomItem
                    ? 'First-Order Fit Guarantee — complimentary remake if print/fit misses'
                    : '14-Day Free Size Exchange & unworn returns'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OTP Modal */}
      <AnimatePresence>
        {otpOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOtpOpen(false)}
              className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md"
            />
            <div className="fixed inset-0 z-[71] grid place-items-center p-4">
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24 }}
                className="rounded-3xl border border-white/15 bg-[#0b0b0f] p-7 w-full max-w-sm text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                  Security Check
                </p>
                <h3 className="font-display text-xl font-medium text-[#F2EFE9] mt-1">
                  {t('checkout.otpTitle')}
                </h3>
                <p className="text-xs text-[#9E988E] mt-1">
                  {t('checkout.otpSub', { phone: form.phone || 'your phone' })}
                </p>
                {pendingOtp && (
                  <p className="mt-2 text-xs text-[#C6A87C]">
                    Demo code:{' '}
                    <span className="font-mono font-semibold tracking-widest text-[#F2EFE9]">
                      {pendingOtp}
                    </span>
                  </p>
                )}
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  placeholder="••••••"
                  className="input text-center text-2xl tracking-[0.5em] font-mono mt-4"
                />
                {otpError && <p className="mt-2 text-xs text-[#E03E36]">{otpError}</p>}
                <button
                  type="button"
                  onClick={verify}
                  disabled={otpCode.length < 6}
                  className="btn-primary w-full mt-4 text-xs cursor-pointer"
                >
                  {t('checkout.otpVerify')}
                </button>
                <button
                  type="button"
                  onClick={() => startOtp(form.phone)}
                  className="mt-3 text-xs text-[#9E988E] hover:text-[#F2EFE9] cursor-pointer"
                >
                  {t('checkout.otpResend')}
                </button>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ title, step, children }: { title: string; step: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 sm:p-6">
      <h2 className="font-display text-base sm:text-lg font-medium text-[#F2EFE9] mb-4 flex items-center gap-2.5">
        <span className="font-mono text-[11px] tracking-[0.16em] text-[#C6A87C]">{step}</span>
        {title}
      </h2>
      {children}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  required,
  type = 'text',
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  type?: string
  placeholder?: string
}) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-[#E03E36] ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input"
        required={required}
      />
    </div>
  )
}
