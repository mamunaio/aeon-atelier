'use client'

import { useState } from 'react'
import { Link } from '../lib/router'
import { motion } from 'framer-motion'
import {
  Calendar,
  Users,
  Palette,
  MapPin,
  Upload,
  Check,
  TrendingDown,
  Headphones,
  Truck,
  Building2,
  Heart,
  Trophy,
  PartyPopper,
  Shirt,
  ArrowRight,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useOrders } from '../store/orders'
import { ObsidianDatePicker } from '../components/ui/ObsidianDatePicker'
import { ObsidianSelect } from '../components/ui/ObsidianSelect'

const EVENT_TYPES = [
  { id: 'corporate', label: 'Corporate / Branding', icon: Building2 },
  { id: 'wedding', label: 'Wedding', icon: Heart },
  { id: 'team', label: 'Team / Sports', icon: Trophy },
  { id: 'festival', label: 'Festival / Concert', icon: PartyPopper },
  { id: 'school', label: 'School / University', icon: Users },
  { id: 'other', label: 'Other', icon: Shirt },
]

const PRODUCT_TYPES = [
  'T-Shirts',
  'Polo Shirts',
  'Hoodies',
  'Caps',
  'Jackets',
  'Tote Bags',
  'Uniforms',
  'Mixed',
]

function getVolumeTier(qty: number) {
  if (qty >= 200) return { label: '25% Bespoke Tier', note: '200+ units · Priority atelier line' }
  if (qty >= 50) return { label: '15% Volume Tier', note: '50–199 units · Group rate applied' }
  return { label: 'Standard Atelier Rate', note: '10–49 units · Custom batch' }
}

export default function Events() {
  const { t } = useI18n()
  const { addQuote } = useOrders()
  const [done, setDone] = useState<string | null>(null)
  const [form, setForm] = useState({
    eventType: 'corporate',
    eventDate: '',
    quantity: 50,
    productType: 'T-Shirts',
    colors: '',
    sizeDistribution: '',
    location: '',
    notes: '',
    logoName: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
  })

  useHead({ title: `${t('event.title')} — TaioMei`, description: t('event.sub'), path: '/events' })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = addQuote(form)
    setDone(q.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const perks = [
    {
      icon: TrendingDown,
      title: t('event.perks1'),
      desc: 'Tiered pricing from 10 to 5,000+ units with transparent sampling.',
    },
    {
      icon: Headphones,
      title: t('event.perks2'),
      desc: 'A dedicated atelier designer from tech-pack to final press.',
    },
    {
      icon: Truck,
      title: t('event.perks3'),
      desc: 'Guaranteed dispatch timelines locked to your event date.',
    },
  ]

  const tier = getVolumeTier(form.quantity)
  const activeEventLabel = EVENT_TYPES.find((et) => et.id === form.eventType)?.label ?? 'Custom'

  if (done) {
    return (
      <div className="container-max section-pad">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-8 sm:p-12 max-w-lg mx-auto text-center"
        >
          <div className="h-14 w-14 rounded-full border border-emerald-500/30 bg-emerald-500/10 grid place-items-center mx-auto mb-5">
            <Check size={26} className="text-emerald-400" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C6A87C]">
            Commission Received
          </p>
          <h1 className="font-display text-3xl font-medium text-[#F2EFE9] mt-2">
            {t('event.success')}
          </h1>
          <p className="text-sm text-[#9E988E] mt-2 leading-relaxed">{t('event.successSub')}</p>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 mt-6">
            <div className="font-mono text-[10px] text-[#9E988E] uppercase tracking-[0.2em]">
              Quote Reference
            </div>
            <div className="font-display text-2xl font-medium text-[#C6A87C] mt-1">{done}</div>
            <div className="text-xs text-[#9E988E] mt-2">
              {activeEventLabel} · {form.quantity} × {form.productType}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3 justify-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#F2EFE9] px-6 py-2.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#E03E36] hover:text-white"
            >
              {t('action.shopNow')}
              <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => {
                setDone(null)
                setForm({ ...form, notes: '' })
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-xs font-medium text-[#F2EFE9] transition hover:border-white/30 hover:bg-white/10 cursor-pointer"
            >
              New Request
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div>
      {/* ===== EDITORIAL HERO ===== */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0b0b0f]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(58% 68% at 72% 20%, rgba(198,168,124,0.08), transparent 70%)',
          }}
        />
        <div className="container-max section-pad py-12 sm:py-16 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
              Bespoke Commissions · Min 10 Units
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[0.98] text-[#F2EFE9] mt-4">
              {t('event.title')}{' '}
              <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
                Outfitted end to end.
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#9E988E] max-w-2xl leading-relaxed">
              {t('event.sub')}
            </p>
          </div>

          {/* Perks strip */}
          <div className="grid sm:grid-cols-3 gap-4 mt-10">
            {perks.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6 transition-[transform,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-[#C6A87C]/35 hover:bg-white/[0.04] hover:shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
              >
                <p.icon className="text-[#C6A87C] mb-3" size={20} />
                <h2 className="font-display text-base font-medium text-[#F2EFE9]">{p.title}</h2>
                <p className="text-xs text-[#9E988E] mt-1.5 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== COMMISSION FORM ===== */}
      <section className="container-max section-pad">
        <form onSubmit={submit} className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
          <div className="space-y-6">
            <Card step="01" title={t('event.eventType')} icon={Calendar}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {EVENT_TYPES.map((et) => {
                  const active = form.eventType === et.id
                  return (
                    <button
                      type="button"
                      key={et.id}
                      onClick={() => setForm({ ...form, eventType: et.id })}
                      className={`flex flex-col items-start gap-2.5 p-4 rounded-2xl border transition-[transform,border-color,background-color,box-shadow] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer text-left hover:-translate-y-0.5 ${
                        active
                          ? 'border-[#C6A87C]/60 bg-white/[0.07] shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] hover:shadow-[0_10px_24px_rgba(0,0,0,0.4)]'
                      }`}
                    >
                      <et.icon
                        size={18}
                        className={active ? 'text-[#C6A87C]' : 'text-[#9E988E]'}
                      />
                      <span
                        className={`text-xs font-medium ${
                          active ? 'text-[#F2EFE9]' : 'text-[#9E988E]'
                        }`}
                      >
                        {et.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Card>

            <Card step="02" title="Garment & Quantity Specs" icon={Users}>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">{t('event.eventDate')}</label>
                  <ObsidianDatePicker
                    value={form.eventDate}
                    onChange={(val) => setForm({ ...form, eventDate: val })}
                    placeholder="Select event date"
                    required
                  />
                </div>
                <div>
                  <label className="label">{t('event.quantity')}</label>
                  <input
                    type="number"
                    min={10}
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">{t('event.productType')}</label>
                  <ObsidianSelect
                    value={form.productType}
                    onChange={(val) => setForm({ ...form, productType: val })}
                    options={PRODUCT_TYPES}
                  />
                </div>
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Palette size={13} /> {t('event.colors')}
                  </label>
                  <input
                    value={form.colors}
                    onChange={(e) => setForm({ ...form, colors: e.target.value })}
                    placeholder="e.g. Obsidian, Alabaster, Crimson"
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">{t('event.sizes')}</label>
                  <input
                    value={form.sizeDistribution}
                    onChange={(e) => setForm({ ...form, sizeDistribution: e.target.value })}
                    placeholder="e.g. 10×S, 20×M, 15×L, 5×XL"
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <MapPin size={13} /> {t('event.location')}
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="City / delivery address"
                    className="input"
                  />
                </div>
              </div>
            </Card>

            <Card step="03" title="Artwork & Commission Brief" icon={Upload}>
              <label className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-4 py-5 text-xs text-[#F2EFE9] hover:border-[#C6A87C]/60 hover:bg-white/[0.04] transition cursor-pointer">
                <Upload size={15} className="text-[#C6A87C]" />
                <span>{form.logoName || `${t('event.logo')} (PNG, SVG, PDF)`}</span>
                <input
                  type="file"
                  accept="image/*,.pdf,.svg"
                  className="hidden"
                  onChange={(e) =>
                    setForm({ ...form, logoName: e.target.files?.[0]?.name ?? '' })
                  }
                />
              </label>

              <label className="label mt-5">{t('event.notes')}</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
                placeholder="Tell us about your vision, fabric weight preferences, print/embroidery placement…"
                className="input"
              />
            </Card>
          </div>

          {/* Sticky Summary + Contact */}
          <div className="lg:sticky lg:top-24 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9E988E]">
                  Commission Summary
                </span>
                <span className="rounded-full bg-[#C6A87C]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#C6A87C]">
                  {tier.label}
                </span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-[#9E988E]">
                <div className="flex justify-between">
                  <span>Category</span>
                  <span className="text-[#F2EFE9]">{activeEventLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Garment</span>
                  <span className="text-[#F2EFE9]">{form.productType}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Volume</span>
                  <span className="text-[#F2EFE9]">{form.quantity} units</span>
                </div>
                <p className="pt-1 text-[11px] text-[#9E988E]">{tier.note}</p>
              </div>
            </div>

            <Card step="04" title="Contact Details" icon={Headphones}>
              <div className="space-y-3">
                <div>
                  <label className="label">{t('event.contactName')}</label>
                  <input
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">{t('event.contactPhone')}</label>
                  <input
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">{t('event.contactEmail')}</label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="input"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F2EFE9] px-6 py-3 text-xs font-semibold text-[#09090B] transition-[background-color,color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#E03E36] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(224,62,54,0.28)] active:scale-[0.98] cursor-pointer"
              >
                {t('event.submit')}
                <ArrowRight size={14} />
              </button>
              <p className="text-[11px] text-[#9E988E] mt-2.5 text-center">
                No obligation · Atelier response within 24 hours.
              </p>
            </Card>
          </div>
        </form>
      </section>
    </div>
  )
}

function Card({
  step,
  title,
  icon: Icon,
  children,
}: {
  step: string
  title: string
  icon: typeof Calendar
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="font-mono text-[10px] tracking-[0.18em] text-[#C6A87C]">{step}</span>
        <Icon size={16} className="text-[#9E988E]" />
        <h2 className="font-display text-base sm:text-lg font-medium text-[#F2EFE9]">{title}</h2>
      </div>
      {children}
    </div>
  )
}
